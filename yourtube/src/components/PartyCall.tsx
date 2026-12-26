import React, { useEffect, useRef, useState } from "react";
import { Circle, Mic, MicOff, Monitor, PhoneOff, Video, VideoOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/lib/axiosinstance";

const Tile = ({ stream, name, muted }: any) => {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <div className="relative aspect-video overflow-hidden rounded-xl border bg-black">
      <video ref={ref} autoPlay playsInline muted={muted} className="w-full h-full object-cover" />
      <span className="absolute bottom-1 left-2 text-xs text-white bg-black/60 px-1 rounded">{name}</span>
    </div>
  );
};

const PartyCall = ({ socket, members, isHost }: any) => {
  const [joined, setjoined] = useState(false);
  const [view, setview] = useState<MediaStream | null>(null);
  const [remotes, setremotes] = useState<Record<string, MediaStream>>({});
  const [mic, setmic] = useState(true);
  const [cam, setcam] = useState(true);
  const [sharing, setsharing] = useState(false);
  const [recording, setrecording] = useState(false);
  const peers = useRef<Record<string, RTCPeerConnection>>({});
  const chain = useRef<Record<string, Promise<any>>>({});
  const stream = useRef<MediaStream | null>(null);
  const screen = useRef<MediaStream | null>(null);
  const ice = useRef<any[]>([{ urls: "stun:stun.l.google.com:19302" }]);
  const recorder = useRef<any>(null);

  const createpeer = (id: string, initiator: boolean) => {
    const pc = new RTCPeerConnection({ iceServers: ice.current });
    peers.current[id] = pc;
    const remote = new MediaStream();
    pc.ontrack = (e) => {
      remote.addTrack(e.track);
      setremotes((prev) => ({ ...prev, [id]: remote }));
    };
    pc.onicecandidate = (e) => e.candidate && socket.emit("signal", { to: id, data: { candidate: e.candidate } });
    if (initiator)
      pc.onnegotiationneeded = async () => {
        await pc.setLocalDescription();
        socket.emit("signal", { to: id, data: { description: pc.localDescription } });
      };
    (["audio", "video"] as const).forEach((kind) => {
      const track =
        kind === "video" && screen.current
          ? screen.current.getVideoTracks()[0]
          : stream.current?.getTracks().find((t) => t.kind === kind);
      if (track) pc.addTrack(track, stream.current as MediaStream);
      else pc.addTransceiver(kind);
    });
    return pc;
  };

  useEffect(() => {
    if (!socket) return;
    const onsignal = ({ from, data }: any) => {
      chain.current[from] = (chain.current[from] || Promise.resolve())
        .then(async () => {
          if (!stream.current) return;
          const pc = peers.current[from] || createpeer(from, false);
          if (data.description) {
            await pc.setRemoteDescription(data.description);
            if (data.description.type === "offer") {
              await pc.setLocalDescription();
              socket.emit("signal", { to: from, data: { description: pc.localDescription } });
            }
          } else if (data.candidate) await pc.addIceCandidate(data.candidate).catch(() => {});
        })
        .catch((error) => console.log(error));
    };
    socket.on("signal", onsignal);
    return () => socket.off("signal", onsignal);
  }, [socket]);

  useEffect(() => {
    Object.keys(peers.current).forEach((id) => {
      if (members.some((m: any) => m.id === id && m.incall)) return;
      peers.current[id].close();
      delete peers.current[id];
      setremotes(({ [id]: gone, ...rest }) => rest);
    });
  }, [members]);

  const cleanup = () => {
    Object.values(peers.current).forEach((pc) => pc.close());
    peers.current = {};
    stream.current?.getTracks().forEach((t) => t.stop());
    screen.current?.getTracks().forEach((t) => t.stop());
    recorder.current?.state === "recording" && recorder.current.stop();
    stream.current = screen.current = null;
  };
  useEffect(() => cleanup, []);

  const join = async () => {
    try {
      const devices = navigator.mediaDevices;
      stream.current = await devices.getUserMedia({ audio: true, video: true }).catch(() => devices.getUserMedia({ audio: true }));
      setcam(stream.current.getVideoTracks().length > 0);
      setview(stream.current);
      const res = await axiosInstance.get("/party/ice");
      ice.current = res.data;
      socket.emit("call-join", (ids: string[]) => ids.forEach((id) => createpeer(id, true)));
      setjoined(true);
    } catch (error) {
      cleanup();
      toast.error("Could not access your microphone");
    }
  };
  const leave = () => {
    cleanup();
    socket.emit("call-leave");
    setremotes({});
    setjoined(false);
    setsharing(false);
    setrecording(false);
    setmic(true);
  };
  const toggle = (kind: "audio" | "video") => {
    const track = stream.current?.getTracks().find((t) => t.kind === kind);
    if (!track) return toast.error("No device available");
    track.enabled = !track.enabled;
    const next = { mic: kind === "audio" ? track.enabled : mic, cam: kind === "video" ? track.enabled : cam };
    setmic(next.mic);
    setcam(next.cam);
    socket.emit("media", next);
  };

  const sendvideo = (track: MediaStreamTrack | null) =>
    Object.values(peers.current).forEach((pc) =>
      pc.getTransceivers().find((t) => t.receiver.track.kind === "video")?.sender.replaceTrack(track)
    );
  const stopshare = () => {
    screen.current?.getTracks().forEach((t) => t.stop());
    screen.current = null;
    sendvideo(stream.current?.getVideoTracks()[0] || null);
    setview(stream.current);
    setsharing(false);
  };
  const share = async () => {
    if (sharing) return stopshare();
    try {
      screen.current = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = screen.current.getVideoTracks()[0];
      track.onended = stopshare;
      sendvideo(track);
      setview(screen.current);
      setsharing(true);
    } catch (error) {
      console.log(error);
    }
  };

  const record = async () => {
    if (recording) return recorder.current.stop();
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true, preferCurrentTab: true } as any);
      const context = new AudioContext();
      const mixed = context.createMediaStreamDestination();
      [display, stream.current].forEach((s) => {
        if (s?.getAudioTracks().length) context.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(mixed);
      });
      const output = new MediaStream([...display.getVideoTracks(), ...mixed.stream.getAudioTracks()]);
      const chunks: Blob[] = [];
      recorder.current = new MediaRecorder(output);
      recorder.current.ondataavailable = (e: any) => chunks.push(e.data);
      recorder.current.onstop = () => {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
        link.download = `watch-party-${Date.now()}.webm`;
        link.click();
        display.getTracks().forEach((t) => t.stop());
        context.close();
        setrecording(false);
        socket.emit("recording", false);
      };
      display.getVideoTracks()[0].onended = () => recorder.current?.state === "recording" && recorder.current.stop();
      recorder.current.start();
      setrecording(true);
      socket.emit("recording", true);
    } catch (error) {
      console.log(error);
    }
  };

  if (!joined) return <Button onClick={join} className="tap rounded-full px-6">Join call</Button>;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Tile stream={view} name="You" muted />
        {Object.entries(remotes).map(([id, s]) => (
          <Tile key={id} stream={s} name={members.find((m: any) => m.id === id)?.name} />
        ))}
      </div>
      <div className="flex gap-2 flex-wrap">
        <Button size="icon" variant="outline" onClick={() => toggle("audio")} title="Mute">
          {mic ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
        </Button>
        <Button size="icon" variant="outline" onClick={() => toggle("video")} title="Camera">
          {cam ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
        </Button>
        <Button size="icon" variant={sharing ? "default" : "outline"} onClick={share} title="Share screen">
          <Monitor className="w-4 h-4" />
        </Button>
        {isHost && (
          <Button variant={recording ? "destructive" : "outline"} onClick={record}>
            <Circle className="w-4 h-4 mr-2" />
            {recording ? "Stop recording" : "Record"}
            {recording && <span className="ml-2 h-2 w-2 animate-pulse rounded-full bg-white" />}
          </Button>
        )}
        <Button variant="destructive" onClick={leave}>
          <PhoneOff className="w-4 h-4 mr-2" />
          Leave call
        </Button>
      </div>
    </div>
  );
};

export default PartyCall;
