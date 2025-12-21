import { auth } from "@/server/auth";
import { NextResponse } from "next/server";
import { Supermemory } from "supermemory";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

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
      containerTags: [session.user.id, 'file'],
      metadata: {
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
