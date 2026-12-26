import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { io } from "socket.io-client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import PartyCall from "@/components/PartyCall";
import { MicOff, VideoOff } from "lucide-react";
import Videopplayer from "@/components/Videopplayer";
import axiosInstance from "@/lib/axiosinstance";
import { auth } from "@/lib/firebase";
import { useUser } from "@/lib/AuthContext";

const index = () => {
  const router = useRouter();
  const { id } = router.query;
  const { user } = useUser();
  const socketRef = useRef<any>(null);
  const playerRef = useRef<any>(null);
  const videoidRef = useRef("");
  const chatEnd = useRef<HTMLDivElement>(null);
  const [video, setvideo] = useState<any>(null);
  const [initial, setinitial] = useState<any>(null);
  const [members, setmembers] = useState<any[]>([]);
  const [messages, setmessages] = useState<any[]>([]);
  const [text, settext] = useState("");
  const [error, seterror] = useState("");
  const [confirmend, setconfirmend] = useState(false);

  useEffect(() => {
    if (!user || !id) return;
    const socket = io(process.env.BACKEND_URL as string);
    socketRef.current = socket;
    socket.on("members", setmembers);
    socket.on("sync", (state) => playerRef.current?.apply(state));
    socket.on("chat", (message) => setmessages((prev) => [...prev, message]));
    socket.on("ended", () => {
      toast.info("The host ended the party");
      router.push(`/watch/${videoidRef.current}`);
    });
    socket.on("connect", async () => {
      const idToken = await auth.currentUser?.getIdToken();
      socket.emit("join", { code: id, idToken, deviceId: localStorage.getItem("deviceid") }, async (res: any) => {
        if (res.error) return seterror(res.error);
        try {
          const all = await axiosInstance.get("/video/getall");
          videoidRef.current = res.videoid;
          setvideo(all.data.find((v: any) => v._id === res.videoid));
          setinitial(res.state);
        } catch (err) {
          seterror("Could not load the video");
        }
      });
    });
    return () => {
      socket.disconnect();
    };
  }, [user?._id, id]);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    socketRef.current.emit("chat", text, (res: any) => res?.error && toast.error(res.error));
    settext("");
  };
  const copylink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Invite link copied");
  };

  if (!user) return <main className="flex-1 p-6">Sign in to join the watch party.</main>;
  if (error) return <main className="flex-1 p-6">{error}</main>;
  if (!video || !initial) return <main className="flex-1 p-6">Joining..</main>;
  return (
    <main className="grid min-w-0 flex-1 gap-4 px-3 py-4 md:px-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-3">
        <Videopplayer
          key={video._id}
          video={video}
          party={{ ref: playerRef, initial, onsync: (state: any) => socketRef.current?.emit("sync", state) }}
        />
        <PartyCall
          socket={socketRef.current}
          members={members}
          isHost={members.find((m) => m.id === socketRef.current?.id)?.host}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#e11d48]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#e11d48]" />
              Live party
            </span>
            <h1 className="truncate text-lg font-semibold tracking-tight">{video.videotitle}</h1>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button size="sm" variant="outline" onClick={copylink}>Copy invite link</Button>
            <Button size="sm" variant="outline" onClick={() => router.push(`/watch/${video._id}`)}>Leave</Button>
            {members.find((m) => m.id === socketRef.current?.id)?.host && (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => (confirmend ? socketRef.current.emit("end") : setconfirmend(true))}
                onBlur={() => setconfirmend(false)}
              >
                {confirmend ? "Click again to end" : "End party"}
              </Button>
            )}
          </div>
        </div>
      </div>
      <div className="space-y-3">
        <div className="rounded-xl border bg-card p-3">
          <h2 className="mb-2 text-sm font-medium">Participants ({members.length})</h2>
          {members.map((m) => (
            <p key={m.userId + m.name} className="text-sm">
              {m.name} {m.host && <span className="text-xs text-gray-500">(host)</span>}
              {m.incall && <span className="ml-1 inline-flex items-center gap-1 text-xs text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-[#e11d48]" />in call</span>}
              {m.incall && !m.mic && <MicOff className="inline w-3 h-3 ml-1" />}
              {m.incall && !m.cam && <VideoOff className="inline w-3 h-3 ml-1" />}
            </p>
          ))}
        </div>
        <div className="flex h-80 flex-col rounded-xl border bg-card p-3">
          <h2 className="mb-2 text-sm font-medium">Chat</h2>
          <div className="flex-1 overflow-y-auto space-y-1 text-sm">
            {messages.map((m, i) => (
              <p key={i}>
                <span className="font-medium">{m.name}: </span>
                {m.text}
              </p>
            ))}
            <div ref={chatEnd} />
          </div>
          <form onSubmit={send} className="flex gap-2 mt-2">
            <input
              className="flex-1 rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-[#e11d48]/60"
              placeholder="Say something"
              maxLength={300}
              value={text}
              onChange={(e) => settext(e.target.value)}
            />
            <Button size="sm" type="submit">Send</Button>
          </form>
        </div>
      </div>
    </main>
  );
};

export default index;
