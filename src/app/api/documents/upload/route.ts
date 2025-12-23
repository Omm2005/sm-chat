import { auth } from "@/server/auth";
import { NextResponse } from "next/server";
import { Supermemory } from "supermemory";
import { db } from "@/server/db";
import { spaces } from "@/server/db/schema";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const spaceId = formData.get("spaceId");
    const spaceColor = formData.get("spaceColor");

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

    const rawSpace = typeof spaceId === "string" && (spaceId as string).trim() ? (spaceId as string).trim() : undefined;
    const spaceSlug = rawSpace ? sanitizeTagValue(rawSpace) : undefined;
    const spaceTag = buildSpaceTag(spaceSlug);
    const colorTag = buildColorTag(spaceSlug, spaceColor as string | undefined);
    const storedSpaceColor =
      typeof spaceColor === "string" && (spaceColor as string).trim()
        ? (spaceColor as string).trim()
        : undefined;
    if (spaceTag) {
      await db
        .insert(spaces)
        .values({
          id: spaceSlug!,
          userId: session.user.id,
          name: (rawSpace as string) || spaceSlug!,
          color: storedSpaceColor || null,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: spaces.id,
          set: {
            name: (rawSpace as string) || spaceSlug!,
            color: storedSpaceColor || null,
            updatedAt: new Date(),
          },
        });
    }

    if (!file) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    // Convert file to base64 and use the SDK
    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    
    // Determine content type
    const contentType = file.type || "application/octet-stream";
    const dataUrl = `data:${contentType};base64,${base64}`;

    const client = new Supermemory({
      apiKey: process.env.SUPERMEMORY_API_KEY,
    });

    // Use memories.add with the file content as a data URL
    const result = await client.memories.add({
      content: dataUrl,
      containerTags: [
        session.user.id,
        ...(spaceTag ? [spaceTag] : []),
        ...(colorTag ? [colorTag] : []),
      ],
      metadata: {
        ...(spaceSlug ? { spaceId: spaceSlug } : {}),
        ...(storedSpaceColor ? { spaceColor: storedSpaceColor } : {}),
        filename: file.name,
        fileType: contentType,
        fileSize: file.size,
        uploadedAt: new Date().toISOString(),
      },
    });

    return NextResponse.json({ success: true, document: result });
  } catch (error) {
    console.error("Failed to upload file:", error);
    return NextResponse.json(
      { error: "Failed to upload file" },
      { status: 500 }
    );
  }
}
