#!/bin/bash

# ERP Application Start Script
# Starts frontend, backend API, and database

set -e

echo "🚀 Starting ERP Application..."
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if database exists, if not create it
if [ ! -f "prisma/erp.db" ]; then
    echo -e "${YELLOW}📦 Database not found. Creating...${NC}"
    bun run db:push
    echo -e "${GREEN}✅ Database created${NC}"
fi

# Cleanup function
cleanup() {
    echo ""
    echo -e "${YELLOW}🛑 Stopping all services...${NC}"
    if [ ! -z "$NEXT_PID" ]; then
        kill $NEXT_PID 2>/dev/null || true
    fi
    echo -e "${GREEN}✅ All services stopped${NC}"
    exit 0
}

# Trap exit signals
trap cleanup SIGINT SIGTERM

# Start Next.js with Webpack (fix for Next.js 16)
echo -e "${GREEN}🌐 Starting Next.js (Frontend + API)...${NC}"
bunx next dev --webpack -p 3000 &
NEXT_PID=$!

# Wait until server is actually up (max 15s)
echo "⏳ Waiting for server to start..."
for i in {1..15}; do
    if curl -s http://localhost:3000 > /dev/null; then
        break
    fi
    sleep 1
done

# Check if server is running
if kill -0 $NEXT_PID 2>/dev/null; then
    echo ""
    echo -e "${GREEN}🎉 ERP Application is running!${NC}"
    echo ""
    echo "   Frontend:    http://localhost:3000"
    echo "   API:         http://localhost:3000/api"
    echo "   Database:    prisma/erp.db (SQLite)"
    echo ""
    echo -e "${YELLOW}Press Ctrl+C to stop${NC}"

    # Keep script alive
    wait $NEXT_PID
else
    echo -e "${RED}❌ Failed to start server${NC}"
    exit 1
fi