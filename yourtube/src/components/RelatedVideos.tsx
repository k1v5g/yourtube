import Link from "next/link";
import VideoThumb from "./VideoThumb";
import Image from "next/image";
import { formatDistanceToNow } from "date-fns";

interface RelatedVideosProps {
  videos: Array<{
    _id: string;
    videotitle: string;
    videochanel: string;
    views: number;
    createdAt: string;
    filepath: string;
  }>;
}
const vid = "/video/vdo.mp4";
export default function RelatedVideos({ videos }: RelatedVideosProps) {
  return (
    <div className="space-y-3">
      {videos.map((video) => (
        <Link
          key={video._id}
          href={`/watch/${video._id}`}
          className="group flex gap-3"
        >
          <div className="relative aspect-video w-40 flex-shrink-0 overflow-hidden rounded-lg border bg-secondary sm:w-44 lg:w-40">
            <VideoThumb video={video} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-medium leading-snug tracking-tight line-clamp-2">
              {video.videotitle}
            </h3>
            <p className="text-xs text-gray-600 mt-1">{video.videochanel}</p>
            <p className="text-xs text-gray-600">
              {video.views.toLocaleString()} views •{" "}
              {formatDistanceToNow(new Date(video.createdAt))} ago
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}
