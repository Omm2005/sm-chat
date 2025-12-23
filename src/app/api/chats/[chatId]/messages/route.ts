import { db } from "@/server/db";
import { chats, messages } from "@/server/db/schema";
import { auth } from "@/server/auth";
import { eq, and } from "drizzle-orm";
import { NextResponse } from "next/server";

// POST save messages to chat
export async function POST(
  req: Request,
  { params }: { params: Promise<{ chatId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { chatId } = await params;
  const { messages: newMessages } = await req.json();

  // Verify chat belongs to user
  const chat = await db.query.chats.findFirst({
    where: and(eq(chats.id, chatId), eq(chats.userId, session.user.id)),
  });

  if (!chat) {
    return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  }

  // Insert messages
  if (newMessages && newMessages.length > 0) {
    await db.insert(messages).values(
      newMessages.map(
        (msg: { id: string; role: string; content: string; parts?: unknown }) => ({
          id: msg.id,
          chatId,
          role: msg.role,
          content: msg.content ?? "",
          parts: msg.parts ?? null,
        }),
      ),
    );
  }

  // Update chat's updatedAt
  await db
    .update(chats)
    .set({ updatedAt: new Date() })
    .where(eq(chats.id, chatId));

  return NextResponse.json({ success: true });
}

// DELETE all messages from chat
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ chatId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { chatId } = await params;

  // Verify chat belongs to user
  const chat = await db.query.chats.findFirst({
    where: and(eq(chats.id, chatId), eq(chats.userId, session.user.id)),
  });

  if (!chat) {
    return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  }

  await db.delete(messages).where(eq(messages.chatId, chatId));

  return NextResponse.json({ success: true });
}
