'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Brain, 
  Search, 
  Loader2, 
  FileText,  
  Image as ImageIcon,
  Video,
  File,
  RefreshCw,
  Check,
  AlertTriangle,
  Globe,
  X,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Memory, Pagination } from '@/types/memory';
import type { Space } from '@/types/space';
import { fetchMemories as fetchMemoriesQuery } from '@/lib/queries/memories';
import { AddMemoryButton } from '../AddMemoryButton';
import { SpaceSelector } from '../space/SpaceSelector';
import { AddSpaceDialog } from '../space/AddSpaceDialog';

interface MemoryPageClientProps {
  initialMemories: Memory[];
  initialPagination: Pagination | null;
  initialSpaces?: Space[];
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
  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] justify-start auto-rows-fr gap-4">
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

export default function MemoryPageClient({
  initialMemories,
  initialPagination,
  initialSpaces = [],
}: MemoryPageClientProps) {
  const [memories, setMemories] = useState<Memory[]>(initialMemories);
  const [pagination, setPagination] = useState<Pagination | null>(initialPagination);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(initialPagination?.currentPage ?? 1);
  const [hasMore, setHasMore] = useState(() =>
    initialPagination ? initialPagination.currentPage < initialPagination.totalPages : false
  );
  const [spaces, setSpaces] = useState<Space[]>(initialSpaces);
  const [activeSpace, setActiveSpace] = useState<string>('all');
  const [isSpaceDialogOpen, setIsSpaceDialogOpen] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [queue, setQueue] = useState<
    { id: string; title?: string; status: 'pending' | 'success' | 'error'; message?: string }[]
  >([]);
  const handleQueueEvent = useCallback(
    (event: { id: string; type: 'start' | 'success' | 'error'; title?: string; message?: string }) => {
      setQueue((prev) => {
        if (event.type === 'start') {
          const next = prev.filter((item) => item.id !== event.id);
          next.push({ id: event.id, title: event.title, status: 'pending', message: event.message });
          return next.slice(-4); // keep recent few
        }
        return prev.map((item) =>
          item.id === event.id
            ? { ...item, status: event.type === 'success' ? 'success' : 'error', message: event.message, title: event.title || item.title }
            : item
        );
      });

      if (event.type === 'success' || event.type === 'error') {
        setTimeout(() => {
          setQueue((prev) => prev.filter((item) => item.id !== event.id));
        }, 3000);
      }
    },
    []
  );

  const fetchMemories = useCallback(
    async (
      page: number = 1,
      options?: { silent?: boolean; space?: string; append?: boolean; merge?: boolean }
    ) => {
      const append = options?.append ?? false;
      const merge = options?.merge ?? false;

      if (!options?.silent && !append) {
        setIsLoading(true);
      }
      if (append) {
        setIsLoadingMore(true);
      }
      try {
        const spaceFilter = options?.space ?? activeSpace;
        const spaceId = spaceFilter === 'all' ? undefined : spaceFilter;
        const result = await fetchMemoriesQuery({ page, limit: 12, spaceId });
        setPagination(result.pagination ?? null);
        setHasMore(
          result.pagination ? result.pagination.currentPage < result.pagination.totalPages : false
        );
        setCurrentPage(result.pagination?.currentPage ?? page);
        setMemories((prev) => {
          if (append) {
            const existingIds = new Set(prev.map((m) => m.id));
            const newItems = (result.memories || []).filter((m) => !existingIds.has(m.id));
            return [...prev, ...newItems];
          }

          if (merge) {
            const map = new Map(prev.map((m) => [m.id, m]));
            (result.memories || []).forEach((m) => map.set(m.id, m));
            return Array.from(map.values());
          }

          return result.memories || [];
        });
        if (result.spaces) {
          setSpaces((prev) => {
            const map = new Map<string, Space>();
            [...prev, ...result.spaces!].forEach((space) => {
              if (!space.id) return;
              map.set(space.id, space.color ? space : { id: space.id, color: map.get(space.id)?.color });
            });
            return Array.from(map.values());
          });
        }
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
    [activeSpace]
  );

  // Client refresh if server failed to return pagination
  useEffect(() => {
    if (!pagination) {
      fetchMemories(1);
    }
  }, [pagination, fetchMemories]);

  useEffect(() => {
    setMemories([]);
    setCurrentPage(1);
    setHasMore(false);
    fetchMemories(1, { space: activeSpace });
  }, [activeSpace, fetchMemories]);

  // Auto-refresh when there are processing memories
  useEffect(() => {
    const hasProcessing = memories.some(m => m.status !== 'done');
    if (hasProcessing) {
      const interval = setInterval(() => {
        fetchMemories(1, { silent: true, merge: true });
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [memories, fetchMemories]);

  const loadNextPage = useCallback(() => {
    if (isLoading || isLoadingMore || !hasMore) return;
    const nextPage = (pagination?.currentPage ?? currentPage ?? 1) + 1;
    fetchMemories(nextPage, { append: true });
  }, [currentPage, fetchMemories, hasMore, isLoading, isLoadingMore, pagination]);

  useEffect(() => {
    if (!loadMoreRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            loadNextPage();
          }
        });
      },
      {
        root: scrollContainerRef.current,
        rootMargin: '200px',
      }
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [loadNextPage]);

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
    <div className="flex-1 flex flex-col h-full bg-background relative items-start">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between w-full max-w-full">
        <div className="flex items-center gap-4 flex-wrap">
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
            onClick={() => {
              setMemories([]);
              fetchMemories(1);
            }}
            disabled={isLoading}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg transition-colors"
          >
            <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div
        className="flex-1 overflow-y-auto p-4 sm:p-6 relative w-full max-w-full"
        ref={scrollContainerRef}
      >
        {isLoading && memories.length === 0 ? (
          <MemorySkeletonGrid />
        ) : filteredMemories.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center">
            <div className="w-16 h-16 rounded-3xl bg-foreground/5 flex items-center justify-center mb-4">
              <Brain className="w-8 h-8 text-muted-foreground/30" />
            </div>
            <p className="text-sm text-muted-foreground mb-4">No memories yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] auto-rows-fr gap-3 justify-start">
            <AnimatePresence mode="popLayout">
              {filteredMemories.map((memory, index) => (
                  <motion.button
                    layout
                    key={memory.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ 
                      delay: index * 0.03,
                      layout: { duration: 0.25, ease: "easeInOut" }
                    }}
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
                        tag !== 'default' &&
                        !tag.startsWith('space:') &&
                        !tag.startsWith('space-') &&
                        !tag.startsWith('space_') &&
                        !tag.startsWith('space-color:') &&
                        !tag.startsWith('spacecolor-') &&
                        !tag.startsWith('spacecolor_')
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
        <div ref={loadMoreRef} className="h-12" />
        {isLoadingMore && (
          <div className="flex items-center justify-center py-4 text-muted-foreground gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-xs">Loading more...</span>
          </div>
        )}
      </div>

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
                      tag !== 'default' &&
                      !tag.startsWith('space:') &&
                      !tag.startsWith('space-') &&
                      !tag.startsWith('space_') &&
                      !tag.startsWith('space-color:') &&
                      !tag.startsWith('spacecolor-') &&
                      !tag.startsWith('spacecolor_')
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
                <SpaceSelector
            label="Space"
            value={activeSpace}
            spaces={[{ id: 'all' }, ...spaces]}
            onChange={setActiveSpace}
            onAddSpace={() => setIsSpaceDialogOpen(true)}
            className='absolute bottom-0 left-0 right-0'
          />
      <AddMemoryButton 
        onAdded={() => {
          setMemories([]);
          fetchMemories(1);
        }} 
        spaceId={activeSpace === 'all' ? undefined : activeSpace}
        spaces={spaces}
        onQueueEvent={handleQueueEvent}
        onSpaceCreated={(space) => {
          setSpaces((prev) => {
            const exists = prev.find((s) => s.id === space.id);
            if (exists) return prev.map((s) => s.id === space.id ? space : s);
            return [...prev, space];
          });
          setActiveSpace(space.id);
        }}
      />
      <AddSpaceDialog
        isOpen={isSpaceDialogOpen}
        onClose={() => setIsSpaceDialogOpen(false)}
        onSave={(space) => {
          const trimmed = space.id.trim();
          if (!trimmed) return;
          setSpaces((prev) => {
            const exists = prev.find((s) => s.id === trimmed);
            if (exists) return prev.map((s) => s.id === trimmed ? space : s);
            return [...prev, space];
          });
          setActiveSpace(trimmed);
          setIsSpaceDialogOpen(false);
        }}
      />
      {queue.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-72">
          {queue.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded-xl border border-foreground/10 bg-background/95 shadow-lg flex items-start gap-3"
            >
              <div className="h-8 w-8 rounded-full bg-foreground/5 flex items-center justify-center">
                {item.status === 'pending' && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
                {item.status === 'success' && <Check className="w-4 h-4 text-green-500" />}
                {item.status === 'error' && <AlertTriangle className="w-4 h-4 text-red-500" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{item.title || 'Saving memory'}</div>
                {item.message && <div className="text-xs text-muted-foreground truncate">{item.message}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
