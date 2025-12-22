//@ts-ignore
import "@/styles/globals.css";

import { type Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "@/components/Provider/theme-provider";
import Image from "next/image";
import blob from "@/../public/noiseblob.png"
import { SidebarProvider } from "@/hooks/use-sidebar";
import { ChatProvider } from "@/hooks/use-chat-context";
import { AuthenticatedLayout } from "@/components/AuthenticatedLayout";


export const metadata: Metadata = {
  title: "SM Chat",
  description: "Your personal chat assistant",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable}`} suppressHydrationWarning>
      <body>
        <SessionProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <SidebarProvider>
              <ChatProvider>
                <AuthenticatedLayout>
                  {children}
                </AuthenticatedLayout>
              </ChatProvider>
            </SidebarProvider>
            {/* Noise blob accent */}
            {/* <Image
              src={blob}
              alt="Blob"
              width={blob.width}
              height={blob.height}
              aria-hidden
              className="pointer-events-none fixed -left-32 -bottom-40 opacity-80 dark:opacity-60 blur-3xl z-0"
            /> */}
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
