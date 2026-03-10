/**
 * ============================================
 * ADVANCED CRUD TABLE COMPONENT
 * ============================================
 */

'use client';

import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { 
  CRUDSchema, TableColumn, RowAction, BulkAction, FilterDefinition, 
  SelectOption, TableState, ApiResponse 
} from './types';
import { format } from 'date-fns';
import {
  Search, MoreHorizontal, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  ArrowUpDown, ArrowUp, ArrowDown, Filter, X, Download, Upload, Trash2,
  Edit, Eye, Copy, RefreshCw, Check, CalendarIcon, SlidersHorizontal, Columns,
  GripVertical, Plus, Minus
} from 'lucide-react';

// ============================================
// TABLE CONTEXT
// ============================================

interface TableContextValue extends TableState {
  schema: CRUDSchema;
  fetchData: (params?: Partial<TableState>) => Promise<void>;
  setSelectedRows: (rows: string[]) => void;
  toggleRowSelection: (id: string) => void;
  toggleAllRows: () => void;
  setSorting: (field: string, direction: 'asc' | 'desc') => void;
  setFilters: (filters: Record<string, unknown>) => void;
  setSearch: (search: string) => void;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  refresh: () => Promise<void>;
}

const TableContext = React.createContext<TableContextValue | null>(null);

function useTableContext() {
  const context = React.useContext(TableContext);
  if (!context) {
    throw new Error('useTableContext must be used within a TableProvider');
  }
  return context;
}

// ============================================
// TABLE PROVIDER
// ============================================

interface TableProviderProps {
  children: React.ReactNode;
  schema: CRUDSchema;
  state: TableState;
  fetchData: (params?: Partial<TableState>) => Promise<void>;
  setSelectedRows: (rows: string[]) => void;
  toggleRowSelection: (id: string) => void;
  toggleAllRows: () => void;
  setSorting: (field: string, direction: 'asc' | 'desc') => void;
  setFilters: (filters: Record<string, unknown>) => void;
  setSearch: (search: string) => void;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  refresh: () => Promise<void>;
}

function TableProvider({ 
  children, 
  schema, 
  state, 
  fetchData, 
  setSelectedRows, 
  toggleRowSelection, 
  toggleAllRows, 
  setSorting, 
  setFilters, 
  setSearch, 
  setPage, 
  setPageSize, 
  refresh 
}: TableProviderProps) {
  const contextValue = useMemo(() => ({
    ...state,
    schema,
    fetchData,
    setSelectedRows,
    toggleRowSelection,
    toggleAllRows,
    setSorting,
    setFilters,
    setSearch,
    setPage,
    setPageSize,
    refresh,
  }), [state, schema, fetchData, setSelectedRows, toggleRowSelection, toggleAllRows, setSorting, setFilters, setSearch, setPage, setPageSize, refresh]);

  return (
    <TableContext.Provider value={contextValue}>
      {children}
    </TableContext.Provider>
  );
}

// ============================================
// CELL RENDERERS
// ============================================

interface CellRendererProps {
  column: TableColumn;
  value: unknown;
  row: Record<string, unknown>;
}

function CellRenderer({ column, value, row }: CellRendererProps) {
  // Custom render function
  if (column.render) {
    return <>{column.render(value, row)}</>;
  }

  // Type-based rendering
  switch (column.type) {
    case 'number':
      return <span className="font-mono">{String(value ?? 0)}</span>;

    case 'currency':
      const formatConfig = column.format || {};
      return (
        <span className="font-mono">
          {new Intl.NumberFormat(formatConfig.locale || 'en-IN', {
            style: 'currency',
            currency: formatConfig.currency || 'INR',
            maximumFractionDigits: formatConfig.decimals ?? 0,
          }).format(Number(value) || 0)}
        </span>
      );

    case 'date':
      if (!value) return <span className="text-muted-foreground">-</span>;
      return (
        <span className="font-mono text-sm">
          {format(new Date(String(value)), column.format?.dateFormat || 'PP')}
        </span>
      );

    case 'datetime':
      if (!value) return <span className="text-muted-foreground">-</span>;
      return (
        <span className="font-mono text-sm">
          {format(new Date(String(value)), 'PPp')}
        </span>
      );

    case 'status':
      const statusConfig = column.statusConfig?.[String(value)] || {
        label: String(value),
        color: 'gray',
      };
      return (
        <Badge 
          variant="outline"
          style={{ 
            borderColor: statusConfig.color,
            color: statusConfig.color,
          }}
        >
          {statusConfig.label}
        </Badge>
      );

    case 'badge':
      const badgeConfig = column.badgeConfig?.[String(value)];
      return (
        <Badge variant={badgeConfig?.variant as "default" | "secondary" | "destructive" | "outline" || 'secondary'}>
          {badgeConfig?.label || String(value)}
        </Badge>
      );

    case 'avatar':
      const name = String(row.name || row.firstName || value || 'U');
      const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
      return (
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={String(row.avatar || row.image || '')} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <span className="truncate">{String(value)}</span>
        </div>
      );

    case 'image':
      return value ? (
        <img 
          src={String(value)} 
          alt="" 
          className="h-10 w-10 rounded object-cover" 
        />
      ) : (
        <div className="h-10 w-10 rounded bg-muted flex items-center justify-center">
          <span className="text-xs text-muted-foreground">N/A</span>
        </div>
      );

    case 'boolean':
      return (
        <Badge variant={value ? 'default' : 'secondary'}>
          {value ? 'Yes' : 'No'}
        </Badge>
      );

    case 'progress':
      return (
        <div className="w-24">
          <Progress value={Number(value) || 0} className="h-2" />
          <span className="text-xs text-muted-foreground mt-1 block">
            {Number(value) || 0}%
          </span>
        </div>
      );

    case 'actions':
      return null; // Actions are rendered separately

    default:
      if (value === null || value === undefined) {
        return <span className="text-muted-foreground">-</span>;
      }
      if (typeof value === 'object') {
        return <span className="text-muted-foreground text-sm">{JSON.stringify(value).slice(0, 50)}...</span>;
      }
      return <span className="truncate">{String(value)}</span>;
  }
}

// ============================================
// COLUMN VISIBILITY
// ============================================

interface ColumnVisibilityProps {
  columns: TableColumn[];
  visibleColumns: string[];
  onToggle: (field: string) => void;
}

function ColumnVisibility({ columns, visibleColumns, onToggle }: ColumnVisibilityProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Columns className="h-4 w-4 mr-2" />
          Columns
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-60" align="end">
        <div className="space-y-2">
          <h4 className="font-medium text-sm">Toggle Columns</h4>
          <Separator />
          <div className="space-y-1">
            {columns.map((col) => (
              <div key={col.field} className="flex items-center gap-2">
                <Checkbox
                  id={`col-${col.field}`}
                  checked={visibleColumns.includes(col.field)}
                  onCheckedChange={() => onToggle(col.field)}
                />
                <label htmlFor={`col-${col.field}`} className="text-sm cursor-pointer">
                  {col.label}
                </label>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ============================================
// FILTER PANEL
// ============================================

interface FilterPanelProps {
  filters: FilterDefinition[];
  values: Record<string, unknown>;
  onChange: (filters: Record<string, unknown>) => void;
  onClear: () => void;
}

function FilterPanel({ filters, values, onChange, onClear }: FilterPanelProps) {
  const activeFilterCount = Object.keys(values).filter(k => values[k] !== undefined && values[k] !== '').length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Filter className="h-4 w-4 mr-2" />
          Filters
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="ml-2">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">Filters</h4>
            {activeFilterCount > 0 && (
              <Button variant="ghost" size="sm" onClick={onClear}>
                Clear All
              </Button>
            )}
          </div>
          <Separator />
          <div className="space-y-3">
            {filters.map((filter) => (
              <div key={filter.field} className="space-y-2">
                <label className="text-sm font-medium">{filter.label}</label>
                {renderFilterInput(filter, values[filter.field], (val) => 
                  onChange({ ...values, [filter.field]: val })
                )}
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function renderFilterInput(
  filter: FilterDefinition,
  value: unknown,
  onChange: (value: unknown) => void
) {
  switch (filter.type) {
    case 'text':
      return (
        <Input
          value={String(value || '')}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Filter by ${filter.label.toLowerCase()}...`}
        />
      );

    case 'select':
    case 'multiselect':
      const options = filter.options || [];
      return (
        <Select
          value={String(value || '')}
          onValueChange={(val) => onChange(val === 'all' ? undefined : val)}
        >
          <SelectTrigger>
            <SelectValue placeholder={`Select ${filter.label.toLowerCase()}...`} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {options.map((opt) => (
              <SelectItem key={String(opt.value)} value={String(opt.value)}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );

    case 'date':
      return (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-full justify-start text-left font-normal">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {value ? format(new Date(String(value)), 'PP') : 'Pick a date'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={value ? new Date(String(value)) : undefined}
              onSelect={(d) => onChange(d?.toISOString())}
            />
          </PopoverContent>
        </Popover>
      );

    case 'daterange':
      const range = value as { from?: string; to?: string } | undefined;
      return (
        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="flex-1 justify-start text-left font-normal text-sm">
                {range?.from ? format(new Date(range.from), 'PP') : 'From'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={range?.from ? new Date(range.from) : undefined}
                onSelect={(d) => onChange({ ...range, from: d?.toISOString() })}
              />
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="flex-1 justify-start text-left font-normal text-sm">
                {range?.to ? format(new Date(range.to), 'PP') : 'To'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={range?.to ? new Date(range.to) : undefined}
                onSelect={(d) => onChange({ ...range, to: d?.toISOString() })}
              />
            </PopoverContent>
          </Popover>
        </div>
      );

    case 'boolean':
      return (
        <Select
          value={String(value ?? '')}
          onValueChange={(val) => onChange(val === '' ? undefined : val === 'true')}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All</SelectItem>
            <SelectItem value="true">Yes</SelectItem>
            <SelectItem value="false">No</SelectItem>
          </SelectContent>
        </Select>
      );

    default:
      return (
        <Input
          value={String(value || '')}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
}

// ============================================
// PAGINATION
// ============================================

function Pagination() {
  const { pagination, setPage, setPageSize } = useTableContext();
  const { page, pageSize, total, totalPages } = pagination;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex items-center justify-between py-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>Rows per page:</span>
        <Select
          value={String(pageSize)}
          onValueChange={(val) => setPageSize(Number(val))}
        >
          <SelectTrigger className="w-16 h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[10, 20, 50, 100].map((size) => (
              <SelectItem key={size} value={String(size)}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-4">
          {total > 0 ? `${start}-${end} of ${total}` : '0 results'}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={() => setPage(1)}
          disabled={page <= 1}
        >
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={() => setPage(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="px-2 text-sm">
          Page {page} of {totalPages || 1}
        </span>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={() => setPage(page + 1)}
          disabled={page >= totalPages}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={() => setPage(totalPages)}
          disabled={page >= totalPages}
        >
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ============================================
// ROW ACTIONS
// ============================================

interface RowActionsProps {
  row: Record<string, unknown>;
  actions: RowAction[];
}

function RowActions({ row, actions }: RowActionsProps) {
  const [confirmDialog, setConfirmDialog] = useState<RowAction | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const handleAction = async (action: RowAction) => {
    if (action.confirm) {
      setConfirmDialog(action);
      return;
    }
    await executeAction(action);
  };

  const executeAction = async (action: RowAction) => {
    setIsExecuting(true);
    try {
      await action.onClick(row);
    } finally {
      setIsExecuting(false);
      setConfirmDialog(null);
    }
  };

  const visibleActions = actions.filter(a => !a.show || a.show(row));

  if (visibleActions.length === 0) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {visibleActions.map((action, idx) => (
            <DropdownMenuItem
              key={action.name}
              onClick={() => handleAction(action)}
              disabled={action.disabled?.(row)}
              className={cn(
                action.variant === 'destructive' && 'text-red-600 focus:text-red-600'
              )}
            >
              {action.icon && <span className="mr-2">{action.icon}</span>}
              {action.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={!!confirmDialog} onOpenChange={() => setConfirmDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirmDialog?.confirm?.title}</DialogTitle>
            <DialogDescription>
              {confirmDialog?.confirm?.message}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialog(null)}>
              {confirmDialog?.confirm?.cancelText || 'Cancel'}
            </Button>
            <Button
              variant={confirmDialog?.variant === 'destructive' ? 'destructive' : 'default'}
              onClick={() => confirmDialog && executeAction(confirmDialog)}
              disabled={isExecuting}
            >
              {confirmDialog?.confirm?.confirmText || 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ============================================
// BULK ACTIONS BAR
// ============================================

function BulkActionsBar() {
  const { schema, selectedRows, setSelectedRows, data } = useTableContext();
  const bulkActions = schema.table?.bulkActions || [];

  if (selectedRows.length === 0) return null;

  const handleBulkAction = async (action: BulkAction) => {
    const selectedData = data.filter(row => selectedRows.includes(String(row.id)));
    await action.onClick(selectedData);
    setSelectedRows([]);
  };

  return (
    <div className="bg-muted/50 border rounded-lg p-2 flex items-center gap-4">
      <span className="text-sm font-medium">
        {selectedRows.length} selected
      </span>
      <Separator orientation="vertical" className="h-6" />
      <div className="flex gap-2">
        {bulkActions
          .filter(a => !a.show || a.show(data.filter(row => selectedRows.includes(String(row.id)))))
          .map((action) => (
            <Button
              key={action.name}
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction(action)}
            >
              {action.icon && <span className="mr-2">{action.icon}</span>}
              {action.label}
            </Button>
          ))}
      </div>
      <Button
        size="sm"
        variant="ghost"
        className="ml-auto"
        onClick={() => setSelectedRows([])}
      >
        <X className="h-4 w-4 mr-2" />
        Clear
      </Button>
    </div>
  );
}

// ============================================
// MAIN TABLE COMPONENT
// ============================================

interface AdvancedCRUDTableProps {
  schema: CRUDSchema;
  data?: Record<string, unknown>[];
  onFetch?: (params: {
    page: number;
    pageSize: number;
    search: string;
    filters: Record<string, unknown>;
    sorting: { field: string; direction: 'asc' | 'desc' };
  }) => Promise<ApiResponse<Record<string, unknown>[]>>;
  onCreate?: () => void;
  onEdit?: (row: Record<string, unknown>) => void;
  onView?: (row: Record<string, unknown>) => void;
  onDelete?: (row: Record<string, unknown>) => void;
  onRefresh?: () => void;
  showSearch?: boolean;
  showFilters?: boolean;
  showPagination?: boolean;
  showColumnVisibility?: boolean;
  showRefresh?: boolean;
  showCreate?: boolean;
  showExport?: boolean;
  showImport?: boolean;
  className?: string;
}

export function AdvancedCRUDTable({
  schema,
  data: externalData,
  onFetch,
  onCreate,
  onEdit,
  onView,
  onDelete,
  onRefresh,
  showSearch = true,
  showFilters = true,
  showPagination = true,
  showColumnVisibility = true,
  showRefresh = true,
  showCreate = true,
  showExport = true,
  showImport = false,
  className,
}: AdvancedCRUDTableProps) {
  const [state, setState] = useState<TableState>({
    data: externalData || [],
    loading: !externalData,
    error: null,
    pagination: {
      page: 1,
      pageSize: schema.table?.pageSize || 10,
      total: 0,
      totalPages: 0,
    },
    sorting: schema.table?.defaultSort || { field: 'createdAt', direction: 'desc' },
    filters: {},
    search: '',
    selectedRows: [],
    expandedRows: [],
  });

  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    schema.table?.columns.filter(c => c.visible !== false).map(c => c.field) || []
  );

  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch data
  const fetchData = useCallback(async (params?: Partial<TableState>) => {
    if (!onFetch) {
      if (externalData) {
        setState(prev => ({
          ...prev,
          data: externalData,
          loading: false,
          pagination: {
            ...prev.pagination,
            total: externalData.length,
            totalPages: Math.ceil(externalData.length / prev.pagination.pageSize),
          },
        }));
      }
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const currentState = { ...state, ...params };
      const response = await onFetch({
        page: currentState.pagination.page,
        pageSize: currentState.pagination.pageSize,
        search: currentState.search,
        filters: currentState.filters,
        sorting: currentState.sorting,
      });

      if (response.success && response.data) {
        setState(prev => ({
          ...prev,
          data: response.data!,
          loading: false,
          pagination: {
            ...prev.pagination,
            total: response.meta?.total || response.data!.length,
            totalPages: response.meta?.totalPages || Math.ceil((response.meta?.total || response.data!.length) / prev.pagination.pageSize),
          },
        }));
      } else {
        setState(prev => ({
          ...prev,
          loading: false,
          error: response.error?.message || 'Failed to fetch data',
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: (error as Error).message,
      }));
    }
  }, [onFetch, externalData, state]);

  // Initial fetch
  useEffect(() => {
    if (!externalData) {
      fetchData();
    }
  }, []);

  // Search debounce
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      fetchData({ search: state.search, pagination: { ...state.pagination, page: 1 } });
    }, schema.search?.debounceMs || 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [state.search]);

  // Handlers
  const setSelectedRows = (rows: string[]) => {
    setState(prev => ({ ...prev, selectedRows: rows }));
  };

  const toggleRowSelection = (id: string) => {
    setState(prev => ({
      ...prev,
      selectedRows: prev.selectedRows.includes(id)
        ? prev.selectedRows.filter(r => r !== id)
        : [...prev.selectedRows, id],
    }));
  };

  const toggleAllRows = () => {
    setState(prev => ({
      ...prev,
      selectedRows: prev.selectedRows.length === prev.data.length
        ? []
        : prev.data.map(row => String(row.id)),
    }));
  };

  const setSorting = (field: string, direction: 'asc' | 'desc') => {
    setState(prev => ({ ...prev, sorting: { field, direction } }));
    fetchData({ sorting: { field, direction } });
  };

  const setFilters = (filters: Record<string, unknown>) => {
    setState(prev => ({ 
      ...prev, 
      filters,
      pagination: { ...prev.pagination, page: 1 },
    }));
    fetchData({ filters, pagination: { ...state.pagination, page: 1 } });
  };

  const setSearch = (search: string) => {
    setState(prev => ({ ...prev, search }));
  };

  const setPage = (page: number) => {
    setState(prev => ({
      ...prev,
      pagination: { ...prev.pagination, page },
    }));
    fetchData({ pagination: { ...state.pagination, page } });
  };

  const setPageSize = (pageSize: number) => {
    setState(prev => ({
      ...prev,
      pagination: { ...prev.pagination, pageSize, page: 1 },
    }));
    fetchData({ pagination: { ...state.pagination, pageSize, page: 1 } });
  };

  const refresh = async () => {
    await fetchData();
    onRefresh?.();
  };

  const toggleColumn = (field: string) => {
    setVisibleColumns(prev =>
      prev.includes(field)
        ? prev.filter(f => f !== field)
        : [...prev, field]
    );
  };

  // Build default row actions
  const defaultRowActions: RowAction[] = [];
  if (onView) {
    defaultRowActions.push({
      name: 'view',
      label: 'View',
      icon: <Eye className="h-4 w-4" />,
      onClick: onView,
    });
  }
  if (onEdit) {
    defaultRowActions.push({
      name: 'edit',
      label: 'Edit',
      icon: <Edit className="h-4 w-4" />,
      onClick: onEdit,
    });
  }
  if (onDelete) {
    defaultRowActions.push({
      name: 'delete',
      label: 'Delete',
      icon: <Trash2 className="h-4 w-4" />,
      variant: 'destructive',
      onClick: onDelete,
      confirm: {
        title: 'Delete Item',
        message: 'Are you sure you want to delete this item? This action cannot be undone.',
        confirmText: 'Delete',
        cancelText: 'Cancel',
      },
    });
  }

  const rowActions = schema.table?.rowActions || defaultRowActions;
  const columns = schema.table?.columns.filter(c => c.field !== 'actions');
  const hasSelectableRows = schema.table?.selectableRows;

  return (
    <TableProvider
      schema={schema}
      state={state}
      fetchData={fetchData}
      setSelectedRows={setSelectedRows}
      toggleRowSelection={toggleRowSelection}
      toggleAllRows={toggleAllRows}
      setSorting={setSorting}
      setFilters={setFilters}
      setSearch={setSearch}
      setPage={setPage}
      setPageSize={setPageSize}
      refresh={refresh}
    >
      <Card className={className}>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{schema.entityLabelPlural}</CardTitle>
              <CardDescription>
                Manage your {schema.entityLabelPlural.toLowerCase()}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {showCreate && onCreate && (
                <Button onClick={onCreate}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add {schema.entityLabel}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Toolbar */}
          <div className="flex items-center gap-2 pb-4">
            {showSearch && (
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={state.search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={schema.search?.placeholder || 'Search...'}
                  className="pl-9"
                />
              </div>
            )}

            {showFilters && schema.filters && schema.filters.length > 0 && (
              <FilterPanel
                filters={schema.filters}
                values={state.filters}
                onChange={setFilters}
                onClear={() => setFilters({})}
              />
            )}

            {showColumnVisibility && (
              <ColumnVisibility
                columns={schema.table?.columns || []}
                visibleColumns={visibleColumns}
                onToggle={toggleColumn}
              />
            )}

            {showRefresh && (
              <Button variant="outline" size="icon" onClick={refresh}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            )}

            {showExport && (
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            )}
          </div>

          {/* Bulk Actions */}
          {hasSelectableRows && <BulkActionsBar />}

          {/* Table */}
          <div className="rounded-md border">
            <ScrollArea className="w-full">
              <Table>
                <TableHeader>
                  <TableRow>
                    {hasSelectableRows && (
                      <TableHead className="w-12">
                        <Checkbox
                          checked={state.selectedRows.length === state.data.length && state.data.length > 0}
                          onCheckedChange={toggleAllRows}
                        />
                      </TableHead>
                    )}
                    {columns
                      ?.filter(col => visibleColumns.includes(col.field))
                      .map((column) => (
                        <TableHead
                          key={column.field}
                          style={{ width: column.width, minWidth: column.minWidth }}
                          className={cn(
                            column.sortable && 'cursor-pointer select-none hover:bg-muted/50',
                            column.align === 'center' && 'text-center',
                            column.align === 'right' && 'text-right',
                            column.fixed && 'sticky',
                            column.fixed === 'left' && 'left-0 bg-background z-10',
                            column.fixed === 'right' && 'right-0 bg-background z-10'
                          )}
                          onClick={() => {
                            if (column.sortable) {
                              const newDirection = state.sorting.field === column.field && state.sorting.direction === 'asc'
                                ? 'desc'
                                : 'asc';
                              setSorting(column.field, newDirection);
                            }
                          }}
                        >
                          <div className="flex items-center gap-2">
                            {column.label}
                            {column.sortable && (
                              <div className="flex flex-col">
                                <ArrowUp className={cn(
                                  'h-3 w-3 -mb-1',
                                  state.sorting.field === column.field && state.sorting.direction === 'asc'
                                    ? 'text-primary'
                                    : 'text-muted-foreground/30'
                                )} />
                                <ArrowDown className={cn(
                                  'h-3 w-3',
                                  state.sorting.field === column.field && state.sorting.direction === 'desc'
                                    ? 'text-primary'
                                    : 'text-muted-foreground/30'
                                )} />
                              </div>
                            )}
                          </div>
                        </TableHead>
                      ))}
                    {rowActions.length > 0 && (
                      <TableHead className="w-12 text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.loading ? (
                    // Loading skeleton
                    Array.from({ length: state.pagination.pageSize }).map((_, i) => (
                      <TableRow key={i}>
                        {hasSelectableRows && (
                          <TableCell>
                            <Skeleton className="h-4 w-4" />
                          </TableCell>
                        )}
                        {columns?.filter(col => visibleColumns.includes(col.field)).map((col) => (
                          <TableCell key={col.field}>
                            <Skeleton className="h-4 w-full" />
                          </TableCell>
                        ))}
                        {rowActions.length > 0 && (
                          <TableCell>
                            <Skeleton className="h-4 w-8" />
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  ) : state.error ? (
                    <TableRow>
                      <TableCell
                        colSpan={(columns?.length || 0) + (hasSelectableRows ? 1 : 0) + (rowActions.length > 0 ? 1 : 0)}
                        className="text-center py-8 text-red-500"
                      >
                        {state.error}
                      </TableCell>
                    </TableRow>
                  ) : state.data.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={(columns?.length || 0) + (hasSelectableRows ? 1 : 0) + (rowActions.length > 0 ? 1 : 0)}
                        className="text-center py-8 text-muted-foreground"
                      >
                        No {schema.entityLabelPlural.toLowerCase()} found
                      </TableCell>
                    </TableRow>
                  ) : (
                    state.data.map((row) => (
                      <TableRow
                        key={String(row.id)}
                        className={cn(
                          state.selectedRows.includes(String(row.id)) && 'bg-muted/50'
                        )}
                      >
                        {hasSelectableRows && (
                          <TableCell>
                            <Checkbox
                              checked={state.selectedRows.includes(String(row.id))}
                              onCheckedChange={() => toggleRowSelection(String(row.id))}
                            />
                          </TableCell>
                        )}
                        {columns
                          ?.filter(col => visibleColumns.includes(col.field))
                          .map((column) => (
                            <TableCell
                              key={column.field}
                              className={cn(
                                column.align === 'center' && 'text-center',
                                column.align === 'right' && 'text-right',
                                column.fixed && 'sticky',
                                column.fixed === 'left' && 'left-0 bg-background',
                                column.fixed === 'right' && 'right-0 bg-background'
                              )}
                            >
                              <CellRenderer
                                column={column}
                                value={row[column.field]}
                                row={row}
                              />
                            </TableCell>
                          ))}
                        {rowActions.length > 0 && (
                          <TableCell className="text-right">
                            <RowActions row={row} actions={rowActions} />
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>

          {/* Pagination */}
          {showPagination && <Pagination />}
        </CardContent>
      </Card>
    </TableProvider>
  );
}

// ============================================
// EXPORTS
// ============================================

export { useTableContext };
export type { TableColumn, RowAction, BulkAction, FilterDefinition };