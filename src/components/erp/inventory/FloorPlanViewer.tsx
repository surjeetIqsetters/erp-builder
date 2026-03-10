'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Slider } from '@/components/ui/slider';
import { 
  ZoomIn, ZoomOut, Maximize2, RotateCcw, Move, Grid3X3, Layers,
  Bed, Bath, Utensils, Car, Sofa, Monitor, Wind, Sun, Compass,
  Ruler, Maximize, Info, Eye, EyeOff, Printer, Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

// Types
interface Room {
  id: string;
  name: string;
  type: 'bedroom' | 'bathroom' | 'kitchen' | 'living' | 'dining' | 'balcony' | 'utility';
  x: number;
  y: number;
  width: number;
  height: number;
  dimension: string;
  color: string;
}

interface FloorPlanConfig {
  type: string;
  label: string;
  totalArea: number;
  rooms: Room[];
}

// Floor Plan Configurations
const FLOOR_PLANS: Record<string, FloorPlanConfig> = {
  '2BHK': {
    type: '2BHK',
    label: '2 BHK',
    totalArea: 1200,
    rooms: [
      { id: 'lr', name: 'Living Room', type: 'living', x: 10, y: 10, width: 180, height: 140, dimension: "14' x 12'", color: '#E0F2FE' },
      { id: 'd', name: 'Dining', type: 'dining', x: 200, y: 10, width: 100, height: 80, dimension: "10' x 8'", color: '#FEF3C7' },
      { id: 'k', name: 'Kitchen', type: 'kitchen', x: 200, y: 100, width: 100, height: 90, dimension: "10' x 9'", color: '#DCFCE7' },
      { id: 'mb', name: 'Master Bedroom', type: 'bedroom', x: 10, y: 160, width: 150, height: 130, dimension: "14' x 11'", color: '#DBEAFE' },
      { id: 'b2', name: 'Bedroom 2', type: 'bedroom', x: 170, y: 200, width: 130, height: 110, dimension: "12' x 10'", color: '#DBEAFE' },
      { id: 'bt1', name: 'Bathroom 1', type: 'bathroom', x: 170, y: 160, width: 60, height: 50, dimension: "6' x 5'", color: '#E0E7FF' },
      { id: 'bt2', name: 'Bathroom 2', type: 'bathroom', x: 310, y: 200, width: 50, height: 60, dimension: "5' x 6'", color: '#E0E7FF' },
      { id: 'bl', name: 'Balcony', type: 'balcony', x: 310, y: 270, width: 50, height: 40, dimension: "5' x 4'", color: '#FCE7F3' },
      { id: 'ut', name: 'Utility', type: 'utility', x: 10, y: 300, width: 80, height: 40, dimension: "8' x 4'", color: '#F3E8FF' },
    ],
  },
  '3BHK': {
    type: '3BHK',
    label: '3 BHK',
    totalArea: 1650,
    rooms: [
      { id: 'lr', name: 'Living Room', type: 'living', x: 10, y: 10, width: 200, height: 140, dimension: "16' x 12'", color: '#E0F2FE' },
      { id: 'd', name: 'Dining', type: 'dining', x: 220, y: 10, width: 100, height: 90, dimension: "10' x 9'", color: '#FEF3C7' },
      { id: 'k', name: 'Kitchen', type: 'kitchen', x: 220, y: 110, width: 100, height: 80, dimension: "10' x 8'", color: '#DCFCE7' },
      { id: 'mb', name: 'Master Bedroom', type: 'bedroom', x: 10, y: 160, width: 160, height: 120, dimension: "14' x 11'", color: '#DBEAFE' },
      { id: 'mba', name: 'Master Bath', type: 'bathroom', x: 180, y: 160, width: 60, height: 60, dimension: "6' x 6'", color: '#E0E7FF' },
      { id: 'b2', name: 'Bedroom 2', type: 'bedroom', x: 10, y: 290, width: 120, height: 100, dimension: "12' x 10'", color: '#DBEAFE' },
      { id: 'b3', name: 'Bedroom 3', type: 'bedroom', x: 140, y: 290, width: 120, height: 100, dimension: "12' x 10'", color: '#DBEAFE' },
      { id: 'bt2', name: 'Bathroom 2', type: 'bathroom', x: 270, y: 200, width: 50, height: 50, dimension: "5' x 5'", color: '#E0E7FF' },
      { id: 'bt3', name: 'Bathroom 3', type: 'bathroom', x: 270, y: 260, width: 50, height: 50, dimension: "5' x 5'", color: '#E0E7FF' },
      { id: 'bl1', name: 'Balcony 1', type: 'balcony', x: 270, y: 320, width: 50, height: 70, dimension: "5' x 7'", color: '#FCE7F3' },
      { id: 'bl2', name: 'Balcony 2', type: 'balcony', x: 330, y: 10, width: 40, height: 90, dimension: "4' x 9'", color: '#FCE7F3' },
      { id: 'ut', name: 'Utility', type: 'utility', x: 330, y: 110, width: 40, height: 80, dimension: "4' x 8'", color: '#F3E8FF' },
    ],
  },
  '4BHK': {
    type: '4BHK',
    label: '4 BHK',
    totalArea: 2200,
    rooms: [
      { id: 'lr', name: 'Living Room', type: 'living', x: 10, y: 10, width: 220, height: 150, dimension: "18' x 13'", color: '#E0F2FE' },
      { id: 'd', name: 'Dining', type: 'dining', x: 240, y: 10, width: 110, height: 80, dimension: "11' x 8'", color: '#FEF3C7' },
      { id: 'f', name: 'Family Room', type: 'living', x: 240, y: 100, width: 110, height: 70, dimension: "11' x 7'", color: '#E0F2FE' },
      { id: 'k', name: 'Kitchen', type: 'kitchen', x: 360, y: 10, width: 90, height: 90, dimension: "9' x 9'", color: '#DCFCE7' },
      { id: 'ut', name: 'Utility', type: 'utility', x: 360, y: 110, width: 90, height: 60, dimension: "9' x 6'", color: '#F3E8FF' },
      { id: 'mb', name: 'Master Bedroom', type: 'bedroom', x: 10, y: 170, width: 180, height: 130, dimension: "16' x 12'", color: '#DBEAFE' },
      { id: 'mba', name: 'Master Bath', type: 'bathroom', x: 200, y: 170, width: 70, height: 70, dimension: "7' x 7'", color: '#E0E7FF' },
      { id: 'b2', name: 'Bedroom 2', type: 'bedroom', x: 10, y: 310, width: 130, height: 110, dimension: "13' x 11'", color: '#DBEAFE' },
      { id: 'b3', name: 'Bedroom 3', type: 'bedroom', x: 150, y: 310, width: 130, height: 110, dimension: "13' x 11'", color: '#DBEAFE' },
      { id: 'b4', name: 'Bedroom 4', type: 'bedroom', x: 290, y: 180, width: 130, height: 110, dimension: "13' x 11'", color: '#DBEAFE' },
      { id: 'bt2', name: 'Bathroom 2', type: 'bathroom', x: 280, y: 310, width: 55, height: 55, dimension: "5.5' x 5.5'", color: '#E0E7FF' },
      { id: 'bt3', name: 'Bathroom 3', type: 'bathroom', x: 345, y: 310, width: 55, height: 55, dimension: "5.5' x 5.5'", color: '#E0E7FF' },
      { id: 'bt4', name: 'Bathroom 4', type: 'bathroom', x: 430, y: 180, width: 55, height: 55, dimension: "5.5' x 5.5'", color: '#E0E7FF' },
      { id: 'bl1', name: 'Balcony', type: 'balcony', x: 430, y: 245, width: 55, height: 120, dimension: "5.5' x 12'", color: '#FCE7F3' },
      { id: 'st', name: 'Store', type: 'utility', x: 280, y: 365, width: 50, height: 55, dimension: "5' x 5.5'", color: '#F3E8FF' },
    ],
  },
};

// Room Icon Component
const RoomIcon = ({ type }: { type: Room['type'] }) => {
  switch (type) {
    case 'bedroom': return <Bed className="h-4 w-4" />;
    case 'bathroom': return <Bath className="h-4 w-4" />;
    case 'kitchen': return <Utensils className="h-4 w-4" />;
    case 'living': return <Sofa className="h-4 w-4" />;
    case 'dining': return <Utensils className="h-4 w-4" />;
    case 'balcony': return <Sun className="h-4 w-4" />;
    case 'utility': return <Wind className="h-4 w-4" />;
    default: return null;
  }
};

// Floor Plan Room Component
const FloorPlanRoom = ({ 
  room, 
  scale, 
  isSelected, 
  onSelect,
  showDimensions 
}: { 
  room: Room; 
  scale: number;
  isSelected: boolean;
  onSelect: () => void;
  showDimensions: boolean;
}) => {
  return (
    <g onClick={onSelect} style={{ cursor: 'pointer' }}>
      <motion.rect
        x={room.x * scale}
        y={room.y * scale}
        width={room.width * scale}
        height={room.height * scale}
        fill={room.color}
        stroke={isSelected ? '#3B82F6' : '#94A3B8'}
        strokeWidth={isSelected ? 3 : 1}
        rx={4}
        whileHover={{ opacity: 0.8 }}
        transition={{ duration: 0.15 }}
        style={{ filter: isSelected ? 'drop-shadow(0 4px 6px rgba(59, 130, 246, 0.3))' : 'none' }}
      />
      {/* Room Name */}
      <text
        x={(room.x + room.width / 2) * scale}
        y={(room.y + room.height / 2 - 8) * scale}
        textAnchor="middle"
        fontSize={Math.max(10, 11 * scale)}
        fontWeight="600"
        fill="#1F2937"
        className="select-none"
      >
        {room.name}
      </text>
      {/* Dimension */}
      {showDimensions && (
        <text
          x={(room.x + room.width / 2) * scale}
          y={(room.y + room.height / 2 + 8) * scale}
          textAnchor="middle"
          fontSize={Math.max(8, 9 * scale)}
          fill="#6B7280"
          className="select-none"
        >
          {room.dimension}
        </text>
      )}
      {/* Room Icon */}
      <g transform={`translate(${(room.x + 8) * scale}, ${(room.y + 8) * scale})`}>
        <foreignObject width={16 * scale} height={16 * scale}>
          <div className="text-gray-600">
            <RoomIcon type={room.type} />
          </div>
        </foreignObject>
      </g>
    </g>
  );
};

// Main Floor Plan Viewer Component
interface FloorPlanViewerProps {
  configuration?: string;
  unitNumber?: string;
  facing?: string;
  onRoomSelect?: (room: Room | null) => void;
}

export function FloorPlanViewer({ 
  configuration = '3BHK', 
  unitNumber = 'A-404',
  facing = 'East',
  onRoomSelect 
}: FloorPlanViewerProps) {
  const [selectedConfig, setSelectedConfig] = useState(configuration);
  const [zoom, setZoom] = useState(1);
  const [showDimensions, setShowDimensions] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const currentPlan = FLOOR_PLANS[selectedConfig] || FLOOR_PLANS['3BHK'];

  const handleRoomSelect = (room: Room) => {
    setSelectedRoom(room);
    onRoomSelect?.(room);
  };

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 2));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 0.5));
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedRoom(null);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => setIsDragging(false);

  // Calculate total SVG dimensions
  const maxRoom = currentPlan.rooms.reduce((max, room) => ({
    maxX: Math.max(max.maxX, room.x + room.width),
    maxY: Math.max(max.maxY, room.y + room.height),
  }), { maxX: 0, maxY: 0 });

  const svgWidth = maxRoom.maxX + 40;
  const svgHeight = maxRoom.maxY + 40;

  // Room stats
  const roomStats = useMemo(() => {
    const stats: Record<string, number> = {};
    currentPlan.rooms.forEach(room => {
      stats[room.type] = (stats[room.type] || 0) + 1;
    });
    return stats;
  }, [currentPlan]);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-blue-600" />
              Floor Plan - {unitNumber}
            </CardTitle>
            <CardDescription>{currentPlan.label} • {currentPlan.totalArea} sq.ft • {facing} Facing</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select value={selectedConfig} onValueChange={setSelectedConfig}>
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.keys(FLOOR_PLANS).map(type => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-4 py-2 border-b bg-gray-50 dark:bg-gray-800">
          <div className="flex items-center gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={handleZoomOut} disabled={zoom <= 0.5}>
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom Out</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={handleZoomIn} disabled={zoom >= 2}>
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom In</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={handleReset}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reset View</TooltipContent>
              </Tooltip>
              <Separator orientation="vertical" className="h-8 mx-2" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={showDimensions ? 'default' : 'outline'}
                    size="icon"
                    onClick={() => setShowDimensions(!showDimensions)}
                  >
                    <Ruler className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Toggle Dimensions</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={showGrid ? 'default' : 'outline'}
                    size="icon"
                    onClick={() => setShowGrid(!showGrid)}
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Toggle Grid</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">Zoom: {Math.round(zoom * 100)}%</span>
            <Button variant="outline" size="sm" className="gap-2">
              <Printer className="h-4 w-4" />
              Print
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Floor Plan Canvas */}
        <div 
          className="relative overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800"
          style={{ height: '450px', cursor: isDragging ? 'grabbing' : 'grab' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <motion.svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center',
            }}
            className="transition-transform"
          >
            {/* Grid Pattern */}
            {showGrid && (
              <defs>
                <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E5E7EB" strokeWidth="0.5" />
                </pattern>
              </defs>
            )}
            {showGrid && <rect width="100%" height="100%" fill="url(#grid)" />}

            {/* Compass */}
            <g transform={`translate(${svgWidth - 40}, 20)`}>
              <circle cx="0" cy="0" r="18" fill="white" stroke="#D1D5DB" strokeWidth="1" />
              <text x="0" y="-6" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#EF4444">N</text>
              <text x="0" y="12" textAnchor="middle" fontSize="8" fill="#6B7280">S</text>
              <text x="-10" y="4" textAnchor="middle" fontSize="8" fill="#6B7280">W</text>
              <text x="10" y="4" textAnchor="middle" fontSize="8" fill="#6B7280">E</text>
            </g>

            {/* Outer Wall */}
            <rect
              x={5}
              y={5}
              width={svgWidth - 10}
              height={svgHeight - 10}
              fill="none"
              stroke="#374151"
              strokeWidth={4}
              rx={2}
            />

            {/* Rooms */}
            <AnimatePresence>
              {currentPlan.rooms.map((room) => (
                <FloorPlanRoom
                  key={room.id}
                  room={room}
                  scale={1}
                  isSelected={selectedRoom?.id === room.id}
                  onSelect={() => handleRoomSelect(room)}
                  showDimensions={showDimensions}
                />
              ))}
            </AnimatePresence>
          </motion.svg>

          {/* Legend */}
          <div className="absolute bottom-4 left-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-3">
            <p className="text-xs font-semibold text-gray-500 mb-2">Room Types</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { type: 'bedroom', label: 'Bedroom', color: '#DBEAFE' },
                { type: 'bathroom', label: 'Bathroom', color: '#E0E7FF' },
                { type: 'kitchen', label: 'Kitchen', color: '#DCFCE7' },
                { type: 'living', label: 'Living', color: '#E0F2FE' },
                { type: 'dining', label: 'Dining', color: '#FEF3C7' },
                { type: 'balcony', label: 'Balcony', color: '#FCE7F3' },
              ].map(item => (
                <div key={item.type} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: item.color }} />
                  <span className="text-gray-600 dark:text-gray-300">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Room Details Panel */}
        {selectedRoom && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t bg-blue-50 dark:bg-blue-900/20 px-4 py-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-white dark:bg-gray-800 rounded-lg">
                  <RoomIcon type={selectedRoom.type} />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{selectedRoom.name}</p>
                  <p className="text-sm text-gray-500">{selectedRoom.dimension}</p>
                </div>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <span className="text-gray-500">Area: </span>
                  <span className="font-medium">
                    {Math.round(selectedRoom.width * selectedRoom.height / 100)} sq.ft
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Type: </span>
                  <span className="font-medium capitalize">{selectedRoom.type}</span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedRoom(null)}>
                  <EyeOff className="h-4 w-4 mr-2" />
                  Hide
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Quick Stats */}
        <div className="border-t px-4 py-3 bg-gray-50 dark:bg-gray-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              {[
                { label: 'Bedrooms', count: roomStats.bedroom || 0, icon: Bed },
                { label: 'Bathrooms', count: roomStats.bathroom || 0, icon: Bath },
                { label: 'Balconies', count: roomStats.balcony || 0, icon: Sun },
              ].map(stat => (
                <div key={stat.label} className="flex items-center gap-2 text-sm">
                  <stat.icon className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-500">{stat.label}:</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{stat.count}</span>
                </div>
              ))}
            </div>
            <div className="text-sm text-gray-500">
              Total Area: <span className="font-semibold text-gray-900 dark:text-white">{currentPlan.totalArea} sq.ft</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default FloorPlanViewer;
