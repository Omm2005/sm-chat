"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

export type ChatItem = {
  id: string;
  title: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
};

export type Message = {
  id: string;
  chatId: string;
  role: string;
  content: string;
  parts?: unknown;
  createdAt: string;
};

type ChatContextType = {
  chats: ChatItem[];
  currentChatId: string | null;
  isLoading: boolean;
  // Actions
  loadChats: () => Promise<void>;
  createChat: () => Promise<ChatItem | null>;
  selectChat: (chatId: string) => void;
  deleteChat: (chatId: string) => Promise<void>;
  updateChatTitle: (chatId: string, title: string) => Promise<void>;
  generateTitle: (chatId: string, firstMessage: string) => Promise<void>;
  saveMessages: (
    chatId: string,
    messages: { id: string; role: string; content: string; parts?: unknown }[],
  ) => Promise<void>;
  loadChatMessages: (chatId: string) => Promise<Message[]>;
  clearCurrentChat: () => void;
};

const ChatContext = createContext<ChatContextType | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load all chats
  const loadChats = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/chats");
      if (res.ok) {
        const data = await res.json();
        setChats(data);
      }
    } catch (error) {
      console.error("Failed to load chats:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Create new chat
  const createChat = useCallback(async (): Promise<ChatItem | null> => {
    try {
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New Chat" }),
      });
      if (res.ok) {
        const newChat = await res.json();
        setChats((prev) => [newChat, ...prev]);
        setCurrentChatId(newChat.id);
        return newChat;
      }
    } catch (error) {
      console.error("Failed to create chat:", error);
    }
    return null;
  }, []);

  // Select chat
  const selectChat = useCallback((chatId: string) => {
    setCurrentChatId(chatId);
  }, []);

  // Delete chat
  const deleteChat = useCallback(async (chatId: string) => {
    try {
      const res = await fetch(`/api/chats/${chatId}`, { method: "DELETE" });
      if (res.ok) {
        setChats((prev) => prev.filter((c) => c.id !== chatId));
        if (currentChatId === chatId) {
          setCurrentChatId(null);
        }
      }
    } catch (error) {
      console.error("Failed to delete chat:", error);
    }
  }, [currentChatId]);

  // Update chat title
  const updateChatTitle = useCallback(async (chatId: string, title: string) => {
    try {
      const res = await fetch(`/api/chats/${chatId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (res.ok) {
        setChats((prev) =>
          prev.map((c) => (c.id === chatId ? { ...c, title } : c))
        );
      }
    } catch (error) {
      console.error("Failed to update chat title:", error);
    }
  }, []);

  // Generate title using AI
  const generateTitle = useCallback(async (chatId: string, firstMessage: string) => {
    try {
      const res = await fetch(`/api/chats/${chatId}/title`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstMessage }),
      });
      if (res.ok) {
        const { title } = await res.json();
        setChats((prev) =>
          prev.map((c) => (c.id === chatId ? { ...c, title } : c))
        );
      }
    } catch (error) {
      console.error("Failed to generate title:", error);
    }
  }, []);

  // Save messages
  const saveMessages = useCallback(async (
    chatId: string,
    messages: { id: string; role: string; content: string; parts?: unknown }[]
  ) => {
    try {
      await fetch(`/api/chats/${chatId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
      });
      // Update chat's updatedAt in local state
      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId ? { ...c, updatedAt: new Date().toISOString() } : c
        )
      );
    } catch (error) {
      console.error("Failed to save messages:", error);
    }
  }, []);

  // Load chat messages
  const loadChatMessages = useCallback(async (chatId: string): Promise<Message[]> => {
    try {
      const res = await fetch(`/api/chats/${chatId}`);
      if (res.ok) {
        const chat = await res.json();
        return chat.messages || [];
      }
    } catch (error) {
      console.error("Failed to load chat messages:", error);
    }
    return [];
  }, []);

  // Clear current chat selection
  const clearCurrentChat = useCallback(() => {
    setCurrentChatId(null);
  }, []);

  // Load chats on mount
  useEffect(() => {
    loadChats();
  }, [loadChats]);

  return (
    <ChatContext.Provider
      value={{
        chats,
        currentChatId,
        isLoading,
        loadChats,
        createChat,
        selectChat,
        deleteChat,
        updateChatTitle,
        generateTitle,
        saveMessages,
        loadChatMessages,
        clearCurrentChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChatContext() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChatContext must be used within a ChatProvider");
  }
  return context;
}
