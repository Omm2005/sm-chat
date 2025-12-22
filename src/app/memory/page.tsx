import MemoryPageClient from '@/components/memory/MemoryPageClient';
import { fetchAllMemories } from '@/lib/queries/memories';


export default async function MemoryPage() {
  const { memories, pagination } = await fetchAllMemories();

  return (
    <MemoryPageClient 
      initialMemories={memories} 
      initialPagination={pagination} 
    />
  );
}
