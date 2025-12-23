'use client';

import { useChat } from '@ai-sdk/react';
import { motion } from 'framer-motion';
import { useState, useRef, useEffect, useMemo } from 'react';
import { Send, Loader2, Bot, Plus, Trash2, Pencil, Check, History, Search, Link, FileUp, X, Brain, Paperclip, ChevronDown, AlertTriangle, CloudSun, Droplets, Wind, MapPin, Star, ExternalLink, Globe, Thermometer, File, CalendarDays, Clock, Video } from 'lucide-react';
import Markdown from 'react-markdown';
import { cn } from '@/lib/utils';
import { useChatContext } from '@/hooks/use-chat-context';
import { DefaultChatTransport, type UIMessage, isToolUIPart, getToolName, type ToolUIPart } from 'ai';
import type { WeatherToolInput, WeatherToolOutput } from '@/lib/tools/weather';
import type { PlacesToolInput, PlacesToolOutput } from '@/lib/tools/places';
import type { EventsToolInput, EventsToolOutput } from '@/lib/tools/events';

interface Attachment {
  type: 'url' | 'file' | 'text' | 'memory';
  name: string;
  content?: string;
  url?: string;
  memoryId?: string;
}

interface Memory {
  id: string;
  title: string | null;
  summary: string | null;
  containerTags?: string[];
}

type ChatTools = {
  weather: {
    input: WeatherToolInput;
    output: WeatherToolOutput;
  };
  places: {
    input: PlacesToolInput;
    output: PlacesToolOutput;
  };
  events: {
    input: EventsToolInput;
    output: EventsToolOutput;
  };
};

type ChatMessage = UIMessage<unknown, Record<string, unknown>, ChatTools>;

// Attachment dropdown component for messages
function AttachmentDropdown({ attachments }: { attachments: Attachment[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  return (
    <div className="relative mb-1" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
      >
        <Paperclip className="w-3 h-3" />
        <span>attached ({attachments.length})</span>
        <ChevronDown className={cn("w-3 h-3 transition-transform", isOpen && "rotate-180")} />
      </button>
      
      {isOpen && (
        <div className="absolute right-0 top-full mt-1 w-48 bg-background border border-foreground/10 rounded-lg shadow-lg p-1 z-10 animate-in fade-in zoom-in-95 duration-100">
          {attachments.map((att, i) => (
            <div 
              key={i}
              className="flex items-center gap-2 px-2 py-1.5 text-xs rounded hover:bg-foreground/5"
            >
              {att.type === 'url' ? (
                <Link className="w-3 h-3 text-blue-500 shrink-0" />
              ) : att.type === 'memory' ? (
                <Brain className="w-3 h-3 text-purple-500 shrink-0" />
              ) : (
                <FileUp className="w-3 h-3 text-green-500 shrink-0" />
              )}
              <span className="truncate">{att.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function WeatherToolCard({ part }: { part: ToolUIPart<ChatTools> }) {
  const input = (part.input ?? undefined) as WeatherToolInput | undefined;
  const output = (part.output ?? undefined) as WeatherToolOutput | undefined;

  const isReady = part.state === "output-available" && Boolean(output);
  const hasError = part.state === "output-error";

  const statusLabel = hasError ? "Error" : isReady ? "Updated" : "Loading";
  const statusClass = cn(
    "px-2 py-0.5 rounded-full text-[11px] font-medium capitalize",
    hasError
      ? "bg-destructive/10 text-destructive"
      : isReady
        ? "bg-emerald-500/20 text-emerald-300"
        : "bg-foreground/10 text-foreground/70"
  );

  const skeletonBar = (className?: string) => (
    <span className={cn("block rounded-full bg-foreground/10 animate-pulse", className ?? "h-3 w-16")} />
  );

  const location = output?.location || input?.city || "Weather";
  const units = (output?.units || input?.units || "metric").toLowerCase();
  const windUnit = units === "imperial" ? "mph" : "m/s";

  const temperatureValue =
    isReady && output && !Number.isNaN(output.temperature)
      ? `${output.temperature.toFixed(0)}°`
      : null;
  const feelsLikeValue =
    isReady && output && !Number.isNaN(output.feelsLike)
      ? `${output.feelsLike.toFixed(0)}°`
      : null;

  const description = isReady
    ? output?.description || "Clear skies"
    : hasError
      ? "Unable to load weather"
      : "Fetching weather conditions";

  const metrics = [
    {
      label: "Feels like",
      value: feelsLikeValue,
      icon: <Thermometer className="w-4 h-4 text-muted-foreground" />,
    },
    {
      label: "Humidity",
      value:
        isReady && output && !Number.isNaN(output.humidity)
          ? `${output.humidity}%`
          : null,
      icon: <Droplets className="w-4 h-4 text-muted-foreground" />,
    },
    {
      label: "Wind",
      value:
        isReady && output && !Number.isNaN(output.windSpeed)
          ? `${output.windSpeed.toFixed(1)} ${windUnit}`
          : null,
      icon: <Wind className="w-4 h-4 text-muted-foreground" />,
    },
    {
      label: "Units",
      value: units,
      icon: <Globe className="w-4 h-4 text-muted-foreground" />,
    },
  ];

  return (
    <div className="rounded-2xl border border-foreground/10 bg-gradient-to-br from-slate-950/60 to-slate-900/40 p-4 text-xs space-y-4 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-foreground/5 flex items-center justify-center">
            <CloudSun className="w-4 h-4 text-foreground/70" />
          </div>
          <div className="space-y-1">
            {isReady ? (
              <p className="text-sm font-medium leading-tight">{location}</p>
            ) : (
              skeletonBar("h-4 w-32")
            )}
            <p className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
              {hasError ? "Unable to refresh" : isReady ? "Current conditions" : "Fetching weather"}
            </p>
          </div>
        </div>
        <span className={statusClass}>{statusLabel}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_auto]">
        <div className="space-y-2">
          {temperatureValue ? (
            <p className="text-4xl font-semibold leading-none">{temperatureValue}</p>
          ) : (
            skeletonBar("h-12 w-28")
          )}
          <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">
            {isReady ? description : hasError ? "No weather data" : "Awaiting data"}
          </p>
        </div>
        <div className="rounded-2xl bg-foreground/5 px-3 py-2 text-center text-[11px] text-muted-foreground">
          <p className="text-[11px] uppercase tracking-[0.4em]">Description</p>
          <p className="mt-1 text-sm text-foreground font-medium">
            {isReady ? description : skeletonBar("h-3 w-20")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {metrics.map(metric => (
          <div
            key={metric.label}
            className="rounded-xl bg-foreground/5 px-3 py-3 space-y-1 text-[11px]"
          >
            <div className="flex items-center gap-2">
              {metric.icon}
              <span className="uppercase tracking-[0.3em] text-muted-foreground">
                {metric.label}
              </span>
            </div>
            <p className="text-sm font-semibold text-foreground">
              {metric.value || skeletonBar("h-3 w-12")}
            </p>
          </div>
        ))}
      </div>

      {part.errorText && (
        <div className="flex items-start gap-2 rounded-lg bg-destructive/10 text-destructive px-2 py-2">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5" />
          <span className="text-[11px] leading-snug">{part.errorText}</span>
        </div>
      )}
    </div>
  );
}

function PlacesToolCard({ part }: { part: ToolUIPart<ChatTools> }) {
  const input = (part.input ?? undefined) as PlacesToolInput | undefined;
  const output = (part.output ?? undefined) as PlacesToolOutput | undefined;
  const places = output?.places || [];
  const city = output?.city || input?.city || "";
  const query = output?.query || "";
  const count = output?.count ?? places.length;
  const isLoading = part.state === "input-available";
  const isError = part.state === "output-error";
  const showSkeleton = isLoading || (!isError && !places.length && part.state !== "output-available");

  return (
    <div className="rounded-lg border border-foreground/10 bg-background/80 text-xs p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-foreground/70" />
            {city ? `Places in ${city}` : "Places"}
          </p>
          {query && <p className="text-[11px] text-muted-foreground">Query: {query}</p>}
        </div>
        <span className="text-[11px] text-muted-foreground">
          {isLoading
            ? "Loading…"
            : isError
              ? "Error"
              : `${count} result${count === 1 ? "" : "s"}`}
        </span>
      </div>
      <div className="divide-y divide-foreground/5 rounded-lg border border-foreground/5 overflow-hidden">
        {showSkeleton &&
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="px-3 py-3 flex items-start gap-3 animate-pulse">
              <div className="w-7 h-7 rounded-md bg-foreground/10" />
              <div className="flex-1 space-y-1">
                <div className="h-3 w-1/3 rounded bg-foreground/10" />
                <div className="h-2.5 w-1/2 rounded bg-foreground/10" />
              </div>
            </div>
          ))}

        {!showSkeleton &&
          places.map((place, idx) => {
            const rating = typeof place.rating === "number" ? place.rating.toFixed(1) : null;
            const mapHref = place.google_maps_url || place.website || "#";
            return (
              <a
                key={`${place.name}-${idx}`}
                href={mapHref}
                target="_blank"
                rel="noreferrer"
                className="block px-3 py-3 hover:bg-foreground/5 transition-colors"
              >
                <div className="flex items-start gap-2">
                  <div className="w-7 h-7 rounded-md bg-foreground/10 flex items-center justify-center">
                    <MapPin className="w-3.5 h-3.5 text-foreground" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold leading-tight truncate">{place.name}</p>
                    <p className="text-[11px] text-muted-foreground leading-tight truncate">{place.full_address || place.address}</p>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      {rating && (
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-current text-amber-500" />
                          {rating}
                        </span>
                      )}
                      {place.website && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Globe className="w-3.5 h-3.5" />
                          Website
                        </span>
                      )}
                      {place.google_maps_url && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <ExternalLink className="w-3.5 h-3.5" />
                          Maps
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </a>
            );
          })}

        {isError && part.errorText && (
          <div className="px-3 py-2 flex items-start gap-2 bg-destructive/10 text-destructive">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5" />
            <span className="text-[11px] leading-snug">{part.errorText}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function EventsToolCard({ part }: { part: ToolUIPart<ChatTools> }) {
  const input = (part.input ?? undefined) as EventsToolInput | undefined;
  const output = (part.output ?? undefined) as EventsToolOutput | undefined;
  const events = output?.events || [];
  const city = output?.city || input?.city || "";
  const eventType = output?.event_type || input?.event_type || "all";
  const count = output?.count ?? events.length;
  const isLoading = part.state === "input-available";
  const isError = part.state === "output-error";
  const showSkeleton = isLoading || (!isError && !events.length && part.state !== "output-available");

  const formatWhen = (event: EventsToolOutput["events"][number]) => {
    const date = event.start_date;
    const time = event.start_time?.slice(0, 5);
    if (date && time) return `${date} • ${time}`;
    return date || "TBD";
  };

  const title = city ? `Events in ${city}` : "Events";
  const subtitle = eventType && eventType !== "all" ? `Type: ${eventType}` : undefined;

  return (
    <div className="rounded-lg border border-foreground/10 bg-background/80 text-xs p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold flex items-center gap-1.5">
            <CalendarDays className="w-4 h-4 text-foreground/70" />
            {title}
          </p>
          {subtitle && <p className="text-[11px] text-muted-foreground">{subtitle}</p>}
        </div>
        <span className="text-[11px] text-muted-foreground">
          {isLoading ? "Loading…" : isError ? "Error" : `${count} event${count === 1 ? "" : "s"}`}
        </span>
      </div>

      <div className="divide-y divide-foreground/5 rounded-lg border border-foreground/5 overflow-hidden">
        {showSkeleton &&
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="px-3 py-3 flex items-start gap-3 animate-pulse">
              <div className="w-7 h-7 rounded-md bg-foreground/10" />
              <div className="flex-1 space-y-1">
                <div className="h-3 w-2/3 rounded bg-foreground/10" />
                <div className="h-2.5 w-1/2 rounded bg-foreground/10" />
              </div>
            </div>
          ))}

        {!showSkeleton &&
          events.map((event) => {
            const venueLine = event.is_online
              ? "Online"
              : [event.venue?.name, event.venue?.city, event.venue?.region].filter(Boolean).join(" • ");

            const badgeClass = (variant: "neutral" | "good" | "warn") =>
              cn(
                "inline-flex max-w-40 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap truncate",
                variant === "good"
                  ? "bg-emerald-500/15 text-emerald-300"
                  : variant === "warn"
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-foreground/10 text-foreground/70"
              );

            const mapsUrl = event.venue?.google_maps_url || "";

            return (
              <div key={event.id} className="px-3 py-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <a
                      href={event.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex w-full min-w-0 items-start gap-1 text-sm font-semibold leading-tight hover:underline"
                    >
                      <span className="min-w-0 flex-1 break-words whitespace-normal sm:truncate sm:whitespace-nowrap">
                        {event.name}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {formatWhen(event)}
                      </span>
                      <span className="inline-flex items-center gap-1 min-w-0">
                        {event.is_online ? (
                          <Video className="w-3.5 h-3.5" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5" />
                        )}
                        <span className="truncate">{venueLine || "Venue TBD"}</span>
                      </span>
                    </div>

                    {event.summary && (
                      <p className="text-[11px] text-muted-foreground leading-snug max-h-14 overflow-hidden">
                        {event.summary}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-row flex-wrap items-center justify-end gap-2 shrink-0 sm:flex-col sm:items-end sm:gap-1">
                    {event.is_sold_out ? (
                      <span className={badgeClass("warn")}>Sold out</span>
                    ) : event.is_free ? (
                      <span className={badgeClass("good")}>Free</span>
                    ) : (
                      <span className={badgeClass("neutral")}>{event.price || "Tickets"}</span>
                    )}

                    {!event.is_online && mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Maps
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

        {!showSkeleton && !isError && events.length === 0 && (
          <div className="px-3 py-3 text-[11px] text-muted-foreground">
            No events found{city ? ` for ${city}` : ""}.
          </div>
        )}

        {isError && part.errorText && (
          <div className="px-3 py-2 flex items-start gap-2 bg-destructive/10 text-destructive">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5" />
            <span className="text-[11px] leading-snug">{part.errorText}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function Chat() {
  const [input, setInput] = useState('');
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [messageAttachments, setMessageAttachments] = useState<Record<string, Attachment[]>>({});
  const [urlInput, setUrlInput] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [showMemoryPicker, setShowMemoryPicker] = useState(false);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [memorySearch, setMemorySearch] = useState('');
  const [isLoadingMemories, setIsLoadingMemories] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const memoryPickerRef = useRef<HTMLDivElement>(null);
  const {
    chats,
    currentChatId,
    createChat,
    generateTitle,
    saveMessages,
    loadChatMessages,
    deleteChat,
    updateChatTitle,
    selectChat,
    clearCurrentChat,
  } = useChatContext();

  // Get current chat title
  const currentChat = chats.find((c) => c.id === currentChatId);
  const chatTitle = currentChat?.title || 'New Chat';

  // Title editing state
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const titleInputRef = useRef<HTMLInputElement>(null);

  // History dropdown state
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const historyRef = useRef<HTMLDivElement>(null);

  // Delete confirmation dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);

  const handleDeleteClick = (chatId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setChatToDelete(chatId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (chatToDelete) {
      await deleteChat(chatToDelete);
      if (chatToDelete === currentChatId) {
        setMessages([]);
      }
    }
    setDeleteDialogOpen(false);
    setChatToDelete(null);
  };

  // Filter chats by search
  const filteredChats = chats.filter((chat) =>
    chat.title.toLowerCase().includes(historySearch.toLowerCase())
  );

  // Close history dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (historyRef.current && !historyRef.current.contains(event.target as Node)) {
        setIsHistoryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Memoize the transport to prevent re-creation on every render
  const transport = useMemo(
    () => new DefaultChatTransport({ 
      api: currentChatId ? `/api/chats/${currentChatId}/stream` : '/api/chat' 
    }),
    [currentChatId]
  );

  const { messages, sendMessage, status, setMessages } = useChat<ChatMessage>({
    id: currentChatId || 'new',
    transport,
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasGeneratedTitle = useRef(false);
  const savedMessageIds = useRef<Set<string>>(new Set());
  const isNewChat = useRef(false);
  const pendingMessage = useRef<string | null>(null);
  const pendingAttachments = useRef<Attachment[]>([]);
  const pendingAttachmentsForMessage = useRef<{ attachments: Attachment[], tempId: string } | null>(null);

  const isLoading = status === 'streaming' || status === 'submitted';

  // Associate pending attachments with actual message ID when message arrives
  useEffect(() => {
    if (pendingAttachmentsForMessage.current && messages.length > 0) {
      const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
      const pending = pendingAttachmentsForMessage.current;
      if (lastUserMsg && pending.attachments.length > 0) {
        const { tempId, attachments: pendingAtts } = pending;
        pendingAttachmentsForMessage.current = null;
        setMessageAttachments(prev => {
          const newState = { ...prev };
          // Remove temp ID
          delete newState[tempId];
          // Add with actual message ID
          newState[lastUserMsg.id] = pendingAtts;
          return newState;
        });
      }
    }
  }, [messages]);

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    // Add URL as attachment to chat context
    setAttachments(prev => [...prev, {
      type: 'url',
      name: urlInput.trim(),
      url: urlInput.trim(),
    }]);
    setUrlInput('');
    setShowUrlInput(false);
    setIsAddMenuOpen(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const content = await file.text();
      // Add file as attachment to chat context
      setAttachments(prev => [...prev, {
        type: 'file',
        name: file.name,
        content,
      }]);
      setIsAddMenuOpen(false);
    } catch (error) {
      console.error('Failed to read file:', error);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  // Fetch memories for picker
  const fetchMemories = async (search?: string) => {
    setIsLoadingMemories(true);
    try {
      const res = await fetch('/api/memories/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 20 }),
      });
      if (res.ok) {
        const data = await res.json();
        setMemories(data.memories || []);
      }
    } catch (error) {
      console.error('Failed to fetch memories:', error);
    } finally {
      setIsLoadingMemories(false);
    }
  };

  // Debounced memory search
  useEffect(() => {
    if (showMemoryPicker) {
      const timer = setTimeout(() => {
        fetchMemories(memorySearch);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [memorySearch, showMemoryPicker]);

  // Fetch memories when picker opens
  useEffect(() => {
    if (showMemoryPicker) {
      fetchMemories();
    }
  }, [showMemoryPicker]);

  // Close memory picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (memoryPickerRef.current && !memoryPickerRef.current.contains(event.target as Node)) {
        setShowMemoryPicker(false);
        setMemorySearch('');
      }
    };
    if (showMemoryPicker) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showMemoryPicker]);

  const addMemoryAttachment = (memory: Memory) => {
    // Don't add duplicate memories
    if (attachments.some(a => a.memoryId === memory.id)) return;
    
    setAttachments(prev => [...prev, {
      type: 'memory',
      name: memory.title || memory.summary?.slice(0, 30) || 'Memory',
      content: memory.summary || '',
      memoryId: memory.id,
    }]);
    setShowMemoryPicker(false);
    setMemorySearch('');
    setIsAddMenuOpen(false);
  };

  // Load messages when chat changes (but not for new chats)
  useEffect(() => {
    if (currentChatId) {
      // If this is a new chat we just created, don't load/clear - just send the pending message
      if (isNewChat.current) {
        isNewChat.current = false;
        if (pendingMessage.current) {
          const msg = pendingMessage.current;
          const attachs = pendingAttachments.current;
          pendingMessage.current = null;
          pendingAttachments.current = [];
          
          // Build context from attachments
          let contextText = msg;
          if (attachs.length > 0) {
            const attachmentContext = attachs
              .map(a => {
                if (a.type === 'memory') return `[Memory: ${a.name}]\n${a.content}`;
                if (a.type === 'url') return `[URL: ${a.url}]`;
                if (a.type === 'file') return `[File: ${a.name}]\n${a.content}`;
                return `[Attachment: ${a.name}]`;
              })
              .join('\n\n');
            contextText = `${msg}\n\n---\nContext:\n${attachmentContext}`;
          }
          
          // Track attachments for this message
          const tempMsgId = `temp-${Date.now()}`;
          if (attachs.length > 0) {
            setMessageAttachments(prev => ({ ...prev, [tempMsgId]: attachs }));
            pendingAttachmentsForMessage.current = { attachments: attachs, tempId: tempMsgId };
          }
          
          sendMessage({ text: contextText });
        }
        return;
      }

      setIsLoadingMessages(true);
      hasGeneratedTitle.current = false;
      savedMessageIds.current.clear();
      loadChatMessages(currentChatId).then((dbMessages) => {
        if (dbMessages.length > 0) {
          hasGeneratedTitle.current = true;
          // Convert DB messages to UI format
          const uiMessages: ChatMessage[] = dbMessages.map((msg) => ({
            id: msg.id,
            role: msg.role as 'user' | 'assistant',
            parts:
              Array.isArray(msg.parts) && msg.parts.length > 0
                ? (msg.parts as ChatMessage["parts"])
                : [{ type: 'text' as const, text: msg.content }],
          }));
          setMessages(uiMessages);
          // Track saved message IDs
          dbMessages.forEach((msg) => savedMessageIds.current.add(msg.id));
        } else {
          setMessages([]);
        }
        setIsLoadingMessages(false);
      });
    } else {
      setMessages([]);
      hasGeneratedTitle.current = false;
      savedMessageIds.current.clear();
      setIsLoadingMessages(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentChatId]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Save new messages when they complete
  useEffect(() => {
    if (!currentChatId || status === 'streaming' || status === 'submitted') return;

    const newMessages = messages.filter(
      (msg) => !savedMessageIds.current.has(msg.id)
    );

    if (newMessages.length > 0) {
      const messagesToSave = newMessages.map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: getMessageText(msg),
        parts: msg.parts,
      }));

      saveMessages(currentChatId, messagesToSave);
      newMessages.forEach((msg) => savedMessageIds.current.add(msg.id));

      // Generate title from first user message
      if (!hasGeneratedTitle.current) {
        const firstUserMessage = messages.find((m) => m.role === 'user');
        if (firstUserMessage) {
          generateTitle(currentChatId, getMessageText(firstUserMessage));
          hasGeneratedTitle.current = true;
        }
      }
    }
  }, [messages, status, currentChatId, saveMessages, generateTitle]);

  const handleNewChat = () => {
    isNewChat.current = false;
    pendingMessage.current = null;
    pendingAttachments.current = [];
    pendingAttachmentsForMessage.current = null;
    setAttachments([]);
    setMessageAttachments({});
    setIsAddMenuOpen(false);
    setShowUrlInput(false);
    setUrlInput('');
    setShowMemoryPicker(false);
    setMemorySearch('');
    setIsHistoryOpen(false);
    setHistorySearch('');
    setIsEditingTitle(false);
    setEditedTitle('');
    setInput('');
    clearCurrentChat();
    setMessages([]);
    hasGeneratedTitle.current = false;
    savedMessageIds.current.clear();
  };

  const handleDeleteChat = () => {
    if (currentChatId) {
      handleDeleteClick(currentChatId);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const messageText = input;
    const currentAttachments = [...attachments];
    setInput('');
    setAttachments([]);

    // Create chat if none exists
    if (!currentChatId) {
      isNewChat.current = true;
      pendingMessage.current = messageText;
      pendingAttachments.current = currentAttachments;
      hasGeneratedTitle.current = false;
      savedMessageIds.current.clear();
      await createChat();
      return;
    }

    // Build context from attachments
    let contextText = messageText;
    if (currentAttachments.length > 0) {
      const attachmentContext = currentAttachments
        .map(a => {
          if (a.type === 'memory') return `[Memory: ${a.name}]\n${a.content}`;
          if (a.type === 'url') return `[URL: ${a.url}]`;
          if (a.type === 'file') return `[File: ${a.name}]\n${a.content}`;
          return `[Attachment: ${a.name}]`;
        })
        .join('\n\n');
      contextText = `${messageText}\n\n---\nContext:\n${attachmentContext}`;
    }

    // Track attachments for this message (will be associated after message is created)
    if (currentAttachments.length > 0) {
      const tempMsgId = `temp-${Date.now()}`;
      setMessageAttachments(prev => ({ ...prev, [tempMsgId]: currentAttachments }));
      pendingAttachmentsForMessage.current = { attachments: currentAttachments, tempId: tempMsgId };
    }

    sendMessage({ text: contextText });
  };

  // Get text from message parts
  const stripContextFromText = (text: string) => {
    if (text.includes('\n\n---\nContext:')) {
      return text.split('\n\n---\nContext:')[0] ?? '';
    }
    return text;
  };

  const getMessageText = (message: ChatMessage) => {
    return (
      message.parts
        ?.filter((part): part is { type: 'text'; text: string } => part.type === 'text')
        .map((part) => part.text)
        .join('') || ''
    );
  };

  return (
    <div className="flex flex-col h-full w-full">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-foreground/5">
        {/* Left: New Chat */}
        <button
          onClick={handleNewChat}
          disabled={isLoadingMessages || messages.length === 0}
          className="flex items-center justify-center w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
          title="New Chat"
        >
          <Plus className="w-4 h-4" />
        </button>

        {/* Center: Title */}
        <div className="flex items-center gap-1.5">
          {isEditingTitle && currentChatId ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (editedTitle.trim() && currentChatId) {
                  updateChatTitle(currentChatId, editedTitle.trim());
                }
                setIsEditingTitle(false);
              }}
              className="flex items-center gap-1"
            >
              <input
                ref={titleInputRef}
                type="text"
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                onBlur={() => {
                  if (editedTitle.trim() && currentChatId) {
                    updateChatTitle(currentChatId, editedTitle.trim());
                  }
                  setIsEditingTitle(false);
                }}
                className="text-sm font-medium bg-foreground/5 rounded px-2 py-0.5 w-45 focus:outline-none focus:ring-1 focus:ring-foreground/20"
                autoFocus
              />
              <button
                type="submit"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <>
              <h1 className="text-sm font-medium truncate max-w-50">
                {chatTitle}
              </h1>
              {currentChatId && (
                <button
                  onClick={() => {
                    setEditedTitle(chatTitle);
                    setIsEditingTitle(true);
                  }}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Right: History Dropdown */}
        <div className="relative" ref={historyRef}>
          <button
            onClick={() => setIsHistoryOpen(!isHistoryOpen)}
            className={cn(
              "flex items-center justify-center w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors",
              isHistoryOpen && "bg-foreground/5 text-foreground"
            )}
            title="Chat History"
          >
            <History className="w-4 h-4" />
          </button>

          {/* History Dropdown Menu */}
          {isHistoryOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-background/95 backdrop-blur-sm border border-foreground/5 rounded-xl shadow-xl z-50 overflow-hidden">
              {/* Search */}
              <div className="p-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground/50" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    className="w-full pl-7 pr-7 py-1.5 text-xs bg-foreground/5 rounded-lg border-0 focus:outline-none focus:ring-1 focus:ring-foreground/10 placeholder:text-muted-foreground/40"
                  />
                  {historySearch && (
                    <button
                      onClick={() => setHistorySearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Chat List */}
              <div className="max-h-56 overflow-y-auto px-1.5 pb-1.5">
                {filteredChats.length === 0 ? (
                  <div className="px-2 py-6 text-center text-xs text-muted-foreground/50">
                    {historySearch ? 'No results' : 'No history yet'}
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {filteredChats.map((chat) => (
                      <div
                        key={chat.id}
                        onClick={() => {
                          selectChat(chat.id);
                          setIsHistoryOpen(false);
                          setHistorySearch('');
                        }}
                        className={cn(
                          "group flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-colors",
                          chat.id === currentChatId 
                            ? "bg-foreground/10" 
                            : "hover:bg-foreground/5"
                        )}
                      >
                        <span className="flex-1 truncate text-xs">
                          {chat.title}
                        </span>
                        <button
                          onClick={(e) => handleDeleteClick(chat.id, e)}
                          className="md:opacity-0 opacity-100 md:group-hover:opacity-100 p-0.5 text-muted-foreground/50 hover:text-destructive transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
        {isLoadingMessages ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className={cn("flex", i % 2 === 0 ? "justify-end" : "justify-start")}>
                <div 
                  className={cn(
                    "h-10 rounded-2xl bg-foreground/5 animate-pulse",
                    i % 2 === 0 ? "rounded-tr-sm" : "rounded-tl-sm"
                  )}
                  style={{ width: `${40 + Math.random() * 40}%`, animationDelay: `${i * 100}ms` }}
                />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="flex flex-col items-start justify-start h-full select-none p-10"
              style={{ minHeight: '300px' }}
            >
              <h1 className="text-lg md:text-2xl font-bold text-foreground mb-2 text-center">Hello there!</h1>
              <p className="text-md md:text-xl font-normal text-muted-foreground text-center">How can I help you today?</p>
            </motion.div>
        ) : (
          messages.map(message => {
            const msgAttachments = messageAttachments[message.id] || [];
            const partsToRender = message.parts && message.parts.length > 0
              ? message.parts
              : [{ type: 'text' as const, text: getMessageText(message) }];
            const assistantHasToolPart =
              message.role === 'assistant' &&
              partsToRender.some((part) => isToolUIPart(part));
            
            return (
              <div
                key={message.id}
                className={cn(
                  'flex flex-col',
                  message.role === 'user' ? 'items-end' : 'items-start'
                )}
              >
                {/* Attachments dropdown above message */}
                {message.role === 'user' && msgAttachments.length > 0 && (
                  <AttachmentDropdown attachments={msgAttachments} />
                )}
                <div
                  className={cn(
                    'text-sm',
                    message.role === 'user'
                      ? 'rounded-2xl max-w-[85%] px-3 py-2 bg-foreground text-background rounded-tr-sm'
                      : assistantHasToolPart
                        ? 'max-w-full px-0 py-0 bg-transparent'
                        : 'rounded-2xl max-w-[85%] px-3 py-2 bg-foreground/5 rounded-tl-sm'
                  )}
                >
                  <div className="space-y-2">
                    {partsToRender.map((part, idx) => {
                      if (part.type === 'text') {
                        const text = message.role === 'user'
                          ? stripContextFromText(part.text)
                          : part.text;

                        if (!text.trim()) return null;

                        return (
                          <div
                            key={`${message.id}-text-${idx}`}
                            className="prose prose-sm dark:prose-invert max-w-none leading-relaxed [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_pre]:bg-foreground/10 [&_pre]:p-2 [&_pre]:rounded [&_code]:bg-foreground/10 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_pre_code]:bg-transparent [&_pre_code]:p-0"
                          >
                            <Markdown>
                              {text}
                            </Markdown>
                          </div>
                        );
                      }

                      if (isToolUIPart(part)) {
                        const toolName = getToolName(part as ToolUIPart<ChatTools>);
                        if (toolName === 'weather') {
                          return (
                            <WeatherToolCard
                              key={`${message.id}-tool-${idx}`}
                              part={part as ToolUIPart<ChatTools>}
                            />
                          );
                        }
                        if (toolName === 'places') {
                          return (
                            <PlacesToolCard
                              key={`${message.id}-tool-${idx}`}
                              part={part as ToolUIPart<ChatTools>}
                            />
                          );
                        }
                        if (toolName === 'events') {
                          return (
                            <EventsToolCard
                              key={`${message.id}-tool-${idx}`}
                              part={part as ToolUIPart<ChatTools>}
                            />
                          );
                        }
                        return null;
                      }

                      return null;
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
        {status === 'submitted' && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex justify-start">
            <div className="px-3 py-2 rounded-2xl rounded-tl-sm bg-foreground/5">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-foreground/5 p-3 space-y-2">
        {/* Attachments display */}
        {attachments.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {attachments.map((attachment, index) => (
              <div 
                key={index}
                className="flex items-center gap-1 px-2 py-1 bg-foreground/5 rounded-full text-[11px] shrink-0"
              >
                {attachment.type === 'url' ? (
                  <Link className="w-2.5 h-2.5 text-blue-500" />
                ) : attachment.type === 'memory' ? (
                  <Brain className="w-2.5 h-2.5 text-purple-500" />
                ) : (
                  <FileUp className="w-2.5 h-2.5 text-green-500" />
                )}
                <span className="max-w-20 truncate text-muted-foreground">{attachment.name}</span>
                <button
                  onClick={() => removeAttachment(index)}
                  className="text-muted-foreground/50 hover:text-foreground transition-colors"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {showUrlInput && (
          <form onSubmit={handleUrlSubmit} className="flex items-center gap-2 bg-foreground/5 rounded-xl px-3 py-2 animate-in slide-in-from-bottom-2">
            <Link className="w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="url"
              value={urlInput}
              onChange={e => setUrlInput(e.target.value)}
              placeholder="Paste URL here..."
              autoFocus
              className="flex-1 bg-transparent text-sm focus:outline-none"
            />
            <button 
              type="submit" 
              disabled={!urlInput.trim()}
              className="text-xs font-medium hover:text-foreground/70 disabled:opacity-50"
            >
              Add
            </button>
            <button 
              type="button" 
              onClick={() => setShowUrlInput(false)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        )}

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsAddMenuOpen(!isAddMenuOpen)}
              className={cn(
                "flex items-center justify-center w-8 h-8 rounded-full border border-foreground/10 hover:bg-foreground/5 transition-colors",
                isAddMenuOpen && "bg-foreground/5"
              )}
            >
              <Plus className={cn("w-4 h-4 transition-transform", isAddMenuOpen && "rotate-45")} />
            </button>

            {isAddMenuOpen && (
              <div className="absolute bottom-full left-0 mb-2 w-44 bg-background border border-foreground/10 rounded-xl shadow-lg p-1 animate-in fade-in zoom-in-95 duration-100">
                <button
                  onClick={() => {
                    setShowUrlInput(true);
                    setIsAddMenuOpen(false);
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-foreground/5 rounded-lg transition-colors"
                >
                  <Link className="w-3.5 h-3.5" />
                  <span>Attach URL</span>
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-foreground/5 rounded-lg transition-colors"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Attach File</span>
                </button>
                <div className="h-px bg-foreground/5 my-1" />
                <button
                  onClick={() => {
                    setShowMemoryPicker(true);
                    setIsAddMenuOpen(false);
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-foreground/5 rounded-lg transition-colors"
                >
                  <Brain className="w-3.5 h-3.5" />
                  <span>From Memory</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </div>
            )}

            {/* Memory Picker */}
            {showMemoryPicker && (
              <div 
                ref={memoryPickerRef}
                className="absolute bottom-full left-0 mb-2 w-72 bg-background border border-foreground/10 rounded-xl shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100"
              >
                <div className="p-2 border-b border-foreground/5">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/50" />
                    <input
                      type="text"
                      placeholder="Search memories..."
                      value={memorySearch}
                      onChange={(e) => setMemorySearch(e.target.value)}
                      autoFocus
                      className="w-full pl-8 pr-3 py-2 text-sm bg-foreground/5 rounded-lg border-0 focus:outline-none focus:ring-1 focus:ring-foreground/10 placeholder:text-muted-foreground/40"
                    />
                  </div>
                </div>
                <div className="max-h-60 overflow-y-auto p-1">
                  {isLoadingMemories ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    </div>
                  ) : memories.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted-foreground/50">
                      {memorySearch ? 'No memories found' : 'No memories yet'}
                    </div>
                  ) : (
                    memories.map((memory) => {
                      const isAttached = attachments.some(a => a.memoryId === memory.id);
                      return (
                        <button
                          key={memory.id}
                          onClick={() => addMemoryAttachment(memory)}
                          disabled={isAttached}
                          className={cn(
                            "w-full text-left px-3 py-2 rounded-lg transition-colors",
                            isAttached 
                              ? "opacity-50 cursor-not-allowed bg-foreground/5" 
                              : "hover:bg-foreground/5"
                          )}
                        >
                          <div className="flex items-start gap-2">
                            <Brain className="w-3.5 h-3.5 mt-0.5 text-purple-500 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">
                                {memory.title || 'Untitled'}
                              </p>
                              {memory.summary && (
                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                  {memory.summary}
                                </p>
                              )}
                            </div>
                            {isAttached && (
                              <Check className="w-3.5 h-3.5 text-green-500 shrink-0" />
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Message..."
              disabled={isLoading}
              className="flex-1 bg-foreground/5 rounded-full px-4 py-2 text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-foreground/10 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="flex items-center justify-center w-8 h-8 rounded-full bg-foreground text-background hover:bg-foreground/90 disabled:opacity-30 disabled:cursor-not-allowed transition-opacity"
            >
              {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div 
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => setDeleteDialogOpen(false)}
          />
          <div className="relative bg-background border border-foreground/10 rounded-xl shadow-xl p-4 w-80 space-y-4">
            <div className="space-y-2">
              <h2 className="text-sm font-medium">Delete chat?</h2>
              <p className="text-xs text-muted-foreground">
                This will permanently delete this conversation. This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setDeleteDialogOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg hover:bg-foreground/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-3 py-1.5 text-xs bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Chat;
