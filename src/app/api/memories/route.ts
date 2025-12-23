import { auth } from "@/server/auth";
import { NextResponse } from "next/server";
import Supermemory from "supermemory";
import { db } from "@/server/db";
import { spaces } from "@/server/db/schema";

const client = new Supermemory({
  apiKey: process.env.SUPERMEMORY_API_KEY!,
});

// POST - Add a new memory
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { content, spaceId, spaceColor } = await req.json();

  const sanitizeTagValue = (value: string) =>
    value.trim().replace(/[^a-zA-Z0-9_-]/g, "_");

  const buildSpaceTag = (slug?: string) => {
    if (!slug) return undefined;
    return `space_${slug}`;
  };

  const buildColorTag = (slug?: string, color?: string) => {
    if (!slug) return undefined;
    if (!color || typeof color !== "string" || !color.trim()) return undefined;
    const normalizedColor = sanitizeTagValue(color.trim().replace(/^#/, ""));
    return `spacecolor_${slug}_${normalizedColor}`;
  };

  const rawSpace = typeof spaceId === "string" && spaceId.trim() ? spaceId.trim() : undefined;
  const spaceSlug = rawSpace ? sanitizeTagValue(rawSpace) : undefined;
  const spaceTag = buildSpaceTag(spaceSlug);
  const colorTag = buildColorTag(spaceSlug, spaceColor);
  const storedSpaceColor = typeof spaceColor === "string" && spaceColor.trim() ? spaceColor.trim() : undefined;
  if (spaceTag) {
    await db
      .insert(spaces)
      .values({
        id: spaceSlug!,
        userId: session.user.id,
        name: rawSpace || spaceSlug!,
        color: storedSpaceColor || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: spaces.id,
        set: {
          name: rawSpace || spaceSlug!,
          color: storedSpaceColor || null,
          updatedAt: new Date(),
        },
      });
  }

  if (!content || typeof content !== "string") {
    return NextResponse.json({ error: "Content is required" }, { status: 400 });
  }

  try {
    const response = await client.memories.add({
      content,
      containerTags: [
        session.user.id,
        ...(spaceTag ? [spaceTag] : []),
        ...(colorTag ? [colorTag] : []),
      ],
      metadata: {
        ...(spaceSlug ? { spaceId: spaceSlug } : {}),
        ...(storedSpaceColor ? { spaceColor: storedSpaceColor } : {}),
      },
    });

    console.log("Memory added:", response);
    return NextResponse.json({ success: true, memory: response });
  } catch (error) {
    console.error("Failed to add memory:", error);
    return NextResponse.json(
      { error: "Failed to add memory" },
      { status: 500 }
    );
  }
}

// GET - Search memories
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q") || "";
  const limit = parseInt(searchParams.get("limit") || "10");

  try {
    const response = await client.search.execute({
      q: query || "*",
      containerTags: [session.user.id],
      limit,
      includeFullDocs: true,
    });

    return NextResponse.json({ success: true, results: response.results });
  } catch (error) {
    console.error("Failed to search memories:", error);
    return NextResponse.json(
      { error: "Failed to search memories" },
      { status: 500 }
    );
  }
}
