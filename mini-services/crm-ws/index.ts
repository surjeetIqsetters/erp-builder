import { Server } from 'socket.io';

const PORT = 3003;

const io = new Server(PORT, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

console.log(`CRM WebSocket Server running on port ${PORT}`);

// Store connected users and their rooms
const userRooms = new Map<string, Set<string>>();

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Join a board room for real-time updates
  socket.on('join-board', (boardId: string) => {
    socket.join(`board:${boardId}`);
    if (!userRooms.has(socket.id)) {
      userRooms.set(socket.id, new Set());
    }
    userRooms.get(socket.id)!.add(`board:${boardId}`);
    console.log(`Socket ${socket.id} joined board:${boardId}`);
    
    // Notify others in the room
    socket.to(`board:${boardId}`).emit('user-joined', { socketId: socket.id });
  });

  // Leave a board room
  socket.on('leave-board', (boardId: string) => {
    socket.leave(`board:${boardId}`);
    const rooms = userRooms.get(socket.id);
    if (rooms) {
      rooms.delete(`board:${boardId}`);
    }
    console.log(`Socket ${socket.id} left board:${boardId}`);
  });

  // Handle item updates
  socket.on('item-updated', (data: { boardId: string; itemId: string; updates: Record<string, unknown> }) => {
    socket.to(`board:${data.boardId}`).emit('item-updated', data);
    console.log(`Item ${data.itemId} updated in board ${data.boardId}`);
  });

  // Handle item creation
  socket.on('item-created', (data: { boardId: string; item: Record<string, unknown> }) => {
    socket.to(`board:${data.boardId}`).emit('item-created', data);
    console.log(`Item created in board ${data.boardId}`);
  });

  // Handle item deletion
  socket.on('item-deleted', (data: { boardId: string; itemId: string }) => {
    socket.to(`board:${data.boardId}`).emit('item-deleted', data);
    console.log(`Item ${data.itemId} deleted from board ${data.boardId}`);
  });

  // Handle column value updates
  socket.on('column-value-updated', (data: { 
    boardId: string; 
    itemId: string; 
    columnId: string; 
    value: string;
  }) => {
    socket.to(`board:${data.boardId}`).emit('column-value-updated', data);
    console.log(`Column ${data.columnId} updated for item ${data.itemId}`);
  });

  // Handle board updates
  socket.on('board-updated', (data: { boardId: string; updates: Record<string, unknown> }) => {
    io.to(`board:${data.boardId}`).emit('board-updated', data);
    console.log(`Board ${data.boardId} updated`);
  });

  // Handle cursor position for collaborative editing
  socket.on('cursor-move', (data: { boardId: string; position: { x: number; y: number }; userId: string }) => {
    socket.to(`board:${data.boardId}`).emit('cursor-move', {
      ...data,
      socketId: socket.id,
    });
  });

  // Handle typing indicators
  socket.on('typing-start', (data: { boardId: string; itemId: string; userId: string }) => {
    socket.to(`board:${data.boardId}`).emit('typing-start', {
      ...data,
      socketId: socket.id,
    });
  });

  socket.on('typing-stop', (data: { boardId: string; itemId: string; userId: string }) => {
    socket.to(`board:${data.boardId}`).emit('typing-stop', {
      ...data,
      socketId: socket.id,
    });
  });

  // Handle comments
  socket.on('comment-added', (data: { 
    boardId: string; 
    itemId: string; 
    comment: Record<string, unknown>;
  }) => {
    io.to(`board:${data.boardId}`).emit('comment-added', data);
    console.log(`Comment added to item ${data.itemId}`);
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    userRooms.delete(socket.id);
  });
});

// Health check endpoint
setInterval(() => {
  const connectedClients = io.sockets.sockets.size;
  console.log(`Connected clients: ${connectedClients}`);
}, 60000);
