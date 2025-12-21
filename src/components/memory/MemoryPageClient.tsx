'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Brain, 
  Search, 
  Loader2, 
  FileText, 
  Link as LinkIcon, 
  Image as ImageIcon,
  Video,
  File,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Globe,
  X,
  Trash2,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { AddMemoryDialog } from '@/components/AddMemoryDialog';
import { Skeleton } from '@/components/ui/skeleton';
import type { Memory, Pagination } from '@/types/memory';

interface MemoryPageClientProps {
  initialMemories: Memory[];
  initialPagination: Pagination | null;
}

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'webpage':
    case 'url':
      return <Globe className="w-4 h-4" />;
    case 'image':
      return <ImageIcon className="w-4 h-4" />;
    case 'video':
      return <Video className="w-4 h-4" />;
    case 'pdf':
      return <File className="w-4 h-4" />;
    default:
      return <FileText className="w-4 h-4" />;
  }
};

const getTypeColor = (type: string) => {
  switch (type) {
    case 'webpage':
    case 'url':
      return 'bg-blue-500/10 text-blue-500';
    case 'image':
      return 'bg-purple-500/10 text-purple-500';
    case 'video':
      return 'bg-red-500/10 text-red-500';
    case 'pdf':
      return 'bg-orange-500/10 text-orange-500';
    default:
      return 'bg-foreground/10 text-foreground/70';
  }
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  });
};

const MemoryCardSkeleton = () => (
  <div className="p-5 bg-foreground/[0.02] border border-foreground/5 rounded-2xl">
    <div className="flex items-center justify-between mb-3">
      <Skeleton className="h-5 w-20" />
      <Skeleton className="h-3 w-12" />
    </div>
    <Skeleton className="h-4 w-3/4 mb-3" />
    <Skeleton className="h-4 w-full mb-2" />
    <Skeleton className="h-4 w-2/3" />
    <div className="flex gap-2 mt-4">
      <Skeleton className="h-5 w-12" />
      <Skeleton className="h-5 w-12" />
      <Skeleton className="h-5 w-12" />
    </div>
  </div>
);

const MemorySkeletonGrid = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {Array.from({ length: 6 }).map((_, idx) => (
      <MemoryCardSkeleton key={idx} />
    ))}
  </div>
);

export default function MemoryPageClient({
  initialMemories,
  initialPagination,
}: MemoryPageClientProps) {
  const [memories, setMemories] = useState<Memory[]>(initialMemories);
  const [pagination, setPagination] = useState<Pagination | null>(initialPagination);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(initialPagination?.currentPage ?? 1);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const hasHydrated = useRef(false);

  const fetchMemories = useCallback(async (page: number = 1, options?: { silent?: boolean }) => {
    if (!options?.silent) {
      setIsLoading(true);
    }
    try {
      const res = await fetch('/api/memories/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page, limit: 12 }),
      });
      
      if (res.ok) {
        const data = await res.json();
        setMemories(data.memories || []);
        setPagination(data.pagination ?? null);
      }
    } catch (error) {
      console.error('Failed to fetch memories:', error);
    } finally {
      if (!options?.silent) {
        setIsLoading(false);
      }
    }
  }, []);

  // Client refresh if server failed to return pagination
  useEffect(() => {
    if (!pagination) {
      fetchMemories(1);
    }
  }, [pagination, fetchMemories]);

  useEffect(() => {
    if (!hasHydrated.current) {
      hasHydrated.current = true;
      return;
    }
    fetchMemories(currentPage);
  }, [currentPage, fetchMemories]);

  // Auto-refresh when there are processing memories
  useEffect(() => {
    const hasProcessing = memories.some(m => m.status !== 'done');
    if (hasProcessing) {
      const interval = setInterval(() => {
        fetchMemories(currentPage, { silent: true });
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [memories, currentPage, fetchMemories]);

  const handleDelete = async (memoryId: string) => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/memories/${memoryId}`, {
        method: 'DELETE',
      });
      
      if (res.ok) {
        setMemories(prev => prev.filter(m => m.id !== memoryId));
        setSelectedMemory(null);
        setShowDeleteConfirm(false);
        if (pagination) {
          setPagination(prev => prev ? { ...prev, totalItems: Math.max(0, prev.totalItems - 1) } : null);
        }
      }
    } catch (error) {
      console.error('Failed to delete memory:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredMemories = memories.filter(memory => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      memory.title?.toLowerCase().includes(query) ||
      memory.summary?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-background">
      {/* Header */}
      <div className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">
            {pagination?.totalItems || 0} memories
          </span>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-48 pl-9 pr-3 py-1.5 text-sm bg-foreground/5 rounded-lg border-0 focus:outline-none focus:ring-1 focus:ring-foreground/10 placeholder:text-muted-foreground/50"
            />
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => fetchMemories(currentPage)}
            disabled={isLoading}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg transition-colors"
          >
            <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-8">
        {isLoading && memories.length === 0 ? (
          <MemorySkeletonGrid />
        ) : filteredMemories.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center">
            <div className="w-16 h-16 rounded-3xl bg-foreground/5 flex items-center justify-center mb-4">
              <Brain className="w-8 h-8 text-muted-foreground/30" />
            </div>
            <p className="text-sm text-muted-foreground mb-4">No memories yet</p>
            <Button
              onClick={() => setIsAddOpen(true)}
              variant="outline"
              size="sm"
              className="gap-2 rounded-xl"
            >
              <Plus className="w-4 h-4" />
              Add your first memory
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredMemories.map((memory, index) => (
                <motion.button
                  key={memory.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: index * 0.03 }}
                  onClick={() => setSelectedMemory(memory)}
                  className="group text-left p-5 bg-foreground/[0.02] hover:bg-foreground/[0.04] border border-foreground/5 hover:border-foreground/10 rounded-2xl transition-all"
                >
                  {/* Type badge */}
                  <div className="flex items-center justify-between mb-3">
                    <div className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium",
                      getTypeColor(memory.type)
                    )}>
                      {getTypeIcon(memory.type)}
                      <span className="capitalize">{memory.type}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDate(memory.createdAt)}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="font-medium text-sm mb-2 line-clamp-1 group-hover:text-foreground transition-colors">
                    {memory.title || memory.metadata?.filename || 'Untitled'}
                  </h3>

                  {/* Preview */}
                  {memory.summary && (
                    <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed mb-3">
                      {memory.summary}
                    </p>
                  )}

                  {/* Tags */}
                  {(() => {
                    const displayTags = (memory.containerTags || []).filter(tag => 
                      !tag.match(/^[a-z0-9]{20,}$/i) && // Filter out user IDs
                      tag !== 'default'
                    ).map(tag => {
                      // Format known tags nicely
                      if (tag === 'url') return 'URL';
                      if (tag === 'note') return 'Note';
                      if (tag === 'file') return 'File';
                      return tag;
                    });
                    return displayTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-auto">
                        {displayTags.slice(0, 3).map((tag, i) => (
                          <span 
                            key={i}
                            className={cn(
                              "text-[10px] px-2 py-0.5 rounded-md",
                              tag === 'URL' ? 'bg-blue-500/10 text-blue-500' :
                              tag === 'Note' ? 'bg-green-500/10 text-green-500' :
                              tag === 'File' ? 'bg-purple-500/10 text-purple-500' :
                              'bg-foreground/5 text-muted-foreground'
                            )}
                          >
                            {tag.length > 12 ? `${tag.slice(0, 12)}...` : tag}
                          </span>
                        ))}
                        {displayTags.length > 3 && (
                          <span className="text-[10px] px-2 py-0.5 bg-foreground/5 text-muted-foreground rounded-md">
                            +{displayTags.length - 3}
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  {/* Status indicator */}
                  {memory.status !== 'done' && (
                    <div className="mt-3 flex items-center gap-1.5 text-yellow-500">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span className="text-[10px] font-medium capitalize">{memory.status}</span>
                    </div>
                  )}
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="px-8 py-4 border-t border-foreground/5 flex items-center justify-center gap-4">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-xl disabled:opacity-30 transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-muted-foreground">
            Page {pagination.currentPage} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(p => Math.min(pagination.totalPages, p + 1))}
            disabled={currentPage === pagination.totalPages}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-xl disabled:opacity-30 transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedMemory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => {
                setSelectedMemory(null);
                setShowDeleteConfirm(false);
              }}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-background border border-foreground/10 rounded-3xl shadow-2xl w-full max-w-lg max-h-[80vh] overflow-hidden flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between p-6 border-b border-foreground/5">
                <div className="flex-1 pr-4">
                  <div className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium mb-3",
                    getTypeColor(selectedMemory.type)
                  )}>
                    {getTypeIcon(selectedMemory.type)}
                    <span className="capitalize">{selectedMemory.type}</span>
                  </div>
                  <h2 className="text-lg font-semibold">
                    {selectedMemory.title || selectedMemory.metadata?.filename || 'Untitled'}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Added {formatDate(selectedMemory.createdAt)}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedMemory(null);
                    setShowDeleteConfirm(false);
                  }}
                  className="p-2 text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {selectedMemory.summary && (
                  <div className="mb-6">
                    <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                      Summary
                    </h3>
                    <p className="text-sm text-foreground/80 leading-relaxed">
                      {selectedMemory.summary}
                    </p>
                  </div>
                )}

                {/* Tags */}
                {(() => {
                  const displayTags = (selectedMemory.containerTags || []).filter(tag => 
                    !tag.match(/^[a-z0-9]{20,}$/i) && // Filter out user IDs
                    tag !== 'default'
                  ).map(tag => {
                    if (tag === 'url') return 'URL';
                    if (tag === 'note') return 'Note';
                    if (tag === 'file') return 'File';
                    return tag;
                  });
                  return displayTags.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                        Tags
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {displayTags.map((tag, i) => (
                          <span 
                            key={i}
                            className={cn(
                              "text-xs px-3 py-1.5 rounded-lg",
                              tag === 'URL' ? 'bg-blue-500/10 text-blue-500' :
                              tag === 'Note' ? 'bg-green-500/10 text-green-500' :
                              tag === 'File' ? 'bg-purple-500/10 text-purple-500' :
                              'bg-foreground/5 text-foreground/70'
                            )}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Metadata */}
                {selectedMemory.metadata && Object.keys(selectedMemory.metadata).length > 0 && (
                  <div>
                    <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                      Details
                    </h3>
                    <div className="space-y-2">
                      {Object.entries(selectedMemory.metadata).map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                          <span className="text-foreground/80 truncate max-w-[200px]">
                            {typeof value === 'string' ? value : JSON.stringify(value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Status */}
                <div className="mt-6 pt-6 border-t border-foreground/5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <span className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-medium capitalize",
                      selectedMemory.status === 'done' 
                        ? 'bg-green-500/10 text-green-500' 
                        : 'bg-yellow-500/10 text-yellow-500'
                    )}>
                      {selectedMemory.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Modal Footer - Actions */}
              <div className="p-6 border-t border-foreground/5 bg-foreground/[0.02]">
                <AnimatePresence mode="wait">
                  {showDeleteConfirm ? (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="flex items-center justify-between"
                    >
                      <p className="text-sm text-destructive">Delete this memory permanently?</p>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowDeleteConfirm(false)}
                          className="rounded-xl"
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(selectedMemory.id)}
                          disabled={isDeleting}
                          className="rounded-xl gap-2"
                        >
                          {isDeleting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                          Delete
                        </Button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="flex items-center justify-end gap-2"
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="rounded-xl gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Memory Dialog */}
      <AddMemoryDialog 
        isOpen={isAddOpen} 
        onClose={() => {
          setIsAddOpen(false);
          // Refresh memories after adding
          setTimeout(() => fetchMemories(currentPage), 500);
        }} 
      />
    </div>
  );
}
