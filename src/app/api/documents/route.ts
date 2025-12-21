import { auth } from "@/server/auth";
import { NextResponse } from "next/server";
import Supermemory from "supermemory";
import FirecrawlApp from "@mendable/firecrawl-js";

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

  const { url, content, title, description } = await req.json();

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
      containerTags: [session.user.id],
      metadata: {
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
