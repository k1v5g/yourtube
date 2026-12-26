import React, { useState } from "react";

export const formatDuration = (seconds: number) => {
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

const VideoThumb = ({ video }: any) => {
  const [loaded, setloaded] = useState(0);
  const seconds = video?.duration || loaded;
  return (
    <>
      <video
        src={`${process.env.BACKEND_URL}/${video?.filepath}#t=0.1`}
        preload="metadata"
        muted
        playsInline
        onLoadedMetadata={(e) => setloaded(e.currentTarget.duration || 0)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
      {seconds > 0 && isFinite(seconds) && (
        <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/80 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white">
          {formatDuration(seconds)}
        </span>
      )}
    </>
  );
};

export default VideoThumb;
