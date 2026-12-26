import React, { useEffect, useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import axiosInstance from "@/lib/axiosinstance";

const CommentActions = ({ comment, user, lang }: any) => {
  const [votes, setvotes] = useState({ likes: comment.likes || [], dislikes: comment.dislikes || [] });
  const [translated, settranslated] = useState("");
  const [busy, setbusy] = useState(false);

  useEffect(() => {
    settranslated("");
  }, [lang, comment.commentbody]);

  const send = async (path: string, body: any) => {
    try {
      const res = await axiosInstance.post(`/comment/${path}/${comment._id}`, body);
      return res.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Something went wrong");
    }
  };
  const react = async (type: string) => {
    if (!user) return toast.error("Sign in first");
    const data = await send("react", { userId: user._id, type });
    if (data) setvotes(data);
  };
  const report = async (reason: string) => {
    if (await send("report", { userId: user._id, reason })) toast.success("Reported for review");
  };
  const translate = async () => {
    if (translated) return settranslated("");
    setbusy(true);
    const data = await send("translate", { lang });
    if (data) settranslated(data.text);
    setbusy(false);
  };

  return (
    <div className="mt-1 space-y-1">
      {translated && <p className="rounded-lg border bg-card p-2 text-sm">{translated}</p>}
      <div className="flex items-center gap-4 text-sm text-gray-500">
        <button className="flex items-center gap-1" onClick={() => react("like")}>
          <ThumbsUp className={`w-4 h-4 ${votes.likes.includes(user?._id) ? "fill-black text-black" : ""}`} />
          {votes.likes.length}
        </button>
        <button className="flex items-center gap-1" onClick={() => react("dislike")}>
          <ThumbsDown className={`w-4 h-4 ${votes.dislikes.includes(user?._id) ? "fill-black text-black" : ""}`} />
          {votes.dislikes.length}
        </button>
        <button onClick={translate} disabled={busy}>
          {busy ? "Translating..." : translated ? "Show original only" : "Translate"}
        </button>
        {user && comment.userid !== user._id && (
          <select value="" onChange={(e) => report(e.target.value)} className="rounded bg-background text-foreground">
            <option value="" disabled>Report</option>
            <option>Spam</option>
            <option>Abusive</option>
            <option>Other</option>
          </select>
        )}
      </div>
    </div>
  );
};

export default CommentActions;
