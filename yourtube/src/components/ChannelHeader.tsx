import React from "react";
import { subscribers, useSubscription } from "@/lib/useSubscription";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";

const banner = [
  "radial-gradient(60% 130% at 88% 0%, rgba(225,29,72,.38), transparent 60%)",
  "linear-gradient(115deg, transparent 38%, rgba(255,255,255,.07) 50%, transparent 62%)",
  "radial-gradient(50% 110% at 8% 100%, rgba(255,255,255,.09), transparent 60%)",
  "linear-gradient(180deg, #151518, #0a0a0b)",
].join(",");
const perforation = "repeating-linear-gradient(90deg, rgba(255,255,255,.55) 0 10px, transparent 10px 24px)";

const ChannelHeader = ({ channel, user }: any) => {
  const sub = useSubscription(channel?._id, user);
  const handle = channel?.channelname.toLowerCase().replace(/\s+/g, "");
  return (
    <div className="w-full">
      <div className="relative h-36 overflow-hidden md:h-52 lg:h-60" style={{ backgroundImage: banner }}>
        <div className="absolute inset-x-0 top-2 h-2 opacity-25" style={{ backgroundImage: perforation }} />
        <div className="absolute inset-x-0 bottom-3 h-2 opacity-25" style={{ backgroundImage: perforation }} />
        <span className="absolute inset-0 flex select-none items-center justify-center truncate px-6 text-5xl font-semibold tracking-tighter text-white/10 md:text-8xl">
          {channel?.channelname}
        </span>
        <div className="absolute inset-x-0 bottom-0 h-px bg-[#e11d48]/70" />
      </div>

      <div className="px-4 pb-6 md:px-6">
        <div className="flex flex-col items-start gap-4 md:flex-row md:items-end">
          <Avatar className="-mt-10 h-20 w-20 border-4 border-background md:-mt-14 md:h-28 md:w-28">
            <AvatarImage src={channel?.image} />
            <AvatarFallback className="bg-secondary text-2xl font-semibold">{channel?.channelname[0]}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="truncate text-2xl font-semibold tracking-tight md:text-3xl">{channel?.channelname}</h1>
            <p className="text-sm text-muted-foreground">@{handle} • {subscribers(sub.count)}</p>
            {channel?.description && <p className="max-w-2xl text-sm text-muted-foreground">{channel?.description}</p>}
          </div>
          {user?._id !== channel?._id && (
            <Button
              onClick={sub.toggle}
              variant={sub.subscribed ? "outline" : "default"}
              className="tap rounded-full px-6"
            >
              {sub.subscribed ? "Subscribed" : "Subscribe"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChannelHeader;
