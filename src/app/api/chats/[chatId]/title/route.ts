import { db } from "@/server/db";
import { chats } from "@/server/db/schema";
import { auth } from "@/server/auth";
import { eq, and } from "drizzle-orm";
import { NextResponse } from "next/server";
import { google } from "@ai-sdk/google";
import { generateText } from "ai";

// POST generate title from first message
export async function POST(
  req: Request,
  { params }: { params: Promise<{ chatId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { chatId } = await params;
  const { firstMessage } = await req.json();

  // Verify chat belongs to user
  const chat = await db.query.chats.findFirst({
    where: and(eq(chats.id, chatId), eq(chats.userId, session.user.id)),
  });

  if (!chat) {
    return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  }

  // Generate title using AI
  const { text: title } = await generateText({
    model: google("gemini-2.5-flash"),
    system:
      "Generate a very short, concise title (3-5 words max) for a chat conversation based on the user's first message. Only respond with the title, nothing else. No quotes or punctuation.",
    prompt: firstMessage,
  });

  // Update chat title
  const [updatedChat] = await db
    .update(chats)
    .set({ title: title.trim() })
    .where(eq(chats.id, chatId))
    .returning();

  return NextResponse.json({ title: updatedChat?.title });
}
