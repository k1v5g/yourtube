import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/lib/axiosinstance";
import { useUser } from "@/lib/AuthContext";
import { errormessage, getoffline, getsaved, removeoffline, savevideo } from "@/lib/offline";

const index = () => {
  const [data, setdata] = useState<any>(null);
  const { user } = useUser();
  const [saved, setsaved] = useState<string[]>([]);
  const [playing, setplaying] = useState<any>(null);

  const loadsaved = async () => {
    try {
      setsaved(await getsaved());
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    loadsaved();
  }, []);
  useEffect(() => {
    setplaying(null);
  }, [user?._id]);
  useEffect(() => {
    return () => {
      if (playing) URL.revokeObjectURL(playing.url);
    };
  }, [playing]);

  const play = async (id: string) => {
    const item = await getoffline(user._id, id);
    if (item) setplaying({ id, url: URL.createObjectURL(item.blob) });
  };
  const todevice = async (id: string) => {
    const item = await getoffline(user._id, id);
    if (!item) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(item.blob);
    link.download = item.filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const remove = async (id: string) => {
    await removeoffline(user._id, id);
    if (playing?.id === id) setplaying(null);
    loadsaved();
  };
  const redownload = async (video: any) => {
    try {
      await savevideo(user._id, video);
      loadsaved();
      load();
    } catch (error) {
      toast.error(await errormessage(error));
    }
  };

  const load = async () => {
    try {
      const res = await axiosInstance.get(`/download/user/${user._id}`);
      setdata(res.data);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    if (user) load();
  }, [user]);

  if (!user) return <main className="flex-1 px-4 py-6 md:px-6">Sign in to see your downloads.</main>;
  if (!data) return <main className="flex-1 px-4 py-6 md:px-6">Loading..</main>;
  const list = data.downloads.filter(
    (item: any, i: number) => data.downloads.findIndex((d: any) => d.videoid?._id === item.videoid?._id) === i
  );
  return (
    <main className="flex-1 px-4 py-6 md:px-6">
      <div className="max-w-4xl space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Downloads</h1>
        <p className="text-sm text-gray-600">
          Plan: <span className="capitalize font-medium">{data.plan}</span> •{" "}
          {data.limit === null ? "Unlimited downloads" : `${Math.max(data.limit - data.used, 0)} of ${data.limit} left today`} •{" "}
          {data.downloads.length} total
        </p>
        <Link href="/plans" className="text-sm text-blue-600">View plans</Link>
        {data.downloads.length === 0 && <p className="text-gray-600">No downloads yet.</p>}
        {list.map((item: any) => (
          <div key={item._id} className="rounded-xl border bg-card p-4">
            {item.videoid ? (
              <Link href={`/watch/${item.videoid._id}`} className="font-medium">
                {item.videoid.videotitle}
              </Link>
            ) : (
              <p className="font-medium">Video removed</p>
            )}
            <p className="text-sm text-gray-600">{item.videoid?.videochanel}</p>
            <p className="text-xs text-gray-500">
              {new Date(item.createdAt).toLocaleString()} • {item.plan} plan
            </p>
            {item.videoid && (
              <div className="flex gap-2 mt-2">
                {saved.includes(`${user._id}_${item.videoid._id}`) ? (
                  <>
                    <Button size="sm" onClick={() => play(item.videoid._id)}>Play</Button>
                    {data.plan === "gold" && (
                      <Button size="sm" variant="outline" onClick={() => todevice(item.videoid._id)}>
                        Save to device
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => remove(item.videoid._id)}>Remove</Button>
                  </>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => redownload(item.videoid)}>
                    Download again
                  </Button>
                )}
              </div>
            )}
            {playing && playing.id === item.videoid?._id && (
              <video
                src={playing.url}
                onTimeUpdate={(e) => {
                  const player = e.currentTarget;
                  if (data.minutes && player.currentTime >= data.minutes * 60) {
                    player.pause();
                    player.currentTime = data.minutes * 60;
                  }
                }}
                controls
                autoPlay className="w-full mt-3 rounded-lg bg-black" />
            )}
          </div>
        ))}
      </div>
    </main>
  );
};

export default index;
