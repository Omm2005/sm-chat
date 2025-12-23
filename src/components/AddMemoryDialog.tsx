'use client';

import React, { useState, useRef, useCallback } from 'react';
import { X, Loader2, Link, FileUp, FileText, Check, Eye, Pencil, Image as ImageIcon, Video } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import Markdown from 'react-markdown';
import { motion, AnimatePresence } from 'framer-motion';
import { type Memory } from '@/types/memory';

interface AddMemoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAdded?: (memory?: Memory) => void;
}

type Tab = 'note' | 'url' | 'file';

const ACCEPTED_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'text/plain': ['.txt'],
  'text/markdown': ['.md'],
  'text/csv': ['.csv'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/gif': ['.gif'],
  'image/webp': ['.webp'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
};

const getFileIcon = (file: File) => {
  if (file.type.startsWith('image/')) return <ImageIcon className="w-6 h-6" />;
  if (file.type.startsWith('video/')) return <Video className="w-6 h-6" />;
  return <FileText className="w-6 h-6" />;
};

export function AddMemoryDialog({ isOpen, onClose, onAdded }: AddMemoryDialogProps) {
  const [activeTab, setActiveTab] = useState<Tab>('note');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  // Note state
  const [noteContent, setNoteContent] = useState('');
  const [isPreview, setIsPreview] = useState(false);
  
  // URL state
  const [url, setUrl] = useState('');
  
  // File state
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      setActiveTab('file');
    }
  }, []);

  const handleSave = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      let response;
      let responseData: any = null;

      if (activeTab === 'note') {
        response = await fetch('/api/memories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: noteContent }),
        });
      } else if (activeTab === 'url') {
        // Normalize URL - add https:// if missing
        let normalizedUrl = url.trim();
        if (normalizedUrl && !normalizedUrl.match(/^https?:\/\//i)) {
          normalizedUrl = 'https://' + normalizedUrl;
        }
        
        response = await fetch('/api/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: normalizedUrl }),
        });
      } else if (activeTab === 'file' && file) {
        const formData = new FormData();
        formData.append('file', file);
        
        response = await fetch('/api/documents/upload', {
          method: 'POST',
          body: formData,
        });
      }

      if (response) {
        try {
          responseData = await response.json();
        } catch (parseError) {
          console.error('Failed to parse save response:', parseError);
        }
      }

      if (response?.ok) {
        setIsSuccess(true);
        onAdded?.(responseData?.memory ?? responseData?.document);
        // Trigger refresh immediately so the new (queued) memory appears
        setTimeout(() => {
          setIsSuccess(false);
          onClose();
          // Reset states
          setNoteContent('');
          setUrl('');
          setFile(null);
          setError(null);
        }, 500);
      } else {
        setError(responseData?.error || 'Failed to save');
      }
    } catch (err) {
      console.error('Failed to save:', err);
      setError('Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Drag overlay */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-10 flex items-center justify-center bg-primary/10 backdrop-blur-sm"
          >
            <div className="text-center">
              <FileUp className="w-12 h-12 mx-auto mb-2 text-primary" />
              <p className="text-lg font-medium">Drop file to upload</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-background border border-foreground/10 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-foreground/5">
          <h2 className="text-lg font-medium">Add to Memory</h2>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex p-1 bg-foreground/5 mx-6 mt-6 rounded-xl">
          {(['note', 'url', 'file'] as Tab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all",
                activeTab === tab 
                  ? "bg-background text-foreground shadow-sm" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab === 'note' && <FileText className="w-4 h-4" />}
              {tab === 'url' && <Link className="w-4 h-4" />}
              {tab === 'file' && <FileUp className="w-4 h-4" />}
              <span className="capitalize">{tab}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 min-h-[300px] flex flex-col">
          <AnimatePresence mode="wait">
            {activeTab === 'note' && (
              <motion.div
                key="note"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex-1 flex flex-col space-y-4"
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Markdown Note
                  </label>
                  <button
                    onClick={() => setIsPreview(!isPreview)}
                    className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {isPreview ? (
                      <><Pencil className="w-3 h-3" /> Edit</>
                    ) : (
                      <><Eye className="w-3 h-3" /> Preview</>
                    )}
                  </button>
                </div>
                
                {isPreview ? (
                  <div className="flex-1 p-4 bg-foreground/5 rounded-xl overflow-y-auto max-h-[200px] prose prose-sm dark:prose-invert">
                    {noteContent ? (
                      <Markdown>{noteContent}</Markdown>
                    ) : (
                      <p className="text-muted-foreground italic">Nothing to preview...</p>
                    )}
                  </div>
                ) : (
                  <textarea
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Write your thoughts in markdown..."
                    className="flex-1 w-full p-4 text-sm bg-foreground/5 rounded-xl border-0 resize-none focus:outline-none focus:ring-1 focus:ring-foreground/20 placeholder:text-muted-foreground/40 min-h-[200px]"
                    autoFocus
                  />
                )}
              </motion.div>
            )}

            {activeTab === 'url' && (
              <motion.div
                key="url"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex-1 flex flex-col space-y-4"
              >
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Website URL
                </label>
                <div className="relative">
                  <Link className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full pl-11 pr-4 py-3 text-sm bg-foreground/5 rounded-xl border-0 focus:outline-none focus:ring-1 focus:ring-foreground/20 placeholder:text-muted-foreground/40"
                    autoFocus
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Supermemory will crawl and index content from:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {['Web pages', 'YouTube', 'Twitter/X', 'Articles'].map((type) => (
                      <span key={type} className="text-[10px] px-2 py-1 bg-foreground/5 rounded-full text-muted-foreground">
                        {type}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'file' && (
              <motion.div
                key="file"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex-1 flex flex-col space-y-4"
              >
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Upload Document
                </label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-2xl hover:bg-foreground/5 transition-colors cursor-pointer p-8 text-center",
                    file ? "border-foreground/20 bg-foreground/5" : "border-foreground/10",
                    isDragging && "border-primary bg-primary/5"
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept={Object.values(ACCEPTED_FILE_TYPES).flat().join(',')}
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                  {file ? (
                    <div className="space-y-2">
                      <div className="w-12 h-12 bg-foreground/10 rounded-xl flex items-center justify-center mx-auto">
                        {getFileIcon(file)}
                      </div>
                      <p className="text-sm font-medium truncate max-w-[200px]">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                        }}
                        className="text-xs text-destructive hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="w-12 h-12 bg-foreground/5 rounded-xl flex items-center justify-center mx-auto">
                        <FileUp className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">Click to upload or drag and drop</p>
                        <p className="text-xs text-muted-foreground mt-1">PDF, Images, Office docs, Markdown, CSV</p>
                      </div>
                      <div className="flex flex-wrap justify-center gap-1.5 pt-2">
                        {['PDF', 'PNG', 'JPG', 'DOCX', 'TXT', 'MD'].map((ext) => (
                          <span key={ext} className="text-[10px] px-1.5 py-0.5 bg-foreground/5 rounded text-muted-foreground">
                            .{ext.toLowerCase()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Error message */}
          {error && (
            <motion.p 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-destructive mt-2"
            >
              {error}
            </motion.p>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-foreground/5 flex items-center justify-between">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium">
            {activeTab === 'note' ? 'Markdown supported' : activeTab === 'url' ? 'Auto-indexing' : 'OCR enabled'}
          </p>
          <div className="flex gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={
                isLoading || 
                isSuccess ||
                (activeTab === 'note' && !noteContent.trim()) ||
                (activeTab === 'url' && !url.trim()) ||
                (activeTab === 'file' && !file)
              }
              className="rounded-xl min-w-[100px]"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isSuccess ? (
                <Check className="w-4 h-4" />
              ) : (
                'Save'
              )}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
