import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { spaces } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

const sanitizeId = (value: string) => value.trim().replace(/[^a-zA-Z0-9_-]/g, "_");

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const list = await db
    .select()
    .from(spaces)
    .where(eq(spaces.userId, session.user.id))
    .orderBy(spaces.createdAt);

  return NextResponse.json({ spaces: list });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const rawId = typeof body.id === "string" ? body.id : "";
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim() : rawId;
  const color = typeof body.color === "string" && body.color.trim() ? body.color.trim() : null;

  const id = sanitizeId(rawId || name);
  if (!id) {
    return NextResponse.json({ error: "Space id is required" }, { status: 400 });
  }

  const payload = {
    id,
    name: name || id,
    color: color || null,
    userId: session.user.id,
    updatedAt: new Date(),
  };

  await db
    .insert(spaces)
    .values({ ...payload, createdAt: new Date() })
    .onConflictDoUpdate({
      target: spaces.id,
      set: {
        name: payload.name,
        color: payload.color,
        updatedAt: payload.updatedAt,
      },
    });

  const created = await db.select().from(spaces).where(eq(spaces.id, id)).limit(1);

  return NextResponse.json({ space: created[0] });
}
