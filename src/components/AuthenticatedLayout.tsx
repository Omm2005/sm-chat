"use client";

import { useSession } from "next-auth/react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import FloatingMenu from "@/components/FloatingMenu";

export function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated" && !!session;

  if (status === "loading") {
    return (
      <div className="flex flex-col w-full h-screen bg-background text-foreground antialiased">
        <main className="flex-1 overflow-hidden w-screen relative flex h-full">
          <div className="flex-1 p-4 lg:p-8 mx-auto w-full h-full overflow-auto flex justify-center items-center relative">
            {children}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full h-screen bg-background text-foreground antialiased" suppressHydrationWarning>
      {isAuthenticated && <Navbar />}
      <main className="flex-1 overflow-hidden w-screen relative flex h-full">
        <div className="flex-1 p-4 lg:p-8 mx-auto w-full h-full overflow-auto flex justify-center items-center relative">
          {children}
          {isAuthenticated && <FloatingMenu />}
        </div>
        {isAuthenticated && <Sidebar />}
      </main>
    </div>
  );
}
