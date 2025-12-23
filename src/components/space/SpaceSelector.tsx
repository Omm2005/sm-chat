'use client';

import { useMemo, useState } from 'react';
import { Plus, Check, ChevronsUpDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface SpaceSelectorProps {
  label?: string;
  value: string;
  spaces?: { id: string; color?: string }[];
  onChange: (space: string) => void;
  onAddSpace?: () => void;
  className?: string;
}

export function SpaceSelector({
  value,
  spaces = [],
  onChange,
  onAddSpace,
  className,
}: SpaceSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const displaySpaces = useMemo(() => {
    const base = spaces.length ? spaces : [];
    const filtered = base.filter((space) =>
      space.id.toLowerCase().includes(query.toLowerCase())
    );
    return filtered.length ? filtered : base;
  }, [spaces, query]);

  const formatLabel = (space: string) => {
    if (space === 'all') return 'All spaces';
    return space || 'No space';
  };
  const displayLabel = (space: { id: string; color?: string; name?: string }) =>
    space.name || space.id;

  const currentLabel = formatLabel(value);

  return (
      <DropdownMenu open={open} onOpenChange={(state) => {
        setOpen(state);
        if (!state) setQuery('');
      }}
      >
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={cn(
              'flex items-center bg-background! justify-between rounded-3xl cursor-pointer w-fit',
              className
            )}
            onClick={() => setOpen(true)}
          >
            <span className="flex items-center gap-2 truncate">
              <span
                className="h-4 w-4 rounded-full border border-foreground/30"
                style={{ backgroundColor: spaces.find((s) => s.id === value)?.color || undefined }}
              />
              {currentLabel}
            </span>
            <ChevronsUpDown className="w-4 h-4 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64 p-2" align="start">
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Choose a space
          </DropdownMenuLabel>
          <div className="relative my-2">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search spaces..."
              className="pl-7 h-9"
              autoFocus
            />
          </div>
          <div className="max-h-52 overflow-y-auto">
            {displaySpaces.length === 0 ? (
              <div className="px-2 py-3 text-xs text-muted-foreground text-center">
                No spaces yet
              </div>
            ) : (
              displaySpaces.map((space) => {
                const isActive = space.id === value;
                return (
                  <DropdownMenuItem
                    key={space.id}
                    className="flex items-center gap-2"
                    onSelect={(e) => {
                      e.preventDefault();
                      onChange(space.id);
                      setOpen(false);
                    }}
                  >
                    {isActive ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <span className="w-4 h-4" />
                    )}
              <span
                className="h-3 w-3 rounded-full border border-foreground/30"
                style={{ backgroundColor: space.color || undefined }}
              />
              <span className="truncate text-sm">
                    {formatLabel(displayLabel(space))}
              </span>
            </DropdownMenuItem>
          );
        })
      )}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="gap-2 text-sm"
            onSelect={(e) => {
              e.preventDefault();
              setOpen(false);
              onAddSpace?.();
            }}
          >
            <Plus className="w-4 h-4" />
            Add new space
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
  );
}
