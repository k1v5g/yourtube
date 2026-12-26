import { Clock, Download, History, Home, Star, ThumbsUp, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useState } from "react";
import { Button } from "./ui/button";
import Channeldialogue from "./channeldialogue";
import { useUser } from "@/lib/AuthContext";

const library = [
  { href: "/history", label: "History", icon: History },
  { href: "/liked", label: "Liked", icon: ThumbsUp },
  { href: "/watch-later", label: "Watch later", icon: Clock },
  { href: "/downloads", label: "Downloads", icon: Download },
  { href: "/plans", label: "Plans", icon: Star },
];

const Sidebar = ({ mobile, wide, onclose }: any) => {
  const { user } = useUser();
  const router = useRouter();
  const [isdialogeopen, setisdialogeopen] = useState(false);

  const item = ({ href, label, icon: Icon }: any) => (
    <Link
      key={href}
      href={href}
      onClick={onclose}
      className={`tap flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
        wide ? "" : "md:flex-col md:gap-1 md:px-1 md:text-[10px]"
      } ${router.pathname === href ? "bg-secondary font-medium" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );

  return (
    <>
      {mobile && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={onclose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto border-r bg-card p-2 pt-[calc(env(safe-area-inset-top)+0.5rem)] transition-transform ${
          mobile ? "translate-x-0" : "-translate-x-full"
        } md:sticky md:top-14 md:z-10 md:h-[calc(100vh-3.5rem)] md:shrink-0 md:translate-x-0 md:pt-2 ${wide ? "md:w-60" : "md:w-[72px]"}`}
      >
        <nav className="space-y-1">
          {item({ href: "/", label: "Home", icon: Home })}
          {user && (
            <div className="mt-2 space-y-1 border-t pt-2">
              {library.map(item)}
              {user.channelname ? (
                item({ href: `/channel/${user._id}`, label: "Your channel", icon: User })
              ) : (
                <div className={wide ? "px-1 pt-1" : "px-1 pt-1 md:hidden"}>
                  <Button variant="secondary" size="sm" className="tap w-full" onClick={() => setisdialogeopen(true)}>
                    Create Channel
                  </Button>
                </div>
              )}
            </div>
          )}
        </nav>
        <Channeldialogue isopen={isdialogeopen} onclose={() => setisdialogeopen(false)} mode="create" />
      </aside>
    </>
  );
};

export default Sidebar;
