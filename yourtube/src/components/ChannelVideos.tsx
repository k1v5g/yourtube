import VideoCard from "./videocard";
export default function ChannelVideos({ videos }: any) {
  if (videos.length === 0) {
    return (
      <div className="rounded-2xl border bg-card px-4 py-14 text-center">
        <p className="text-muted-foreground">No videos uploaded yet.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold tracking-tight">Videos</h2>
      <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {videos.map((video: any) => (
          <VideoCard key={video._id} video={video} />
        ))}
      </div>
    </div>
  );
}
