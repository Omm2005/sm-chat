import { db } from "@/server/db";
import { chats, messages } from "@/server/db/schema";
import { auth } from "@/server/auth";
import { eq, desc } from "drizzle-orm";
import { NextResponse } from "next/server";

// GET all chats for current user
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userChats = await db
    .select()
    .from(chats)
    .where(eq(chats.userId, session.user.id))
    .orderBy(desc(chats.updatedAt));

  return NextResponse.json(userChats);
}

// POST create new chat
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { title } = await req.json();

  const [newChat] = await db
    .insert(chats)
    .values({
      userId: session.user.id,
      title: title || "New Chat",
    })
    .returning();

  return NextResponse.json(newChat);
}
