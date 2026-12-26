import React, { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import {
  Clock,
  Download,
  MoreHorizontal,
  Share,
  ThumbsDown,
  ThumbsUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/router";
import { errormessage, getoffline, savevideo } from "@/lib/offline";
import { formatDistanceToNow } from "date-fns";
import { useUser } from "@/lib/AuthContext";
import { subscribers, useSubscription } from "@/lib/useSubscription";
import axiosInstance from "@/lib/axiosinstance";

const VideoInfo = ({ video }: any) => {
  const [likes, setlikes] = useState(video.Like || 0);
  const [dislikes, setDislikes] = useState(video.Dislike || 0);
  const [isLiked, setIsLiked] = useState(false);
  const [isDisliked, setIsDisliked] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const { user } = useUser();
  const sub = useSubscription(video.uploader, user);
  const router = useRouter();
  const [desc, setdesc] = useState(video.description || "");
  const [editing, setediting] = useState(false);
  const [draft, setdraft] = useState("");
  useEffect(() => {
    setdesc(video.description || "");
    setediting(false);
  }, [video._id]);
  const savedescription = async () => {
    try {
      const res = await axiosInstance.patch(`/video/${video._id}/description`, { description: draft });
      setdesc(res.data.description);
      setediting(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Could not save the description");
    }
  };
  const [isWatchLater, setIsWatchLater] = useState(false);

  // const user: any = {
  //   id: "1",
  //   name: "John Doe",
  //   email: "john@example.com",
  //   image: "https://github.com/shadcn.png?height=32&width=32",
  // };
  useEffect(() => {
    setlikes(video.Like || 0);
    setDislikes(video.Dislike || 0);
    setIsLiked(false);
    setIsDisliked(false);
    setIsWatchLater(false);
  }, [video]);

  useEffect(() => {
    if (!user) return;
    const loadstatus = async () => {
      try {
        const liked = await axiosInstance.get(`/like/${user._id}`);
        const saved = await axiosInstance.get(`/watch/${user._id}`);
        const match = (item: any) => item.videoid?._id === video._id;
        setIsLiked(liked.data.some(match));
        setIsWatchLater(saved.data.some(match));
      } catch (error) {
        console.log(error);
      }
    };
    loadstatus();
  }, [user, video._id]);

  useEffect(() => {
    const handleviews = async () => {
      if (user) {
        try {
          return await axiosInstance.post(`/history/${video._id}`, {
            userId: user?._id,
          });
        } catch (error) {
          return console.log(error);
        }
      } else {
        return await axiosInstance.post(`/history/views/${video?._id}`);
      }
    };
    handleviews();
  }, [user, video._id]);
  const handleLike = async () => {
    if (!user) return;
    try {
      const res = await axiosInstance.post(`/like/${video._id}`, {
        userId: user?._id,
      });
      setIsLiked(res.data.liked);
      setlikes((prev: any) => prev + (res.data.liked ? 1 : -1));
      if (res.data.liked && isDisliked) {
        setDislikes((prev: any) => prev - 1);
        setIsDisliked(false);
      }
    } catch (error) {
      console.log(error);
    }
  };
  const handleWatchLater = async () => {
    try {
      const res = await axiosInstance.post(`/watch/${video._id}`, {
        userId: user?._id,
      });
      if (res.data.watchlater) {
        setIsWatchLater(true);
      } else {
        setIsWatchLater(false);
      }
    } catch (error) {
      console.log(error);
    }
  };
  const handleDislike = async () => {
    if (!user) return;
    if (isLiked) await handleLike();
    setDislikes((prev: any) => prev + (isDisliked ? -1 : 1));
    setIsDisliked(!isDisliked);
  };
  const handleDownload = async () => {
    if (!user) return toast.error("Sign in to download");
    const action = { label: "Downloads", onClick: () => router.push("/downloads") };
    try {
      if (await getoffline(user._id, video._id)) return toast.info("Already in your Downloads", { action });
      await savevideo(user._id, video);
      toast.success("Saved to Downloads", { action });
    } catch (error) {
      toast.error(await errormessage(error), { action: { label: "Plans", onClick: () => router.push("/plans") } });
    }
  };

  const handleparty = async () => {
    if (!user) return toast.error("Sign in to start a watch party");
    try {
      const res = await axiosInstance.post("/party/create", { userId: user._id, videoId: video._id });
      router.push(`/party/${res.data.code}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Could not start the party");
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">{video.videotitle}</h1>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border">
            <AvatarImage src={video.uploaderimage} />
            <AvatarFallback>{video.videochanel[0]}</AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-medium">{video.videochanel}</h3>
            <p className="text-xs text-muted-foreground">{subscribers(sub.count)}</p>
          </div>
          {user?._id !== video.uploader && (
            <Button
              variant={sub.subscribed ? "outline" : "default"}
              className="tap ml-2 rounded-full px-5"
              onClick={sub.toggle}
            >
              {sub.subscribed ? "Subscribed" : "Subscribe"}
            </Button>
          )}
        </div>
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 [&>*]:shrink-0">
          <div className="flex items-center rounded-full bg-gray-100">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-l-full"
              onClick={handleLike}
            >
              <ThumbsUp
                className={`w-5 h-5 mr-2 ${
                  isLiked ? "fill-black text-black" : ""
                }`}
              />
              {likes.toLocaleString()}
            </Button>
            <div className="h-6 w-px bg-border" />
            <Button
              variant="ghost"
              size="sm"
              className="rounded-r-full"
              onClick={handleDislike}
            >
              <ThumbsDown
                className={`w-5 h-5 mr-2 ${
                  isDisliked ? "fill-black text-black" : ""
                }`}
              />
              {dislikes.toLocaleString()}
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className={`bg-gray-100 rounded-full ${
              isWatchLater ? "text-primary" : ""
            }`}
            onClick={handleWatchLater}
          >
            <Clock className="w-5 h-5 mr-2" />
            {isWatchLater ? "Saved" : "Watch Later"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="bg-gray-100 rounded-full"
          >
            <Share className="w-5 h-5 mr-2" />
            Share
          </Button>
          <Button variant="ghost" size="sm" className="bg-gray-100 rounded-full" onClick={handleparty}>
            <Users className="w-5 h-5 mr-2" />
            Watch party
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="bg-gray-100 rounded-full"
            onClick={handleDownload}
          >
            <Download className="w-5 h-5 mr-2" />
            Download
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="bg-gray-100 rounded-full"
          >
            <MoreHorizontal className="w-5 h-5" />
          </Button>
        </div>
      </div>
      <div className="rounded-xl border bg-card p-4">
        <div className="flex gap-4 text-sm font-medium mb-2">
          <span>{video.views.toLocaleString()} views</span>
          <span>{formatDistanceToNow(new Date(video.createdAt))} ago</span>
        </div>
        {editing ? (
          <div className="space-y-2">
            <textarea
              value={draft}
              onChange={(e) => setdraft(e.target.value)}
              maxLength={1000}
              className="min-h-[100px] w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-[#e11d48]/60"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={savedescription}>Save</Button>
              <Button size="sm" variant="ghost" onClick={() => setediting(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <>
            {desc ? (
              <p className={`whitespace-pre-line break-words text-sm ${showFullDescription ? "" : "line-clamp-3"}`}>{desc}</p>
            ) : (
              <p className="text-sm text-muted-foreground">No description</p>
            )}
            <div className="mt-2 flex gap-4">
              {desc.length > 150 && (
                <button className="text-sm font-medium" onClick={() => setShowFullDescription(!showFullDescription)}>
                  {showFullDescription ? "Show less" : "Show more"}
                </button>
              )}
              {user?._id === video.uploader && (
                <button
                  className="text-sm text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setdraft(desc);
                    setediting(true);
                  }}
                >
                  Edit description
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default VideoInfo;
