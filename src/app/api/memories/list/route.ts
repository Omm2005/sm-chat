import { auth } from "@/server/auth";
import { NextResponse } from "next/server";
import Supermemory from "supermemory";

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
    const { page = 1, limit = 50, sort = "createdAt", order = "desc" } = body;

    const response = await client.memories.list({
      containerTags: [session.user.id],
      page,
      limit,
      sort,
      order,
    });

    const memories = (response.memories || []).map((memory) => ({
      ...memory,
      containerTags: (memory.containerTags || []).filter(
        (tag) => tag !== session.user.id
      ),
    }));

    console.log("Memories listed:", memories.length);
    return NextResponse.json({
      success: true,
      memories,
      pagination: response.pagination,
    });
  } catch (error) {
    console.error("Failed to list memories:", error);
    return NextResponse.json(
      { error: "Failed to list memories" },
      { status: 500 }
    );
  }
}
