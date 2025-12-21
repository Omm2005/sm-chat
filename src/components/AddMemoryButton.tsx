'use client';

import React, { useState } from 'react';
import { Button } from './ui/button';
import { Plus } from 'lucide-react';
import { AddMemoryDialog } from './AddMemoryDialog';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

export function AddMemoryButton() {
  const [isMemoryDialogOpen, setIsMemoryDialogOpen] = useState(false);
  const isMobile = useIsMobile();

  return (
    <>
      <Button 
        variant="default" 
        size="sm" 
        className='px-2 py-1 cursor-pointer'
        onClick={() => setIsMemoryDialogOpen(true)}
      >
        <Plus 
          className={cn(
            'size-4 transition-transform duration-300',
            !isMobile && 'mr-2',
            isMemoryDialogOpen && 'rotate-45'
          )}
        />
        {!isMobile && "Memory"}
      </Button>

      <AddMemoryDialog 
        isOpen={isMemoryDialogOpen} 
        onClose={() => setIsMemoryDialogOpen(false)} 
      />
    </>
  );
}
