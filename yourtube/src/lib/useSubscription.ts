import { useEffect, useState } from "react";
import { toast } from "sonner";
import axiosInstance from "./axiosinstance";

export const useSubscription = (channelId: string, user: any) => {
  const [count, setcount] = useState(0);
  const [subscribed, setsubscribed] = useState(false);

  useEffect(() => {
    if (!channelId) return;
    axiosInstance.get(`/subscribe/count/${channelId}`).then((res) => setcount(res.data.count)).catch(() => {});
    if (!user) return setsubscribed(false);
    axiosInstance.get(`/subscribe/status/${channelId}`).then((res) => setsubscribed(res.data.subscribed)).catch(() => {});
  }, [channelId, user?._id]);

  const toggle = async () => {
    if (!user) return toast.error("Sign in to subscribe");
    try {
      const res = await axiosInstance.post(`/subscribe/${channelId}`);
      setsubscribed(res.data.subscribed);
      setcount(res.data.count);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Could not update your subscription");
    }
  };
  return { count, subscribed, toggle };
};

export const subscribers = (count: number) => `${count} subscriber${count === 1 ? "" : "s"}`;
