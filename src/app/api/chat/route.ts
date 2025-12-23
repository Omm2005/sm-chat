import { streamText, type UIMessage, convertToModelMessages } from "ai";
import { google } from "@ai-sdk/google";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { chats } from "@/server/db/schema";
import { eq, and } from "drizzle-orm";
import { NextResponse } from "next/server";
import { withSupermemory } from "@supermemory/tools/ai-sdk";
import { weatherTool } from "@/lib/tools/weather";
import { placesTool } from "@/lib/tools/places";
import { eventsTool } from "@/lib/tools/events";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { messages, chatId }: { messages: UIMessage[]; chatId?: string } =
    await req.json();

  // If chatId is provided, verify it belongs to the user
  if (chatId) {
    const chat = await db.query.chats.findFirst({
      where: and(eq(chats.id, chatId), eq(chats.userId, session.user.id)),
    });

    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }
  }

  const result = streamText({
    model: withSupermemory(
      google("gemini-2.5-flash"),
      session.user.id as string,
      {
        addMemory: "always",
      }
    ),
    tools: {
      weather: weatherTool,
      places: placesTool,
      events: eventsTool,
    },
    messages: convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
}
