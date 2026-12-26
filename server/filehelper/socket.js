import { Server } from "socket.io";
import users from "../Modals/Auth.js";
import { verifytoken } from "../controllers/login.js";
import { checkcomment } from "./commentfilter.js";
import { rooms } from "./rooms.js";

const list = (room) =>
  [...room.members.entries()].map(([id, m]) => ({ ...m, id, host: m.userId === room.host }));

export const startsocket = (server) => {
  const io = new Server(server, { cors: { origin: true } });

  io.on("connection", (socket) => {
    let code = null;
    let member = null;

    socket.on("join", async ({ code: roomcode, idToken, deviceId }, ack) => {
      try {
        const room = rooms.get(roomcode);
        if (!room) return ack({ error: "This watch party has ended" });
        const account = await verifytoken(idToken);
        const user = account && (await users.findOne({ email: account.email }).select("+devices"));
        if (!user || !user.devices.includes(deviceId)) return ack({ error: "Sign in again" });
        if (room.members.size >= 4 && ![...room.members.values()].some((m) => m.userId === String(user._id)))
          return ack({ error: "This party is full" });
        code = roomcode;
        member = { userId: String(user._id), name: user.name || user.email, image: user.image };
        room.members.set(socket.id, member);
        socket.join(code);
        const { state } = room;
        const time = state.playing ? state.time + (Date.now() - state.at) / 1000 : state.time;
        io.to(code).emit("members", list(room));
        ack({ videoid: room.videoid, state: { playing: state.playing, time }, me: member.userId });
      } catch (error) {
        console.error(" socket error:", error.message);
        ack({ error: "Could not join" });
      }
    });

    socket.on("sync", ({ playing, time }) => {
      const room = rooms.get(code);
      if (!room || typeof time !== "number") return;
      room.state = { playing: !!playing, time, at: Date.now() };
      socket.to(code).emit("sync", { playing: !!playing, time });
    });

    socket.on("chat", (text, ack) => {
      const room = rooms.get(code);
      if (!room) return;
      const message = checkcomment(String(text).slice(0, 300));
      if (message) return ack?.({ error: message });
      io.to(code).emit("chat", { name: member.name, userId: member.userId, text: String(text).trim(), at: Date.now() });
    });

    socket.on("signal", ({ to, data }) => {
      if (rooms.get(code)?.members.has(to)) io.to(to).emit("signal", { from: socket.id, data });
    });

    socket.on("call-join", (ack) => {
      const room = rooms.get(code);
      if (!room) return;
      const peers = [...room.members.entries()].filter(([id, m]) => m.incall && id !== socket.id).map(([id]) => id);
      Object.assign(member, { incall: true, mic: true, cam: true });
      io.to(code).emit("members", list(room));
      ack(peers);
    });

    socket.on("call-leave", () => {
      const room = rooms.get(code);
      if (!room) return;
      Object.assign(member, { incall: false, mic: true, cam: true });
      io.to(code).emit("members", list(room));
    });

    socket.on("media", ({ mic, cam }) => {
      const room = rooms.get(code);
      if (!room) return;
      Object.assign(member, { mic: !!mic, cam: !!cam });
      io.to(code).emit("members", list(room));
    });

    socket.on("recording", (on) => {
      const room = rooms.get(code);
      if (!room || member.userId !== room.host) return;
      io.to(code).emit("chat", { name: "System", text: `${member.name} ${on ? "started" : "stopped"} recording`, at: Date.now() });
    });

    socket.on("end", () => {
      const room = rooms.get(code);
      if (!room || member.userId !== room.host) return;
      io.to(code).emit("ended");
      rooms.delete(code);
    });

    socket.on("disconnect", () => {
      const room = rooms.get(code);
      if (!room) return;
      room.members.delete(socket.id);
      if (room.members.size === 0) return rooms.delete(code);
      io.to(code).emit("members", list(room));
    });
  });
};
