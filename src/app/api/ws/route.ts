/**
 * WebSocket Handler for Real-Time Updates
 * 
 * Provides real-time notifications and activity updates
 * Uses Server-Sent Events (SSE) for compatibility
 */

import { NextRequest } from 'next/server';

// Store active connections
const connections = new Map<string, ReadableStreamDefaultController>();

export async function GET(request: NextRequest) {
  const stream = new ReadableStream({
    start(controller) {
      const connectionId = `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      connections.set(connectionId, controller);
      
      // Send initial connection message
      const encoder = new TextEncoder();
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'connected', connectionId })}\n\n`));
      
      // Send heartbeat every 30 seconds
      const heartbeatInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'heartbeat', timestamp: new Date().toISOString() })}\n\n`));
        } catch {
          clearInterval(heartbeatInterval);
          connections.delete(connectionId);
        }
      }, 30000);
      
      // Cleanup on close
      request.signal.addEventListener('abort', () => {
        clearInterval(heartbeatInterval);
        connections.delete(connectionId);
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

// Broadcast to all connections
export function broadcast(event: string, data: unknown) {
  const encoder = new TextEncoder();
  const message = encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  
  connections.forEach((controller, connectionId) => {
    try {
      controller.enqueue(message);
    } catch {
      connections.delete(connectionId);
    }
  });
}

// POST endpoint for sending events (called by other API routes)
export async function POST(request: NextRequest) {
  try {
    const { event, data } = await request.json();
    broadcast(event, data);
    return Response.json({ success: true });
  } catch {
    return Response.json({ success: false, error: 'Invalid request' }, { status: 400 });
  }
}
