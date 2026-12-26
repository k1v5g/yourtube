import ChannelHeader from "@/components/ChannelHeader";
import Channeltabs from "@/components/Channeltabs";
import ChannelVideos from "@/components/ChannelVideos";
import VideoUploader from "@/components/VideoUploader";
import { useUser } from "@/lib/AuthContext";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import axiosInstance from "@/lib/axiosinstance";

const index = () => {
  const router = useRouter();
  const { id } = router.query;
  const { user } = useUser();
  const [channel, setchannel] = useState<any>(null);
  const [videos, setvideos] = useState<any[]>([]);
  const [loading, setloading] = useState(true);

  const fetchchannel = async () => {
    try {
      const res = await axiosInstance.get(`/user/${id}`);
      const all = await axiosInstance.get("/video/getall");
      setchannel(res.data);
      setvideos(all.data.filter((vid: any) => vid.uploader === id));
    } catch (error) {
      console.log(error);
    } finally {
      setloading(false);
    }
  };
  useEffect(() => {
    if (id) fetchchannel();
  }, [id]);

  if (loading) return <div className="flex-1 p-6 text-muted-foreground">Loading..</div>;
  if (!channel?.channelname) return <div className="flex-1 p-6 text-muted-foreground">Channel not found</div>;
  return (
    <div className="min-h-screen min-w-0 flex-1 bg-background">
      <div className="max-w-full mx-auto">
        <ChannelHeader channel={channel} user={user} />
        <Channeltabs />
        {user?._id === id && (
          <div className="px-4 pb-8 md:px-6">
            <VideoUploader
              channelId={id}
              channelName={channel.channelname}
              onUploaded={fetchchannel}
            />
          </div>
        )}
        <div className="px-4 pb-8 md:px-6">
          <ChannelVideos videos={videos} />
        </div>
      </div>
    </div>
  );
};

export default index;
