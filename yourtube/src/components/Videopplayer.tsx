"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { Loader2, Maximize, Pause, Play, RotateCcw, RotateCw, SkipForward, Volume2, VolumeX } from "lucide-react";
import axiosInstance from "@/lib/axiosinstance";
import { useUser } from "@/lib/AuthContext";

const format = (seconds: number) => {
  const total = Math.floor(seconds || 0);
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  const sec = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

const ib =
  "grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-white/15 active:bg-white/20 pointer-coarse:h-11 pointer-coarse:w-11";

const SkipIcon = ({ icon: Icon }: any) => (
  <span className="relative grid place-items-center">
    <Icon className="h-6 w-6" strokeWidth={1.25} />
    <span className="absolute text-[7px] font-semibold leading-none">10</span>
  </span>
);

export default function VideoPlayer({ video, nextvideo, onNext, autoplay, party }: any) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { user } = useUser();
  const boxRef = useRef<HTMLDivElement>(null);
  const tap = useRef<any>({ type: "mouse", time: 0, side: "", timer: null });
  const hidetimer = useRef<any>(null);
  const pending = useRef<any>(party?.initial);
  const remote = useRef(false);
  const [playing, setplaying] = useState(false);
  const [time, settime] = useState(0);
  const [duration, setduration] = useState(0);
  const [volume, setvolume] = useState(1);
  const [muted, setmuted] = useState(false);
  const [loading, setloading] = useState(true);
  const [failed, setfailed] = useState(false);
  const [show, setshow] = useState(true);
  const [countdown, setcountdown] = useState<number | null>(null);
  const [info, setinfo] = useState<any>(null);
  const [adleft, setadleft] = useState(5);
  const [skipped, setskipped] = useState(false);
  const [blocked, setblocked] = useState(false);

  useEffect(() => {
    const free = { plan: "free", minutes: 5 };
    setblocked(false);
    if (!user) return setinfo(free);
    setinfo(null);
    axiosInstance
      .get(`/download/plan/${user._id}`)
      .then((res) => setinfo(res.data))
      .catch(() => setinfo(free));
  }, [user?._id]);

  const showad = !party && !skipped && ["free", "bronze"].includes(info?.plan);
  useEffect(() => {
    if (!showad || adleft === 0) return;
    const timer = setTimeout(() => setadleft(adleft - 1), 1000);
    return () => clearTimeout(timer);
  }, [showad, adleft]);

  const checklimit = () => {
    const player = videoRef.current;
    if (!player || party || !info?.minutes || player.currentTime < info.minutes * 60) return;
    player.pause();
    player.currentTime = info.minutes * 60;
    setblocked(true);
    setcountdown(null);
    if (document.fullscreenElement) document.exitFullscreen();
  };

  useEffect(() => {
    if (countdown === null) return;
    const timer = setTimeout(() => {
      if (countdown > 1) return setcountdown(countdown - 1);
      setcountdown(null);
      onNext();
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown]);
  useEffect(() => {
    return () => {
      clearTimeout(tap.current.timer);
      clearTimeout(hidetimer.current);
    };
  }, []);

  const applyremote = (state: any) => {
    const player = videoRef.current;
    if (!player) return (pending.current = state);
    remote.current = true;
    if (Math.abs(player.currentTime - state.time) > 1.5) player.currentTime = state.time;
    if (state.playing && player.paused) player.play().catch(() => {});
    if (!state.playing && !player.paused) player.pause();
    setTimeout(() => (remote.current = false), 600);
  };
  const emit = () => {
    const player = videoRef.current;
    if (party && player && !remote.current) party.onsync({ playing: !player.paused, time: player.currentTime });
  };
  useEffect(() => {
    if (party) party.ref.current = { apply: applyremote };
  });

  const reveal = () => {
    setshow(true);
    clearTimeout(hidetimer.current);
    hidetimer.current = setTimeout(() => setshow(false), 3000);
  };
  const toggleplay = () => {
    const player = videoRef.current;
    if (!player || blocked || showad) return;
    if (player.paused) player.play().catch(() => {});
    else player.pause();
    reveal();
  };
  const seek = (to: number) => {
    const player = videoRef.current;
    if (!player || blocked || showad) return;
    player.currentTime = Math.min(Math.max(to, 0), player.duration || 0);
    setcountdown(null);
    reveal();
  };
  const skip = (by: number) => seek((videoRef.current?.currentTime || 0) + by);
  const togglemute = () => {
    const player = videoRef.current;
    if (!player) return;
    player.muted = !player.muted;
    if (!player.muted && player.volume === 0) player.volume = 0.5;
  };
  const fullscreen = async () => {
    const orientation = screen.orientation as any;
    if (document.fullscreenElement) {
      orientation?.unlock?.();
      return document.exitFullscreen();
    }
    if (boxRef.current?.requestFullscreen) {
      await boxRef.current.requestFullscreen().catch(() => {});
      const player = videoRef.current;
      if (player && player.videoWidth >= player.videoHeight) orientation?.lock?.("landscape").catch(() => {});
      return;
    }
    (videoRef.current as any)?.webkitEnterFullscreen?.();
  };
  useEffect(() => {
    const onchange = () => !document.fullscreenElement && (screen.orientation as any)?.unlock?.();
    document.addEventListener("fullscreenchange", onchange);
    return () => document.removeEventListener("fullscreenchange", onchange);
  }, []);
  const handleclick = (e: React.MouseEvent) => {
    if (tap.current.type === "mouse") return toggleplay();
    const rect = e.currentTarget.getBoundingClientRect();
    const side = e.clientX - rect.left > rect.width / 2 ? "right" : "left";
    const now = Date.now();
    clearTimeout(tap.current.timer);
    if (now - tap.current.time < 300 && side === tap.current.side) skip(side === "right" ? 10 : -10);
    else tap.current.timer = setTimeout(() => (show ? setshow(false) : reveal()), 300);
    tap.current.time = now;
    tap.current.side = side;
  };

  useEffect(() => {
    const onkey = (e: KeyboardEvent) => {
      const target = e.target as HTMLInputElement;
      if (!videoRef.current || e.ctrlKey || e.metaKey || e.altKey) return;
      if (["TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable) return;
      if (target.tagName === "INPUT" && target.type !== "range") return;
      if (e.key === " " && ["BUTTON", "A"].includes(target.tagName)) return;
      const keys: Record<string, () => void> = {
        " ": toggleplay,
        ArrowLeft: () => skip(-10),
        ArrowRight: () => skip(10),
        f: fullscreen,
        m: togglemute,
      };
      const action = keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!action) return;
      e.preventDefault();
      action();
    };
    window.addEventListener("keydown", onkey);
    return () => window.removeEventListener("keydown", onkey);
  });

  const box = "relative aspect-video overflow-hidden rounded-xl bg-black shadow-[0_24px_60px_-32px_rgba(225,29,72,0.45)] md:rounded-2xl";
  const message = "absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/90 text-white";
  const upgrade = (
    <Link href="/plans" className="bg-white text-black rounded-full px-4 py-2 text-sm">
      Upgrade plan
    </Link>
  );

  if (!info) return <div className={box} />;
  if (video.premium && info.plan === "free" && video.uploader !== user?._id)
    return (
      <div className={box}>
        <div className={message}>
          <p>This is a premium video</p>
          {upgrade}
        </div>
      </div>
    );
  return (
    <div ref={boxRef} className={box} onPointerMove={(e) => e.pointerType === "mouse" && reveal()}>
      <video
        ref={videoRef}
        className="w-full h-full touch-manipulation select-none"
        playsInline
        autoPlay={autoplay && !showad}
        preload="auto"
        onPointerDown={(e) => (tap.current.type = e.pointerType)}
        onClick={handleclick}
        onTimeUpdate={(e) => {
          settime(e.currentTarget.currentTime);
          checklimit();
        }}
        onDurationChange={(e) => setduration(e.currentTarget.duration)}
        onPlay={() => {
          emit();
          setplaying(true);
          setcountdown(null);
          reveal();
        }}
        onPause={() => {
          setplaying(false);
          emit();
        }}
        onWaiting={() => setloading(true)}
        onSeeking={() => setloading(true)}
        onSeeked={() => {
          setloading(false);
          emit();
        }}
        onLoadedMetadata={() => pending.current && applyremote(pending.current)}
        onCanPlay={() => setloading(false)}
        onPlaying={() => setloading(false)}
        onEnded={() => nextvideo && setcountdown(5)}
        onVolumeChange={(e) => {
          setvolume(e.currentTarget.volume);
          setmuted(e.currentTarget.muted);
        }}
      >
        <source src={`${process.env.BACKEND_URL}/${video?.filepath}`} type="video/mp4" onError={() => setfailed(true)} />
        Your browser does not support the video tag.
      </video>
      {failed ? (
        <div className={message}>Could not load this video</div>
      ) : (
        loading && <Loader2 className="absolute inset-0 m-auto w-10 h-10 text-white animate-spin pointer-events-none" />
      )}
      {!playing && !loading && !failed && !blocked && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="grid h-14 w-14 place-items-center rounded-full border border-white/40 bg-black/35">
            <Play className="h-6 w-6 fill-white text-white" strokeWidth={0} />
          </span>
        </div>
      )}
      {(show || !playing) && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-10 text-white">
          <input
            type="range"
            aria-label="Seek"
            className="seek w-full"
            style={{ "--p": `${duration ? (time / duration) * 100 : 0}%` } as any}
            min={0}
            max={duration || 0}
            step="any"
            value={time}
            onChange={(e) => seek(Number(e.target.value))}
          />
          <div className="flex items-center gap-0.5 sm:gap-1">
            <button className={ib} onClick={toggleplay} title="Play / Pause">
              {playing ? (
                <Pause className="h-5 w-5 fill-current" strokeWidth={1.5} />
              ) : (
                <Play className="h-5 w-5 fill-current" strokeWidth={1.5} />
              )}
            </button>
            <button className={ib} onClick={() => skip(-10)} title="Back 10 seconds">
              <SkipIcon icon={RotateCcw} />
            </button>
            <button className={ib} onClick={() => skip(10)} title="Forward 10 seconds">
              <SkipIcon icon={RotateCw} />
            </button>
            {nextvideo && (
              <button className={ib} onClick={onNext} title="Next video">
                <SkipForward className="h-5 w-5" strokeWidth={1.5} />
              </button>
            )}
            <button className={ib} onClick={togglemute} title="Mute">
              {muted || volume === 0 ? (
                <VolumeX className="h-5 w-5" strokeWidth={1.5} />
              ) : (
                <Volume2 className="h-5 w-5" strokeWidth={1.5} />
              )}
            </button>
            <input
              type="range"
              aria-label="Volume"
              className="seek hidden w-16 sm:block"
              style={{ "--p": `${(muted ? 0 : volume) * 100}%`, "--c": "#fff" } as any}
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const player = videoRef.current!;
                player.volume = Number(e.target.value);
                player.muted = player.volume === 0;
              }}
            />
            <span className="ml-2 text-xs tabular-nums text-white/90">
              {format(time)} <span className="text-white/60">/ {format(duration)}</span>
            </span>
            <button className={`${ib} ml-auto`} onClick={fullscreen} title="Full screen">
              <Maximize className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}
      {showad && (
        <div className={`${message} z-30 !bg-black`}>
          <p className="text-xs text-gray-400">Advertisement</p>
          <p className="text-xl">Upgrade to watch without ads</p>
          {upgrade}
          <button
            className="absolute bottom-4 right-4 rounded border px-4 py-2"
            disabled={adleft > 0}
            onClick={() => {
              setskipped(true);
              if (autoplay) videoRef.current?.play().catch(() => {});
            }}
          >
            {adleft > 0 ? `Skip in ${adleft}` : "Skip ad"}
          </button>
        </div>
      )}
      {countdown !== null && (
        <div className={message}>
          <p className="text-sm text-gray-300">Up next in {countdown}</p>
          <p className="px-4 text-center">{nextvideo.videotitle}</p>
          <div className="flex gap-3">
            <button className="border rounded-full px-4 py-2 text-sm" onClick={() => setcountdown(null)}>Cancel</button>
            <button className="border rounded-full px-4 py-2 text-sm" onClick={onNext}>Play now</button>
          </div>
        </div>
      )}
      {blocked && (
        <div className={message}>
          <p>Your plan allows {info.minutes} minutes per video</p>
          {upgrade}
        </div>
      )}
    </div>
  );
}
