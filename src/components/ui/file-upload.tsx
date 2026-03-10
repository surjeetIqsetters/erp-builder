'use client';

import React, { useState, useCallback, useRef, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Upload, File, FileText, FileImage, FileVideo, FileAudio, FileArchive,
  X, CheckCircle, AlertCircle, Eye, Download, Trash2, FolderOpen,
  CloudUpload, Image, Film, Music, FileSpreadsheet, FileCode,
  ZoomIn, ZoomOut, RotateCw, ChevronLeft, ChevronRight, FileAudio as FileAudioIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

// Types
export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  preview?: string;
  uploadProgress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
  file?: File;
}

export interface FileUploadConfig {
  accept?: string[];
  maxSize?: number; // in MB
  maxFiles?: number;
  multiple?: boolean;
  allowDrop?: boolean;
  showPreview?: boolean;
  uploadEndpoint?: string;
}

// File type icons
const getFileIcon = (type: string) => {
  if (type.startsWith('image/')) return FileImage;
  if (type.startsWith('video/')) return FileVideo;
  if (type.startsWith('audio/')) return FileAudio;
  if (type.includes('pdf')) return FileText;
  if (type.includes('spreadsheet') || type.includes('excel')) return FileSpreadsheet;
  if (type.includes('zip') || type.includes('archive') || type.includes('rar')) return FileArchive;
  if (type.includes('code') || type.includes('javascript') || type.includes('typescript')) return FileCode;
  return File;
};

// Format file size
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Get file type category
const getFileCategory = (type: string): string => {
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio';
  if (type.includes('pdf')) return 'document';
  if (type.includes('spreadsheet') || type.includes('excel')) return 'spreadsheet';
  return 'file';
};

// File Preview Component
function FilePreview({ file, onRemove }: { file: UploadedFile; onRemove: () => void }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  const isAudio = file.type.startsWith('audio/');

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="group relative bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow"
      >
        {/* Preview Area */}
        <div className="aspect-square bg-gray-50 dark:bg-gray-900 relative overflow-hidden">
          {isImage && file.preview ? (
            <img
              src={file.preview}
              alt={file.name}
              className="w-full h-full object-cover"
            />
          ) : isVideo && file.preview ? (
            <video
              src={file.preview}
              className="w-full h-full object-cover"
              muted
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              {file.type.startsWith('image/') ? <FileImage className="h-12 w-12 text-gray-400" /> :
               file.type.startsWith('video/') ? <FileVideo className="h-12 w-12 text-gray-400" /> :
               file.type.startsWith('audio/') ? <FileAudio className="h-12 w-12 text-gray-400" /> :
               file.type.includes('pdf') ? <FileText className="h-12 w-12 text-gray-400" /> :
               file.type.includes('spreadsheet') || file.type.includes('excel') ? <FileSpreadsheet className="h-12 w-12 text-gray-400" /> :
               <File className="h-12 w-12 text-gray-400" />}
            </div>
          )}

          {/* Progress Overlay */}
          {file.status === 'uploading' && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <div className="text-center text-white">
                <div className="w-16 h-16 relative">
                  <svg className="w-full h-full -rotate-90">
                    <circle
                      cx="32"
                      cy="32"
                      r="28"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                      className="text-white/20"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="28"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                      strokeDasharray={175.93}
                      strokeDashoffset={175.93 - (175.93 * file.uploadProgress) / 100}
                      className="text-white transition-all duration-300"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-bold">
                    {file.uploadProgress}%
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Status Badge */}
          <div className="absolute top-2 right-2">
            {file.status === 'completed' && (
              <div className="bg-green-500 rounded-full p-1">
                <CheckCircle className="h-4 w-4 text-white" />
              </div>
            )}
            {file.status === 'error' && (
              <div className="bg-red-500 rounded-full p-1">
                <AlertCircle className="h-4 w-4 text-white" />
              </div>
            )}
          </div>

          {/* Actions Overlay */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
            <div className="flex gap-2">
              {(isImage || isVideo) && (
                <Button size="sm" variant="secondary" onClick={() => setIsModalOpen(true)}>
                  <Eye className="h-4 w-4" />
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => file.preview && window.open(file.preview, '_blank')}>
                <Download className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="destructive" onClick={onRemove}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* File Info */}
        <div className="p-3">
          <p className="text-sm font-medium text-gray-900 dark:text-white truncate" title={file.name}>
            {file.name}
          </p>
          <p className="text-xs text-gray-500 mt-1">{formatFileSize(file.size)}</p>
          {file.status === 'error' && file.error && (
            <p className="text-xs text-red-500 mt-1">{file.error}</p>
          )}
        </div>
      </motion.div>

      {/* Preview Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{file.name}</DialogTitle>
          </DialogHeader>
          <div className="relative bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
            {/* Zoom Controls */}
            <div className="absolute top-2 right-2 z-10 flex gap-1">
              <Button variant="secondary" size="sm" onClick={handleZoomOut}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button variant="secondary" size="sm" onClick={handleZoomIn}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="secondary" size="sm" onClick={handleRotate}>
                <RotateCw className="h-4 w-4" />
              </Button>
            </div>

            {/* Preview Content */}
            <div className="flex items-center justify-center min-h-[400px] max-h-[600px] overflow-auto">
              {isImage && file.preview && (
                <img
                  src={file.preview}
                  alt={file.name}
                  style={{
                    transform: `scale(${zoom}) rotate(${rotation}deg)`,
                    transition: 'transform 0.3s ease',
                  }}
                  className="max-w-full max-h-[600px] object-contain"
                />
              )}
              {isVideo && file.preview && (
                <video
                  src={file.preview}
                  controls
                  className="max-w-full max-h-[600px]"
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Drop Zone Component
function DropZone({ 
  isDragging, 
  config,
  onFileSelect 
}: { 
  isDragging: boolean; 
  config: FileUploadConfig;
  onFileSelect: (files: FileList) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      onClick={() => inputRef.current?.click()}
      className={cn(
        'relative border-2 border-dashed rounded-xl p-8 transition-all cursor-pointer',
        'hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-900/20',
        isDragging 
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 scale-[1.02]' 
          : 'border-gray-300 dark:border-gray-600'
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={config.accept?.join(',')}
        multiple={config.multiple}
        onChange={(e) => e.target.files && onFileSelect(e.target.files)}
        className="hidden"
      />

      <div className="text-center">
        <motion.div
          animate={{ y: isDragging ? -10 : 0 }}
          transition={{ type: 'spring', stiffness: 300 }}
          className="mx-auto w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center mb-4"
        >
          <CloudUpload className="h-8 w-8 text-blue-600 dark:text-blue-400" />
        </motion.div>

        <p className="text-lg font-medium text-gray-900 dark:text-white mb-1">
          {isDragging ? 'Drop files here' : 'Drag & drop files here'}
        </p>
        <p className="text-sm text-gray-500 mb-4">
          or click to browse from your computer
        </p>

        <div className="flex flex-wrap justify-center gap-2">
          {config.accept?.map((type) => (
            <Badge key={type} variant="secondary" className="text-xs">
              {type}
            </Badge>
          ))}
        </div>

        <p className="text-xs text-gray-400 mt-4">
          Max file size: {config.maxSize}MB
          {config.maxFiles && ` • Max files: ${config.maxFiles}`}
        </p>
      </div>
    </div>
  );
}

// Main File Upload Component
interface FileUploadProps {
  config?: FileUploadConfig;
  onUpload?: (files: UploadedFile[]) => void;
  uploadedFiles?: UploadedFile[];
  className?: string;
  title?: string;
  description?: string;
}

export function FileUpload({
  config = {},
  onUpload,
  uploadedFiles: externalFiles,
  className,
  title = 'Upload Files',
  description = 'Drag and drop files or click to browse',
}: FileUploadProps) {
  const defaultConfig: FileUploadConfig = {
    accept: ['image/*', 'video/*', 'audio/*', '.pdf', '.doc', '.docx', '.xls', '.xlsx'],
    maxSize: 10,
    maxFiles: 10,
    multiple: true,
    allowDrop: true,
    showPreview: true,
    ...config,
  };

  const [internalFiles, setInternalFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const dragCounterRef = useRef(0);

  const files = externalFiles || internalFiles;

  // Handle drag events
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current++;
    if (e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current--;
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  // Simulate upload progress
  const startUpload = useCallback((fileId: string) => {
    setInternalFiles(prev => prev.map(f => 
      f.id === fileId ? { ...f, status: 'uploading' } : f
    ));

    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 30;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        setInternalFiles(prev => prev.map(f => 
          f.id === fileId ? { ...f, status: 'completed', uploadProgress: 100 } : f
        ));
      } else {
        setInternalFiles(prev => prev.map(f => 
          f.id === fileId ? { ...f, uploadProgress: Math.round(progress) } : f
        ));
      }
    }, 200);
  }, []);

  // Define processFiles after startUpload
  const processFiles = useCallback((fileList: FileList) => {
    const newFiles: UploadedFile[] = [];
    
    Array.from(fileList).forEach((file) => {
      // Check file size
      if (file.size > (defaultConfig.maxSize || 10) * 1024 * 1024) {
        newFiles.push({
          id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          name: file.name,
          size: file.size,
          type: file.type,
          uploadProgress: 0,
          status: 'error',
          error: `File size exceeds ${defaultConfig.maxSize}MB limit`,
          file,
        });
        return;
      }

      // Create preview for images/videos
      let preview: string | undefined;
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        preview = URL.createObjectURL(file);
      }

      newFiles.push({
        id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: file.name,
        size: file.size,
        type: file.type,
        preview,
        uploadProgress: 0,
        status: 'pending',
        file,
      });
    });

    // Check max files limit
    if (defaultConfig.maxFiles && files.length + newFiles.length > defaultConfig.maxFiles) {
      alert(`Maximum ${defaultConfig.maxFiles} files allowed`);
      return;
    }

    setInternalFiles(prev => [...prev, ...newFiles]);
    
    // Simulate upload
    newFiles.forEach((uploadedFile) => {
      if (uploadedFile.status === 'pending') {
        startUpload(uploadedFile.id);
      }
    });

    onUpload?.([...files, ...newFiles]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultConfig.maxFiles, defaultConfig.maxSize, files.length, onUpload, startUpload]);

  // Handle drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounterRef.current = 0;

    if (e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  }, [processFiles]);

  // Remove file
  const handleRemove = (fileId: string) => {
    setInternalFiles(prev => {
      const file = prev.find(f => f.id === fileId);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter(f => f.id !== fileId);
    });
  };

  // Stats
  const stats = useMemo(() => ({
    total: files.length,
    completed: files.filter(f => f.status === 'completed').length,
    uploading: files.filter(f => f.status === 'uploading').length,
    error: files.filter(f => f.status === 'error').length,
    totalSize: files.reduce((acc, f) => acc + f.size, 0),
  }), [files]);

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-blue-600" />
              {title}
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {files.length > 0 && (
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span>{stats.completed}/{stats.total} uploaded</span>
              <span>{formatFileSize(stats.totalSize)}</span>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Drop Zone */}
        <div
          onDragEnter={defaultConfig.allowDrop ? handleDragEnter : undefined}
          onDragLeave={defaultConfig.allowDrop ? handleDragLeave : undefined}
          onDragOver={defaultConfig.allowDrop ? handleDragOver : undefined}
          onDrop={defaultConfig.allowDrop ? handleDrop : undefined}
        >
          <DropZone
            isDragging={isDragging}
            config={defaultConfig}
            onFileSelect={processFiles}
          />
        </div>

        {/* Upload Progress Bar */}
        {stats.uploading > 0 && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Uploading {stats.uploading} file(s)...</span>
              <span className="font-medium">{stats.completed}/{stats.total}</span>
            </div>
            <Progress value={(stats.completed / stats.total) * 100} className="h-2" />
          </div>
        )}

        {/* Files Grid */}
        {files.length > 0 && (
          <AnimatePresence mode="popLayout">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {files.map((file) => (
                <FilePreview
                  key={file.id}
                  file={file}
                  onRemove={() => handleRemove(file.id)}
                />
              ))}
            </div>
          </AnimatePresence>
        )}

        {/* Upload Stats */}
        {files.length > 0 && (
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex gap-4">
              <div className="flex items-center gap-1 text-sm text-green-600">
                <CheckCircle className="h-4 w-4" />
                {stats.completed} completed
              </div>
              {stats.error > 0 && (
                <div className="flex items-center gap-1 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4" />
                  {stats.error} failed
                </div>
              )}
            </div>
            {stats.completed === stats.total && stats.total > 0 && (
              <Button variant="outline" size="sm">
                <CheckCircle className="h-4 w-4 mr-2" />
                All uploads complete
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default FileUpload;
