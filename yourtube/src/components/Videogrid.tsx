import React, { useEffect, useState } from "react";
import Videocard from "./videocard";
import axiosInstance from "@/lib/axiosinstance";

const Videogrid = () => {
  const [videos, setvideo] = useState<any[]>([]);
  const [loading, setloading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchvideo = async () => {
      try {
        setErrorMsg(null);
        const res = await axiosInstance.get("/video/getall");
        const list = Array.isArray(res.data) ? res.data : res.data?.videos ?? [];
        setvideo(Array.isArray(list) ? list : []);
      } catch (error) {
        console.error("Failed to fetch videos:", error);
        setvideo([]);
        setErrorMsg("Could not load videos. Check that the backend server is running.");
      } finally {
        setloading(false);
      }
    };
    fetchvideo();
  }, []);

  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {loading ? (
        Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-video animate-pulse rounded-xl bg-secondary" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-secondary" />
          </div>
        ))
      ) : errorMsg ? (
        <p className="col-span-full text-sm text-muted-foreground">{errorMsg}</p>
      ) : videos.length === 0 ? (
        <p className="col-span-full text-sm text-muted-foreground">No videos found.</p>
      ) : (
        videos.map((video: any) => <Videocard key={video._id} video={video} />)
      )}
    </div>
  );
};

export default Videogrid;
