import MemoryPageClient from '@/components/memory/MemoryPageClient';
import { fetchAllMemories } from '@/lib/queries/memories';


export default async function MemoryPage() {
  const { memories, pagination, spaces } = await fetchAllMemories();

  return (
    <MemoryPageClient 
      initialMemories={memories} 
      initialPagination={pagination} 
      initialSpaces={spaces?.map((s) => ({ id: s.id || s, color: s.color })) ?? []}
    />
  );
}
