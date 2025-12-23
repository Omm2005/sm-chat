import { auth } from "@/server/auth";
import { NextResponse } from "next/server";
import Supermemory from "supermemory";
import { db } from "@/server/db";
import { spaces } from "@/server/db/schema";
import { eq } from "drizzle-orm";

const client = new Supermemory({
  apiKey: process.env.SUPERMEMORY_API_KEY!,
});

// POST - List memories with pagination
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const {
      page = 1,
      limit = 50,
      sort = "createdAt",
      order = "desc",
      spaceId,
    } = body;

    const sanitizeTagValue = (value: string) =>
      value.trim().replace(/[^a-zA-Z0-9_-]/g, "_");

    const buildSpaceTag = (id?: string) => {
      if (!id || typeof id !== "string" || !id.trim()) return undefined;
      return `space_${sanitizeTagValue(id)}`;
    };

    const spaceTag = buildSpaceTag(spaceId);

    const listRequests: (string | undefined)[] = spaceTag
      ? [spaceTag, spaceSlug ? `space:${spaceSlug}` : undefined, undefined]
      : [undefined];

    let response = await client.memories.list({
      containerTags: [session.user.id, ...(listRequests[0] ? [listRequests[0]!] : [])],
      page,
      limit,
      sort,
      order,
    });

    if (spaceTag && (response.memories || []).length === 0) {
      for (let i = 1; i < listRequests.length; i++) {
        const tag = listRequests[i];
        if (tag === undefined) {
          response = await client.memories.list({
            containerTags: [session.user.id],
            page,
            limit,
            sort,
            order,
          });
        } else {
          response = await client.memories.list({
            containerTags: [session.user.id, tag],
            page,
            limit,
            sort,
            order,
          });
        }
        if ((response.memories || []).length > 0) break;
      }
    }

    const spaceMap = new Map<string, string | undefined>();
    const memories = (response.memories || []).map((memory) => {
      const tags = memory.containerTags || [];
      const filteredTags = tags.filter(
        (tag) =>
          tag !== session.user.id &&
          !tag.startsWith("space:") &&
          !tag.startsWith("space-") &&
          !tag.startsWith("space_") &&
          !tag.startsWith("spacecolor:") &&
          !tag.startsWith("spacecolor-") &&
          !tag.startsWith("spacecolor_")
      );

      tags.forEach((tag) => {
        if (tag.startsWith("space:")) {
          const id = tag.replace("space:", "");
          if (id) spaceMap.set(id, spaceMap.get(id));
        }
        if (tag.startsWith("space_")) {
          const id = tag.replace("space_", "");
          if (id) spaceMap.set(id, spaceMap.get(id));
        }
        if (tag.startsWith("space-")) {
          const id = tag.replace("space-", "");
          if (id) spaceMap.set(id, spaceMap.get(id));
        }
        if (tag.startsWith("space-color:")) {
          const [, payload] = tag.split("space-color:");
          const [id, color] = payload?.split(":") ?? [];
          if (id) spaceMap.set(id, color || spaceMap.get(id));
        }
        if (tag.startsWith("spacecolor_")) {
          const payload = tag.replace("spacecolor_", "");
          const lastUnderscore = payload.lastIndexOf("_");
          if (lastUnderscore > 0) {
            const id = payload.slice(0, lastUnderscore);
            const color = payload.slice(lastUnderscore + 1);
            if (id) spaceMap.set(id, color || spaceMap.get(id));
          }
        }
        if (tag.startsWith("spacecolor-")) {
          const payload = tag.replace("spacecolor-", "");
          const lastDash = payload.lastIndexOf("-");
          if (lastDash > 0) {
            const id = payload.slice(0, lastDash);
            const color = payload.slice(lastDash + 1);
            if (id) spaceMap.set(id, color || spaceMap.get(id));
          }
        }
      });

      return {
        ...memory,
        containerTags: filteredTags,
      };
    });

    const availableSpaces = Array.from(spaceMap.entries()).map(
      ([id, color]) => ({
        id,
        color,
      })
    );

    const dbSpaces = await db
      .select()
      .from(spaces)
      .where(eq(spaces.userId, session.user.id));

    const mergedSpaces = [
      ...availableSpaces,
      ...dbSpaces.map((s) => ({ id: s.id, color: s.color || undefined, name: s.name })),
    ];

    console.log("Memories listed:", memories.length);
    return NextResponse.json({
      success: true,
      memories,
      pagination: response.pagination,
      spaces: mergedSpaces,
    });
  } catch (error) {
    console.error("Failed to list memories:", error);
    return NextResponse.json(
      { error: "Failed to list memories" },
      { status: 500 }
    );
  }
}
