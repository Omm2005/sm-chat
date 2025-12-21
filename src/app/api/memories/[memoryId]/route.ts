import { auth } from "@/server/auth";
import { NextResponse } from "next/server";
import Supermemory from "supermemory";

const client = new Supermemory({
  apiKey: process.env.SUPERMEMORY_API_KEY!,
});

// GET - Get a single memory
export async function GET(
  req: Request,
  { params }: { params: Promise<{ memoryId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { memoryId } = await params;

  try {
    const memory = await client.memories.get(memoryId);
    return NextResponse.json({ success: true, memory });
  } catch (error) {
    console.error("Failed to get memory:", error);
    return NextResponse.json(
      { error: "Failed to get memory" },
      { status: 500 }
    );
  }
}

// PUT - Update a memory
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ memoryId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { memoryId } = await params;
  const body = await req.json();
  const { content, metadata } = body;

  try {
    const updated = await client.memories.update(memoryId, {
      ...(content && { content }),
      ...(metadata && { metadata }),
    });

    return NextResponse.json({ success: true, memory: updated });
  } catch (error) {
    console.error("Failed to update memory:", error);
    return NextResponse.json(
      { error: "Failed to update memory" },
      { status: 500 }
    );
  }
}

// DELETE - Delete a memory
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ memoryId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { memoryId } = await params;

  try {
    await client.memories.delete(memoryId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete memory:", error);
    return NextResponse.json(
      { error: "Failed to delete memory" },
      { status: 500 }
    );
  }
}
