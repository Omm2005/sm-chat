'use client';

import React, { useState } from 'react';
import { Button } from './ui/button';
import { Plus } from 'lucide-react';
import { AddMemoryDialog } from './AddMemoryDialog';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { type Memory } from '@/types/memory';

export function AddMemoryButton({ onAdded }: { onAdded?: (memory?: Memory) => void }) {
  const [isMemoryDialogOpen, setIsMemoryDialogOpen] = useState(false);
  const isMobile = useIsMobile();

  React.useEffect(() => {
    const handler = () => setIsMemoryDialogOpen(true);
    window.addEventListener('open-add-memory', handler);
    return () => window.removeEventListener('open-add-memory', handler);
  }, []);

  return (
    <>
      <Button 
        variant="default"  
        className='p-2 cursor-pointer absolute bottom-1 right-2 flex items-center z-20 rounded-2xl'
        onClick={() => setIsMemoryDialogOpen(true)}
      >
        <Plus 
          className={cn(
            'size-4 transition-transform duration-300',
            isMemoryDialogOpen && 'rotate-45'
          )}
        />
        {!isMobile && <span className='mr-1'> Add Memory</span>}
      </Button>

      <AddMemoryDialog 
        isOpen={isMemoryDialogOpen} 
        onClose={() => setIsMemoryDialogOpen(false)} 
        onAdded={onAdded}
      />
    </>
  );
}
