import { auth } from "@/server/auth";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const session = await auth(); 

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex h-full w-full items-center justify-center z-10">
      <div className="text-center text-muted-foreground">
        <p className="text-lg font-medium">Welcome to SM Chat</p>
        <p className="text-sm mt-1">Open the sidebar to start chatting →</p>
      </div>
    </div>
  );
}
