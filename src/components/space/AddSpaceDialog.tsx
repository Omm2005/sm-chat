'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Plus, Palette } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Space } from '@/types/space';

interface AddSpaceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (space: Space) => void;
}

const defaultPalette = ["#6366f1", "#f97316", "#06b6d4", "#22c55e", "#a855f7", "#f43f5e"];

export function AddSpaceDialog({ isOpen, onClose, onSave }: AddSpaceDialogProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(defaultPalette[0]);
  const [isSaving, setIsSaving] = useState(false);
  const sanitizeSpaceId = (id: string) => id.trim().replace(/[^a-zA-Z0-9_-]/g, '_');

  useEffect(() => {
    if (!isOpen) {
      setName('');
      setColor(defaultPalette[0]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative bg-background border border-foreground/10 rounded-2xl shadow-2xl w-full max-w-sm p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-foreground/5 flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold">Create a new space</p>
              <p className="text-xs text-muted-foreground">Keep related memories grouped.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Space name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. research, clients, personal"
              className={cn(
                "mt-2 w-full rounded-xl px-3 py-2 text-sm bg-foreground/5 border-0",
                "focus:outline-none focus:ring-1 focus:ring-foreground/15"
              )}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Palette className="w-4 h-4" />
              Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-10 w-14 rounded cursor-pointer bg-transparent border border-foreground/10"
              />
              <div className="flex gap-1">
                {defaultPalette.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    className={cn(
                      "h-8 w-8 rounded-lg border transition-all",
                      color === swatch ? "border-foreground shadow-sm" : "border-transparent"
                    )}
                    style={{ backgroundColor: swatch }}
                    aria-label={`Select ${swatch}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            Spaces are stored as tags on your memories.
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-sm rounded-lg hover:bg-foreground/5 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              const sanitized = sanitizeSpaceId(name);
              if (!sanitized) return;
              setIsSaving(true);
              fetch('/api/spaces', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: sanitized, name, color }),
              })
                .then(res => res.json())
                .then(data => {
                  if (data?.space) {
                    onSave({ id: data.space.id, color: data.space.color || undefined, name: data.space.name });
                    onClose();
                  }
                })
                .catch((err) => console.error('Failed to save space', err))
                .finally(() => setIsSaving(false));
            }}
            disabled={!name.trim() || isSaving}
            className="px-3 py-1.5 text-sm rounded-lg bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save space'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
