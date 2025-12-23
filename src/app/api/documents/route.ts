import { auth } from "@/server/auth";
import { NextResponse } from "next/server";
import Supermemory from "supermemory";
import FirecrawlApp from "@mendable/firecrawl-js";
import { db } from "@/server/db";
import { spaces } from "@/server/db/schema";

const client = new Supermemory({
  apiKey: process.env.SUPERMEMORY_API_KEY!,
});

const firecrawl = new FirecrawlApp({
  apiKey: process.env.FIRECRAWL_API_KEY!,
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { url, content, title, description, spaceId, spaceColor } = await req.json();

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
        name: (rawSpace || spaceSlug) as string,
        color: storedSpaceColor || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: spaces.id,
        set: {
          name: (rawSpace || spaceSlug) as string,
          color: storedSpaceColor || null,
          updatedAt: new Date(),
        },
      });
  }

  if (!url && !content) {
    return NextResponse.json({ error: "URL or content is required" }, { status: 400 });
  }

  try {
    let memoryContent = content;
    let memoryTitle = title;
    
    // If URL provided, use Firecrawl to scrape it first
    if (url) {
      console.log("Scraping URL:", url);
      const scrapeResponse = await firecrawl.scrape(url, {
        formats: ['markdown'],
      });
      
      // Node SDK returns data directly with success property
      if (!scrapeResponse.markdown) {
        return NextResponse.json(
          { error: "Could not scrape this URL. The page may be unavailable or blocked." },
          { status: 400 }
        );
      }
      
      memoryContent = scrapeResponse.markdown || '';
      memoryTitle = scrapeResponse.metadata?.title || title || url;
      
      if (!memoryContent) {
        return NextResponse.json(
          { error: "No content could be extracted from this URL." },
          { status: 400 }
        );
      }
    }

    // Add scraped content to Supermemory
    const response = await client.memories.add({
      content: memoryContent,
      containerTags: [
        session.user.id,
        ...(spaceTag ? [spaceTag] : []),
        ...(colorTag ? [colorTag] : []),
      ],
      metadata: {
        ...(spaceSlug ? { spaceId: spaceSlug } : {}),
        ...(storedSpaceColor ? { spaceColor: storedSpaceColor } : {}),
        ...(memoryTitle && { title: memoryTitle }),
        ...(description && { description }),
        ...(url && { sourceUrl: url }),
      },
    });

    return NextResponse.json({ success: true, document: response });
  } catch (error: any) {
    console.error("Failed to add document:", error);
    
    const errorMessage = error?.message || "Failed to add document";
    
    if (errorMessage.includes("402") || errorMessage.includes("payment")) {
      return NextResponse.json(
        { error: "Firecrawl API limit reached. Please try again later." },
        { status: 402 }
      );
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: error?.status || 500 }
    );
  }
}
