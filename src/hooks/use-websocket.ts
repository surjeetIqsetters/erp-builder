'use client';

import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useCRMStore } from '@/store';
import type { Item } from '@/types';

interface ServerToClientEvents {
  'item-updated': (data: { boardId: string; itemId: string; updates: Record<string, unknown> }) => void;
  'item-created': (data: { boardId: string; item: Item }) => void;
  'item-deleted': (data: { boardId: string; itemId: string }) => void;
  'column-value-updated': (data: { boardId: string; itemId: string; columnId: string; value: string }) => void;
  'board-updated': (data: { boardId: string; updates: Record<string, unknown> }) => void;
  'user-joined': (data: { socketId: string }) => void;
  'cursor-move': (data: { socketId: string; position: { x: number; y: number }; userId: string }) => void;
  'typing-start': (data: { socketId: string; itemId: string; userId: string }) => void;
  'typing-stop': (data: { socketId: string; itemId: string; userId: string }) => void;
  'comment-added': (data: { boardId: string; itemId: string; comment: Record<string, unknown> }) => void;
}

interface ClientToServerEvents {
  'join-board': (boardId: string) => void;
  'leave-board': (boardId: string) => void;
  'item-updated': (data: { boardId: string; itemId: string; updates: Record<string, unknown> }) => void;
  'item-created': (data: { boardId: string; item: Item }) => void;
  'item-deleted': (data: { boardId: string; itemId: string }) => void;
  'column-value-updated': (data: { boardId: string; itemId: string; columnId: string; value: string }) => void;
  'board-updated': (data: { boardId: string; updates: Record<string, unknown> }) => void;
  'cursor-move': (data: { boardId: string; position: { x: number; y: number }; userId: string }) => void;
  'typing-start': (data: { boardId: string; itemId: string; userId: string }) => void;
  'typing-stop': (data: { boardId: string; itemId: string; userId: string }) => void;
  'comment-added': (data: { boardId: string; itemId: string; comment: Record<string, unknown> }) => void;
}

export function useWebSocket() {
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const { currentBoard, updateItem, addItem, deleteItem } = useCRMStore();

  // Initialize socket connection
  useEffect(() => {
    // Connect to WebSocket server with port transformation
    socketRef.current = io('/?XTransformPort=3003', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('WebSocket connected:', socket.id);
    });

    socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
    });

    // Listen for real-time updates
    socket.on('item-updated', (data) => {
      console.log('Received item update:', data);
      updateItem(data.itemId, data.updates as Partial<Item>);
    });

    socket.on('item-created', (data) => {
      console.log('Received new item:', data);
      addItem(data.item);
    });

    socket.on('item-deleted', (data) => {
      console.log('Item deleted:', data);
      deleteItem(data.itemId);
    });

    return () => {
      socket.disconnect();
    };
  }, [updateItem, addItem, deleteItem]);

  // Join/leave board room when currentBoard changes
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    if (currentBoard) {
      socket.emit('join-board', currentBoard.id);
      console.log('Joined board room:', currentBoard.id);
    }

    return () => {
      if (currentBoard) {
        socket.emit('leave-board', currentBoard.id);
      }
    };
  }, [currentBoard]);

  // Emit item update
  const emitItemUpdate = useCallback((boardId: string, itemId: string, updates: Record<string, unknown>) => {
    socketRef.current?.emit('item-updated', { boardId, itemId, updates });
  }, []);

  // Emit item creation
  const emitItemCreate = useCallback((boardId: string, item: Item) => {
    socketRef.current?.emit('item-created', { boardId, item });
  }, []);

  // Emit item deletion
  const emitItemDelete = useCallback((boardId: string, itemId: string) => {
    socketRef.current?.emit('item-deleted', { boardId, itemId });
  }, []);

  // Emit column value update
  const emitColumnValueUpdate = useCallback((boardId: string, itemId: string, columnId: string, value: string) => {
    socketRef.current?.emit('column-value-updated', { boardId, itemId, columnId, value });
  }, []);

  // Emit cursor position
  const emitCursorMove = useCallback((boardId: string, position: { x: number; y: number }, userId: string) => {
    socketRef.current?.emit('cursor-move', { boardId, position, userId });
  }, []);

  // Emit typing indicator
  const emitTypingStart = useCallback((boardId: string, itemId: string, userId: string) => {
    socketRef.current?.emit('typing-start', { boardId, itemId, userId });
  }, []);

  const emitTypingStop = useCallback((boardId: string, itemId: string, userId: string) => {
    socketRef.current?.emit('typing-stop', { boardId, itemId, userId });
  }, []);

  return {
    emitItemUpdate,
    emitItemCreate,
    emitItemDelete,
    emitColumnValueUpdate,
    emitCursorMove,
    emitTypingStart,
    emitTypingStop,
  };
}
