import MemoryPageClient from '@/components/memory/MemoryPageClient';
import type { Memory, Pagination } from '@/types/memory';

async function getInitialMemories(): Promise<{ memories: Memory[]; pagination: Pagination | null }> {
  try {
    const res = await fetch('/api/memories/list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page: 1, limit: 12 }),
      cache: 'no-store',
    });

    if (!res.ok) {
      return { memories: [], pagination: null };
    }

    const data = await res.json();
    return {
      memories: data.memories || [],
      pagination: data.pagination ?? null,
    };
  } catch (error) {
    console.error('Failed to load memories on server:', error);
    return { memories: [], pagination: null };
  }
}

export default async function MemoryPage() {
  const { memories, pagination } = await getInitialMemories();

  return (
    <MemoryPageClient 
      initialMemories={memories} 
      initialPagination={pagination} 
    />
  );
}
