'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  Download,
  Columns,
  MoreHorizontal,
  Loader2,
  Eye,
  Edit,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Types
export type ColumnType = 'text' | 'number' | 'date' | 'datetime' | 'currency' | 'status' | 'badge' | 'boolean' | 'custom';

export interface StatusConfig {
  label: string;
  color: string;
  variant?: 'default' | 'secondary' | 'destructive' | 'outline';
}

export interface FilterOption {
  label: string;
  value: string;
}

export interface ColumnDef<T> {
  id: string;
  header: string;
  accessor: keyof T | ((row: T) => unknown);
  type?: ColumnType;
  sortable?: boolean;
  filterable?: boolean;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  align?: 'left' | 'center' | 'right';
  sticky?: 'left' | 'right';
  statusConfig?: Record<string, StatusConfig>;
  filterOptions?: FilterOption[];
  cell?: (value: unknown, row: T) => React.ReactNode;
  format?: string;
  hidden?: boolean;
}

export interface TableAction<T> {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onClick: (row: T) => void;
  variant?: 'default' | 'destructive';
  show?: (row: T) => boolean;
  disabled?: (row: T) => boolean;
}

export interface TableConfig {
  enableSearch?: boolean;
  enableFilter?: boolean;
  enableSort?: boolean;
  enablePagination?: boolean;
  enableSelection?: boolean;
  enableColumnToggle?: boolean;
  enableExport?: boolean;
  enableRowActions?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  stickyHeader?: boolean;
  emptyMessage?: string;
  loadingRows?: number;
}

interface UniversalTableProps<T extends { id: string }> {
  data: T[];
  columns: ColumnDef<T>[];
  actions?: TableAction<T>[];
  loading?: boolean;
  config?: TableConfig;
  selectedRows?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
  onRowClick?: (row: T) => void;
  onRowDoubleClick?: (row: T) => void;
  searchPlaceholder?: string;
  exportFilename?: string;
  className?: string;
}

// Default configuration
const DEFAULT_CONFIG: TableConfig = {
  enableSearch: true,
  enableFilter: true,
  enableSort: true,
  enablePagination: true,
  enableSelection: false,
  enableColumnToggle: true,
  enableExport: true,
  enableRowActions: true,
  pageSize: 10,
  pageSizeOptions: [10, 20, 50, 100],
  stickyHeader: false,
  emptyMessage: 'No data available',
  loadingRows: 5,
};

// Format helpers
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0);
};

const formatDate = (value: string | Date, format?: string): string => {
  const date = new Date(value);
  if (isNaN(date.getTime())) return '-';
  
  if (format === 'datetime') {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }
  
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

export function UniversalTable<T extends { id: string }>({
  data,
  columns,
  actions = [],
  loading = false,
  config: userConfig,
  selectedRows = [],
  onSelectionChange,
  onRowClick,
  onRowDoubleClick,
  searchPlaceholder = 'Search...',
  exportFilename = 'export',
  className,
}: UniversalTableProps<T>) {
  const config = { ...DEFAULT_CONFIG, ...userConfig };
  
  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(config.pageSize || 10);
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>(
    Object.fromEntries(columns.map(col => [col.id, !col.hidden]))
  );
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
  
  // Get visible columns
  const visibleColumns = useMemo(() => {
    return columns.filter(col => columnVisibility[col.id] !== false);
  }, [columns, columnVisibility]);
  
  // Get cell value
  const getCellValue = useCallback((row: T, column: ColumnDef<T>): unknown => {
    if (typeof column.accessor === 'function') {
      return column.accessor(row);
    }
    return row[column.accessor as keyof T];
  }, []);
  
  // Render cell content
  const renderCellContent = useCallback((row: T, column: ColumnDef<T>) => {
    const value = getCellValue(row, column);
    
    if (column.cell) {
      return column.cell(value, row);
    }
    
    if (value === null || value === undefined) {
      return '-';
    }
    
    switch (column.type) {
      case 'currency':
        return formatCurrency(Number(value));
      
      case 'date':
        return formatDate(String(value), 'date');
      
      case 'datetime':
        return formatDate(String(value), 'datetime');
      
      case 'status':
        if (column.statusConfig) {
          const statusConfig = column.statusConfig[String(value)];
          if (statusConfig) {
            return (
              <Badge variant={statusConfig.variant || 'outline'} className={statusConfig.color}>
                {statusConfig.label}
              </Badge>
            );
          }
        }
        return (
          <Badge variant="outline">
            {String(value)}
          </Badge>
        );
      
      case 'badge':
        return (
          <Badge variant="secondary">
            {String(value)}
          </Badge>
        );
      
      case 'boolean':
        return value ? (
          <Badge variant="outline" className="bg-green-100 text-green-800">Yes</Badge>
        ) : (
          <Badge variant="outline" className="bg-gray-100 text-gray-800">No</Badge>
        );
      
      case 'number':
        return new Intl.NumberFormat('en-IN').format(Number(value));
      
      default:
        return String(value);
    }
  }, [getCellValue]);
  
  // Filter and sort data
  const processedData = useMemo(() => {
    let result = [...data];
    
    // Apply search filter
    if (searchQuery && config.enableSearch) {
      const query = searchQuery.toLowerCase();
      result = result.filter(row => {
        return columns.some(col => {
          const value = getCellValue(row, col);
          return String(value).toLowerCase().includes(query);
        });
      });
    }
    
    // Apply column filters
    if (config.enableFilter) {
      Object.entries(columnFilters).forEach(([columnId, filterValue]) => {
        if (filterValue && filterValue !== 'all') {
          const column = columns.find(c => c.id === columnId);
          if (column) {
            result = result.filter(row => {
              const cellValue = getCellValue(row, column);
              return String(cellValue) === filterValue;
            });
          }
        }
      });
    }
    
    // Apply sorting
    if (sortColumn && config.enableSort) {
      const column = columns.find(c => c.id === sortColumn);
      if (column) {
        result.sort((a, b) => {
          const aVal = getCellValue(a, column);
          const bVal = getCellValue(b, column);
          
          let comparison = 0;
          if (aVal < bVal) comparison = -1;
          if (aVal > bVal) comparison = 1;
          
          return sortDirection === 'desc' ? -comparison : comparison;
        });
      }
    }
    
    return result;
  }, [data, searchQuery, columnFilters, sortColumn, sortDirection, columns, config, getCellValue]);
  
  // Paginate data
  const paginatedData = useMemo(() => {
    if (!config.enablePagination) return processedData;
    
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    return processedData.slice(start, end);
  }, [processedData, currentPage, pageSize, config.enablePagination]);
  
  // Total pages
  const totalPages = Math.ceil(processedData.length / pageSize);
  
  // Handle sort
  const handleSort = (columnId: string) => {
    if (!config.enableSort) return;
    
    if (sortColumn === columnId) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(columnId);
      setSortDirection('asc');
    }
  };
  
  // Handle select all
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      onSelectionChange?.(paginatedData.map(row => row.id));
    } else {
      onSelectionChange?.([]);
    }
  };
  
  // Handle select row
  const handleSelectRow = (rowId: string, checked: boolean) => {
    if (checked) {
      onSelectionChange?.([...selectedRows, rowId]);
    } else {
      onSelectionChange?.(selectedRows.filter(id => id !== rowId));
    }
  };
  
  // Export to CSV
  const handleExport = () => {
    const headers = visibleColumns.map(col => col.header).join(',');
    const rows = processedData.map(row => {
      return visibleColumns.map(col => {
        const value = getCellValue(row, col);
        const stringValue = String(value ?? '').replace(/"/g, '""');
        return `"${stringValue}"`;
      }).join(',');
    }).join('\n');
    
    const csv = `${headers}\n${rows}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${exportFilename}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  
  // Loading skeleton
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-10 w-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          <div className="flex gap-2">
            <div className="h-10 w-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
            <div className="h-10 w-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          </div>
        </div>
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                {config.enableSelection && (
                  <TableHead className="w-12">
                    <div className="h-4 w-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                  </TableHead>
                )}
                {visibleColumns.map(col => (
                  <TableHead key={col.id} style={{ width: col.width }}>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                  </TableHead>
                ))}
                {config.enableRowActions && actions.length > 0 && (
                  <TableHead className="w-12" />
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: config.loadingRows }).map((_, i) => (
                <TableRow key={i}>
                  {config.enableSelection && (
                    <TableCell>
                      <div className="h-4 w-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                    </TableCell>
                  )}
                  {visibleColumns.map(col => (
                    <TableCell key={col.id}>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                    </TableCell>
                  ))}
                  {config.enableRowActions && actions.length > 0 && (
                    <TableCell>
                      <div className="h-4 w-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }
  
  return (
    <div className={cn("space-y-4", className)}>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Search */}
        {config.enableSearch && (
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-9"
            />
          </div>
        )}
        
        {/* Actions */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Column Toggle */}
          {config.enableColumnToggle && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Columns className="h-4 w-4 mr-2" />
                  Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Toggle Columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {columns.map(col => (
                  <DropdownMenuItem
                    key={col.id}
                    onClick={(e) => {
                      e.preventDefault();
                      setColumnVisibility(prev => ({
                        ...prev,
                        [col.id]: !prev[col.id],
                      }));
                    }}
                  >
                    <Checkbox
                      checked={columnVisibility[col.id] !== false}
                      className="mr-2"
                    />
                    {col.header}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          
          {/* Export */}
          {config.enableExport && (
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          )}
          
          {/* Bulk Actions (when selection enabled) */}
          {config.enableSelection && selectedRows.length > 0 && (
            <Badge variant="secondary" className="px-3 py-1">
              {selectedRows.length} selected
            </Badge>
          )}
        </div>
      </div>
      
      {/* Column Filters */}
      {config.enableFilter && columns.some(c => c.filterable) && (
        <div className="flex flex-wrap gap-2">
          {columns
            .filter(c => c.filterable && c.filterOptions)
            .map(col => (
              <Select
                key={col.id}
                value={columnFilters[col.id] || 'all'}
                onValueChange={(value) => {
                  setColumnFilters(prev => ({
                    ...prev,
                    [col.id]: value,
                  }));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder={col.header} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All {col.header}</SelectItem>
                  {col.filterOptions?.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ))}
        </div>
      )}
      
      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <div className={cn("overflow-x-auto", config.stickyHeader && "max-h-[600px] overflow-y-auto")}>
          <Table>
            <TableHeader className={cn(config.stickyHeader && "sticky top-0 bg-white dark:bg-gray-950 z-10")}>
              <TableRow>
                {/* Selection Checkbox */}
                {config.enableSelection && (
                  <TableHead className="w-12 sticky left-0 bg-white dark:bg-gray-950">
                    <Checkbox
                      checked={
                        paginatedData.length > 0 &&
                        paginatedData.every(row => selectedRows.includes(row.id))
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                )}
                
                {/* Columns */}
                {visibleColumns.map(col => (
                  <TableHead
                    key={col.id}
                    style={{
                      width: col.width,
                      minWidth: col.minWidth,
                      maxWidth: col.maxWidth,
                    }}
                    className={cn(
                      col.sortable && 'cursor-pointer select-none hover:bg-gray-50 dark:hover:bg-gray-800',
                      col.sticky === 'left' && 'sticky left-0 bg-white dark:bg-gray-950',
                      col.sticky === 'right' && 'sticky right-0 bg-white dark:bg-gray-950',
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right'
                    )}
                    onClick={() => col.sortable && handleSort(col.id)}
                  >
                    <div className={cn(
                      "flex items-center gap-1",
                      col.align === 'center' && 'justify-center',
                      col.align === 'right' && 'justify-end'
                    )}>
                      <span>{col.header}</span>
                      {col.sortable && (
                        <span className="ml-auto">
                          {sortColumn === col.id ? (
                            sortDirection === 'asc' ? (
                              <ArrowUp className="h-4 w-4" />
                            ) : (
                              <ArrowDown className="h-4 w-4" />
                            )
                          ) : (
                            <ArrowUpDown className="h-4 w-4 opacity-50" />
                          )}
                        </span>
                      )}
                    </div>
                  </TableHead>
                ))}
                
                {/* Row Actions */}
                {config.enableRowActions && actions.length > 0 && (
                  <TableHead className="w-12 sticky right-0 bg-white dark:bg-gray-950" />
                )}
              </TableRow>
            </TableHeader>
            
            <TableBody>
              {paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={
                      visibleColumns.length +
                      (config.enableSelection ? 1 : 0) +
                      (config.enableRowActions && actions.length > 0 ? 1 : 0)
                    }
                    className="h-32 text-center text-gray-500"
                  >
                    {config.emptyMessage}
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map(row => (
                  <TableRow
                    key={row.id}
                    className={cn(
                      "hover:bg-gray-50 dark:hover:bg-gray-800/50",
                      onRowClick && "cursor-pointer",
                      selectedRows.includes(row.id) && "bg-blue-50 dark:bg-blue-900/20"
                    )}
                    onClick={() => onRowClick?.(row)}
                    onDoubleClick={() => onRowDoubleClick?.(row)}
                  >
                    {/* Selection Checkbox */}
                    {config.enableSelection && (
                      <TableCell
                        className="sticky left-0 bg-inherit"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={selectedRows.includes(row.id)}
                          onCheckedChange={(checked) =>
                            handleSelectRow(row.id, checked as boolean)
                          }
                        />
                      </TableCell>
                    )}
                    
                    {/* Cells */}
                    {visibleColumns.map(col => (
                      <TableCell
                        key={col.id}
                        className={cn(
                          col.align === 'center' && 'text-center',
                          col.align === 'right' && 'text-right'
                        )}
                      >
                        {renderCellContent(row, col)}
                      </TableCell>
                    ))}
                    
                    {/* Row Actions */}
                    {config.enableRowActions && actions.length > 0 && (
                      <TableCell
                        className="sticky right-0 bg-inherit"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {actions.map(action => {
                              const isVisible = action.show ? action.show(row) : true;
                              const isDisabled = action.disabled ? action.disabled(row) : false;
                              
                              if (!isVisible) return null;
                              
                              return (
                                <DropdownMenuItem
                                  key={action.id}
                                  onClick={() => action.onClick(row)}
                                  disabled={isDisabled}
                                  className={cn(
                                    action.variant === 'destructive' &&
                                      'text-red-600 focus:text-red-600'
                                  )}
                                >
                                  {action.icon}
                                  {action.label}
                                </DropdownMenuItem>
                              );
                            })}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      
      {/* Pagination */}
      {config.enablePagination && processedData.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => {
                setPageSize(Number(value));
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-[70px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {config.pageSizeOptions?.map(size => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center gap-6">
            <span>
              Showing {((currentPage - 1) * pageSize) + 1} to{' '}
              {Math.min(currentPage * pageSize, processedData.length)} of{' '}
              {processedData.length} entries
            </span>
            
            <div className="flex items-center gap-1">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setCurrentPage(1)}
                      disabled={currentPage === 1}
                    >
                      <ChevronsLeft className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>First page</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Previous page</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <span className="px-3">
                Page {currentPage} of {totalPages || 1}
              </span>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage >= totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Next page</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setCurrentPage(totalPages || 1)}
                      disabled={currentPage >= totalPages}
                    >
                      <ChevronsRight className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Last page</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UniversalTable;
