import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import { Toaster } from "@/components/ui/sonner";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import "@fontsource-variable/inter";
import Head from "next/head";
import { useState } from "react";
import { UserProvider } from "../lib/AuthContext";
export default function App({ Component, pageProps }: AppProps) {
  const [nav, setnav] = useState({ mobile: false, wide: true });
  return (
    <UserProvider>
      <div className="min-h-screen bg-background text-foreground">
        <Head>
          <title>YourTube</title>
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        </Head>
        <Header
          onmenu={() =>
            window.innerWidth < 768 ? setnav({ ...nav, mobile: !nav.mobile }) : setnav({ ...nav, wide: !nav.wide })
          }
        />
        <Toaster />
        <div className="flex">
          <Sidebar mobile={nav.mobile} wide={nav.wide} onclose={() => setnav({ ...nav, mobile: false })} />
          <Component {...pageProps} />
        </div>
      </div>
    </UserProvider>
  );
}
