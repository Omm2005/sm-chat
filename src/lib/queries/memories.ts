import type { Memory, Pagination } from "@/types/memory";
import type { Space } from "@/types/space";

type FetchMemoriesParams = {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  signal?: AbortSignal;
  spaceId?: string;
};

type FetchMemoriesResult = {
  memories: Memory[];
  pagination: Pagination | null;
  spaces?: Space[];
  error?: string;
};

const jsonHeaders = { "Content-Type": "application/json" };

export async function fetchMemories({
  page = 1,
  limit = 24,
  sort = "createdAt",
  order = "desc",
  signal,
  spaceId,
}: FetchMemoriesParams = {}): Promise<FetchMemoriesResult> {
  try {
    const res = await fetch("/api/memories/list", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        page,
        limit,
        sort,
        order,
        ...(spaceId ? { spaceId } : {}),
      }),
      signal,
    });

    if (!res.ok) {
      return { memories: [], pagination: null, error: "Failed to fetch memories" };
    }

    const data = await res.json();
    return {
      memories: data.memories || [],
      pagination: data.pagination ?? null,
      spaces: data.spaces || [],
    };
  } catch (error) {
    return { memories: [], pagination: null, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

export async function fetchAllMemories(signal?: AbortSignal): Promise<FetchMemoriesResult> {
  // Fetch a large page to approximate "all" without pagination loops.
  return fetchMemories({ page: 1, limit: 500, signal });
}
