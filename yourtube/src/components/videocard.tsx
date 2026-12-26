"use clinet";
import VideoThumb from "./VideoThumb";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

const videos = "/video/vdo.mp4";
export default function VideoCard({ video }: any) {
  return (
    <Link href={`/watch/${video?._id}`} className="group">
      <div className="space-y-3">
        <div className="relative aspect-video overflow-hidden rounded-xl border bg-secondary">
          <VideoThumb video={video} />
          {video?.premium && (
            <span className="absolute left-2 top-2 rounded-md bg-[#e11d48] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white">Premium</span>
          )}
        </div>
        <div className="flex gap-3">
          <Avatar className="h-9 w-9 flex-shrink-0 border">
            <AvatarImage src={video?.uploaderimage} />
            <AvatarFallback>{video?.videochanel[0]}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-medium leading-snug tracking-tight line-clamp-2">
              {video?.videotitle}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{video?.videochanel}</p>
            <p className="text-sm text-muted-foreground">
              {video?.views.toLocaleString()} views •{" "}
              {formatDistanceToNow(new Date(video?.createdAt))} ago
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
