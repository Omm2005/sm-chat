import { auth } from "@/server/auth";
import { NextResponse } from "next/server";
import Supermemory from "supermemory";

const client = new Supermemory({
  apiKey: process.env.SUPERMEMORY_API_KEY!,
});

// POST - Add a new memory
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { content } = await req.json();

  if (!content || typeof content !== "string") {
    return NextResponse.json({ error: "Content is required" }, { status: 400 });
  }

  try {
    const response = await client.memories.add({
      content,
      containerTags: [session.user.id],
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
