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
} from 'lucide-react';
import { OrbitingCircles } from '@/components/ui/orbiting-circles';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Memory, Pagination } from '@/types/memory';
import { fetchMemories as fetchMemoriesQuery } from '@/lib/queries/memories';
import { AddMemoryButton } from '../AddMemoryButton';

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
    case 'text':
      return 'bg-amber-500/10 text-amber-900 dark:text-amber-400';
    case 'url':
      return 'bg-blue-500/10 text-blue-500 dark:text-blue-400';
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

const getMemoryTitle = (memory: Memory) => {
  const metadataFilename =
    typeof memory.metadata === 'object' &&
    memory.metadata !== null &&
    'filename' in memory.metadata &&
    typeof (memory.metadata as Record<string, unknown>).filename === 'string'
      ? (memory.metadata as { filename: string }).filename
      : undefined;

  return memory.title ?? metadataFilename ?? 'Untitled';
};

const MemoryCardSkeleton = () => (
  <div className="p-5 bg-foreground/2 border border-foreground/5 rounded-2xl">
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
  <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,260px))] justify-center auto-rows-fr gap-4">
    {Array.from({ length: 6 }).map((_, idx) => (
      <MemoryCardSkeleton key={idx} />
    ))}
  </div>
);

const formatTag = (tag: string) => {
  const normalized = tag.toLowerCase();

  if (normalized === 'url') return { label: 'URL', className: 'bg-blue-500/10 text-blue-600 dark:text-blue-300' };
  if (normalized === 'note') return { label: 'Note', className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300' };
  if (normalized === 'file') return { label: 'File', className: 'bg-purple-500/10 text-purple-600 dark:text-purple-300' };
  if (normalized === 'image') return { label: 'Image', className: 'bg-pink-500/10 text-pink-600 dark:text-pink-300' };
  if (normalized === 'video') return { label: 'Video', className: 'bg-orange-500/10 text-orange-600 dark:text-orange-300' };
  if (normalized === 'pdf') return { label: 'PDF', className: 'bg-red-500/10 text-red-600 dark:text-red-300' };
  if (normalized === 'text') return { label: 'Text', className: 'bg-amber-500/10 text-amber-600 dark:text-amber-300' };

  return { label: tag, className: 'bg-foreground/5 text-muted-foreground' };
};

const inferMemoryType = (memory?: Memory) => {
  if (memory?.type) return memory.type;
  const metadata = memory?.metadata;

  if (metadata && typeof metadata === 'object') {
    if ('sourceUrl' in metadata) return 'url';
    if ('fileType' in metadata) return 'file';
  }

  return 'text';
};

const normalizeQueuedMemory = (memory?: Memory): Memory => {
  const now = new Date().toISOString();
  const metadata = memory?.metadata;
  const containerTags = (memory?.containerTags || []).filter((tag) => tag !== 'default');
  const fallbackId =
    memory?.id ||
    (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `pending-${Date.now()}`);

  return {
    id: fallbackId,
    title:
      memory?.title ??
      (metadata &&
        typeof metadata === 'object' &&
        'title' in metadata &&
        typeof (metadata as Record<string, unknown>).title === 'string'
        ? (metadata as { title: string }).title
        : null),
    summary: memory?.summary ?? null,
    status: memory?.status ?? 'queued',
    type: inferMemoryType(memory),
    createdAt: memory?.createdAt ?? now,
    updatedAt: memory?.updatedAt ?? now,
    metadata,
    containerTags,
  };
};

export default function MemoryPageClient({
  initialMemories,
  initialPagination,
}: MemoryPageClientProps) {
  const [memories, setMemories] = useState<Memory[]>(initialMemories);
  const [pagination, setPagination] = useState<Pagination | null>(initialPagination);
  const [pendingMemories, setPendingMemories] = useState<Memory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(initialPagination?.currentPage ?? 1);
  const [hasMore, setHasMore] = useState(() =>
    initialPagination ? initialPagination.currentPage < initialPagination.totalPages : false
  );
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const fetchMemories = useCallback(
    async (page: number = 1, options?: { silent?: boolean; append?: boolean }) => {
      const append = options?.append ?? false;
      if (!options?.silent && !append) {
        setIsLoading(true);
      }
      if (append) {
        setIsLoadingMore(true);
      }
      try {
        const result = await fetchMemoriesQuery({ page, limit: 12 });
        setPagination(result.pagination ?? null);
        setCurrentPage(result.pagination?.currentPage ?? page);
        setHasMore(
          result.pagination ? result.pagination.currentPage < result.pagination.totalPages : false
        );
        setMemories((prev) => {
          if (append) {
            const existing = new Set(prev.map((m) => m.id));
            const next = (result.memories || []).filter((m) => !existing.has(m.id));
            return [...prev, ...next];
          }
          return result.memories || [];
        });
        if (result.error) {
          console.error('Failed to fetch memories:', result.error);
        }
      } catch (error) {
        console.error('Failed to fetch memories:', error);
      } finally {
        if (!options?.silent && !append) {
          setIsLoading(false);
        }
        if (append) {
          setIsLoadingMore(false);
        }
      }
    },
    []
  );

  // Drop optimistic items once they show up in the real list
  useEffect(() => {
    setPendingMemories((prev) => {
      const next = prev.filter((pending) => !memories.some((memory) => memory.id === pending.id));
      return next.length === prev.length ? prev : next;
    });
  }, [memories]);

  // Client refresh if server failed to return pagination
  useEffect(() => {
    if (!pagination) {
      fetchMemories(1);
    }
  }, [pagination, fetchMemories]);

  // load next page on sentinel intersection
  useEffect(() => {
    if (!loadMoreRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && hasMore && !isLoadingMore) {
            fetchMemories((currentPage || 1) + 1, { append: true });
          }
        });
      },
      { root: null, rootMargin: '200px' }
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [fetchMemories, hasMore, isLoadingMore, currentPage]);

  // Auto-refresh when there are processing memories
  useEffect(() => {
    const allMemories = [...pendingMemories, ...memories];
    const hasProcessing = allMemories.some(m => m.status !== 'done');
    if (hasProcessing) {
      const interval = setInterval(() => {
        fetchMemories(1, { silent: true });
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [memories, pendingMemories, fetchMemories]);

  const handleDelete = async (memoryId: string) => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/memories/${memoryId}`, {
        method: 'DELETE',
      });
      
      if (res.ok) {
        setMemories(prev => prev.filter(m => m.id !== memoryId));
        setPendingMemories(prev => prev.filter(m => m.id !== memoryId));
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

  const handleMemoryAdded = useCallback(
    (memory?: Memory) => {
      if (memory) {
        const normalized = normalizeQueuedMemory(memory);
        let added = false;
        setPendingMemories((prev) => {
          if (prev.some((m) => m.id === normalized.id)) {
            return prev;
          }
          added = true;
          return [normalized, ...prev];
        });
        if (added) {
          setPagination((prev) =>
            prev ? { ...prev, totalItems: (prev.totalItems ?? 0) + 1 } : prev
          );
        }
      }
      fetchMemories(1, { silent: true });
    },
    [fetchMemories]
  );

  const combinedMemories = [
    ...pendingMemories,
    ...memories.filter(
      (memory) => !pendingMemories.some((pending) => pending.id === memory.id)
    ),
  ];

  const filteredMemories = combinedMemories.filter(memory => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      memory.title?.toLowerCase().includes(query) ||
      memory.summary?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-background relative">
      {/* Header */}
      <div className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">
            {(pagination?.totalItems ?? memories.length) + pendingMemories.length} memories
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
      <div className="flex-1 overflow-y-auto p-4 relative">
        {isLoading && combinedMemories.length === 0 ? (
          <MemorySkeletonGrid />
        ) : filteredMemories.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center rounded-2xl border border-dashed border-foreground/10 bg-linear-to-b from-[#277DF1]/10 to-transparent p-6">
            <div className="relative">
              <div className="absolute inset-0 blur-3xl bg-primary/10" aria-hidden />
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 relative">
                <Brain className="w-8 h-8 text-primary" />
              </div>
            </div>
            <p className="text-base font-medium text-foreground mb-2">Your super memory is empty</p>
            <p className="text-sm text-muted-foreground max-w-md">
              Drop in a note, link, or file and we’ll keep it remembered for you.
            </p>
            <div className="mt-4 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // trigger the floating add button
                  const event = new Event('open-add-memory');
                  window.dispatchEvent(event);
                }}
                className="rounded-xl"
              >
                Add a memory
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,260px))] auto-rows-fr gap-3">
            <AnimatePresence mode="popLayout">
              {filteredMemories.map((memory, index) => (
                  <motion.button
                    key={memory.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.03 }}
                    onClick={() => setSelectedMemory(memory)}
                    className={cn(
                      "group grid gap-3 text-left p-4 h-full min-h-50 bg-foreground/5 border border-foreground/10 rounded-xl transition-colors shadow-sm",
                      memory.status !== 'done'
                        ? "border-amber-300/60 bg-amber-50/60 dark:bg-amber-500/5 hover:border-amber-300/80 hover:bg-amber-50/80"
                        : "hover:bg-foreground/10 hover:border-foreground/20"
                    )}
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
                    {getMemoryTitle(memory)}
                  </h3>

                  {/* Preview */}
                  {memory.summary && (
                    <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed mb-3">
                      {memory.summary}
                    </p>
                  )}

                  {/* Tags */}
                  {(() => {
                    const displayTags = (memory.containerTags || [])
                      .filter(tag =>
                        !tag.match(/^[a-z0-9]{20,}$/i) && // Filter out user IDs
                        tag !== 'default'
                      )
                      .map(tag => formatTag(tag));

                    return displayTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-auto">
                        {displayTags.slice(0, 3).map((tag, i) => (
                          <span
                            key={i}
                            className={cn("text-[10px] px-2 py-0.5 rounded-md", tag.className)}
                          >
                            {tag.label.length > 12 ? `${tag.label.slice(0, 12)}...` : tag.label}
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
                    <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-300/60 bg-amber-50/60 px-3 py-2 text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/5 dark:text-amber-200">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <div className="text-[11px] font-semibold tracking-wide uppercase">Queued</div>
                      <span className="text-[10px] text-muted-foreground">
                        Processing…
                      </span>
                    </div>
                  )}
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div ref={loadMoreRef} className="h-12" />
      {isLoadingMore && (
        <div className="px-8 py-4 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-xs">Loading more</span>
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
                    {getMemoryTitle(selectedMemory)}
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
                  const displayTags = (selectedMemory.containerTags || [])
                    .filter(tag =>
                      !tag.match(/^[a-z0-9]{20,}$/i) && // Filter out user IDs
                      tag !== 'default'
                    )
                    .map(tag => formatTag(tag));

                  return displayTags.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                        Tags
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {displayTags.map((tag, i) => (
                          <span
                            key={i}
                            className={cn("text-xs px-3 py-1.5 rounded-lg", tag.className)}
                          >
                            {tag.label}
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
      <AddMemoryButton onAdded={handleMemoryAdded} />
    </div>
  );
}
