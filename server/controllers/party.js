import crypto from "crypto";
import users from "../Modals/Auth.js";
import video from "../Modals/video.js";
import { rooms } from "../filehelper/rooms.js";

export const geticeservers = async (req, res) => {
  const servers = [{ urls: "stun:stun.l.google.com:19302" }];
  const { CF_TURN_KEY_ID, CF_TURN_API_TOKEN } = process.env;
  if (!CF_TURN_KEY_ID || !CF_TURN_API_TOKEN) return res.status(200).json(servers);
  try {
    const response = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${CF_TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: "POST",
      headers: { Authorization: `Bearer ${CF_TURN_API_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ttl: 86400 }),
    });
    const data = await response.json();
    if (response.ok && data.iceServers) return res.status(200).json(servers.concat(data.iceServers));
    console.error(" turn error:", data);
  } catch (error) {
    console.error(" turn error:", error.message);
  }
  return res.status(200).json(servers);
};

export const createparty = async (req, res) => {
  const { userId, videoId } = req.body;
  try {
    const user = await users.findById(userId);
    const file = await video.findById(videoId);
    if (!user || !file) return res.status(404).json({ message: "Video not found" });
    if (!["silver", "gold"].includes(user.plan))
      return res.status(403).json({ message: "Hosting a watch party needs the Silver or Gold plan" });
    const code = crypto.randomBytes(4).toString("hex");
    rooms.set(code, {
      videoid: videoId,
      host: String(user._id),
      members: new Map(),
      state: { playing: false, time: 0, at: Date.now() },
    });
    return res.status(200).json({ code });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
