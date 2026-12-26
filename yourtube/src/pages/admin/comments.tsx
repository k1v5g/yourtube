import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/lib/axiosinstance";
import { useUser } from "@/lib/AuthContext";

const index = () => {
  const [comments, setComments] = useState<any[]>([]);
  const { user } = useUser();

  useEffect(() => {
    if (!user?.isadmin) return;
    axiosInstance
      .get(`/comment/flagged/${user._id}`)
      .then((res) => setComments(res.data))
      .catch((error) => console.log(error));
  }, [user]);

  const review = async (id: string, keep: boolean) => {
    try {
      await axiosInstance.post(`/comment/review/${id}`, { userId: user._id, keep });
      setComments((prev) => prev.filter((c) => c._id !== id));
    } catch (error) {
      console.log(error);
    }
  };

  if (!user?.isadmin) return <main className="flex-1 px-4 py-6 md:px-6">Admins only.</main>;
  return (
    <main className="flex-1 px-4 py-6 md:px-6">
      <div className="max-w-4xl space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Reported comments</h1>
        {comments.length === 0 && <p className="text-gray-600">Nothing to review.</p>}
        {comments.map((c) => (
          <div key={c._id} className="rounded-xl border bg-card p-4 space-y-2">
            <p className="text-sm font-medium">{c.usercommented}</p>
            <p className="text-sm">{c.commentbody}</p>
            <p className="text-xs text-gray-500">
              Reasons: {c.reports.map((r: any) => r.reason).join(", ")}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => review(c._id, true)}>Keep</Button>
              <Button onClick={() => review(c._id, false)}>Delete</Button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
};

export default index;
