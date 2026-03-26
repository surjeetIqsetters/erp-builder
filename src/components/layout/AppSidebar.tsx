'use client';

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  Menu, X, ChevronLeft, ChevronDown, LogOut, Search, 
  LucideIcon, Star, LayoutGrid, FileText, Pin, PinOff
} from 'lucide-react';

const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

export interface SidebarItem {
  id: string;
  icon: LucideIcon;
  label: string;
  subItems?: string[];
  category?: string;
}

interface AppSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  favorites: SidebarItem[];
  dashboards: SidebarItem[];
  pages: SidebarItem[];
  activeModule: string;
  onModuleChange: (module: string) => void;
  onLogout: () => void;
  pinnedItems?: string[];
  onTogglePin?: (id: string) => void;
}

const ITEM_GROUPS: Record<string, { label: string; icon: LucideIcon }> = {
  sales: { label: 'Sales & CRM', icon: Star },
  property: { label: 'Properties & Projects', icon: LayoutGrid },
  finance: { label: 'Finance', icon: FileText },
  legal: { label: 'Legal & Compliance', icon: FileText },
  operations: { label: 'Operations', icon: FileText },
  marketing: { label: 'Marketing', icon: Star },
  system: { label: 'System', icon: FileText },
};

const categorizeItem = (id: string): string => {
  const lowerId = id.toLowerCase();
  if (lowerId.includes('lead') || lowerId.includes('customer') || lowerId.includes('site-visit') || lowerId.includes('quotation')) return 'sales';
  if (lowerId.includes('property') || lowerId.includes('project') || lowerId.includes('inventory') || lowerId.includes('construction') || lowerId.includes('handover') || lowerId.includes('warranty') || lowerId.includes('tower')) return 'property';
  if (lowerId.includes('payment') || lowerId.includes('commission') || lowerId.includes('tally') || lowerId.includes('collection') || lowerId.includes('demand-letter')) return 'finance';
  if (lowerId.includes('kyc') || lowerId.includes('agreement') || lowerId.includes('signature') || lowerId.includes('compliance') || lowerId.includes('cancellation') || lowerId.includes('fraud') || lowerId.includes('document')) return 'legal';
  if (lowerId.includes('task') || lowerId.includes('support') || lowerId.includes('notification') || lowerId.includes('vendor') || lowerId.includes('purchase') || lowerId.includes('invoice')) return 'operations';
  if (lowerId.includes('offer') || lowerId.includes('whatsapp') || lowerId.includes('partner') || lowerId.includes('gantt')) return 'marketing';
  if (lowerId.includes('admin') || lowerId.includes('user') || lowerId.includes('rbac') || lowerId.includes('audit') || lowerId.includes('setting') || lowerId.includes('monitor')) return 'system';
  return 'sales';
};

export function AppSidebar({
  isOpen,
  onToggle,
  favorites,
  dashboards,
  pages,
  activeModule,
  onModuleChange,
  onLogout,
  pinnedItems = [],
  onTogglePin,
}: AppSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(['sales', 'property', 'finance']));

  const filteredPages = useMemo(() => {
    if (!searchQuery.trim()) return pages;
    const query = searchQuery.toLowerCase();
    return pages.filter(item => item.label.toLowerCase().includes(query) || item.id.toLowerCase().includes(query));
  }, [pages, searchQuery]);

  const groupedPages = useMemo(() => {
    const groups: Record<string, SidebarItem[]> = {};
    filteredPages.forEach(item => {
      const category = item.category || categorizeItem(item.id);
      if (!groups[category]) groups[category] = [];
      groups[category].push(item);
    });
    return groups;
  }, [filteredPages]);

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  };

  const NavButton = ({ item, showPin = false }: { item: SidebarItem; showPin?: boolean }) => {
    const isPinned = pinnedItems.includes(item.id);
    const isActive = activeModule === item.id;
    
    const button = (
      <button
        onClick={() => onModuleChange(item.id)}
        className={cn(
          "w-full flex items-center gap-2 px-2.5 py-1.5 text-sm rounded-md transition-all duration-150 group",
          isActive
            ? "bg-blue-600 text-white shadow-sm"
            : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"
        )}
      >
        <item.icon className={cn("h-4 w-4 flex-shrink-0", isActive && "text-white")} />
        {isOpen && (
          <>
            <span className="flex-1 text-left truncate text-[13px]">{item.label}</span>
            {showPin && onTogglePin && (
              <button
                onClick={(e) => { e.stopPropagation(); onTogglePin(item.id); }}
                className="opacity-0 group-hover:opacity-100 transition-opacity"
              >
                {isPinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
              </button>
            )}
          </>
        )}
      </button>
    );

    if (!isOpen) {
      return (
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent side="right" className="text-xs">
              {item.label}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    return button;
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 lg:hidden backdrop-blur-sm" onClick={onToggle} />
      )}
      
      <TooltipProvider>
        <aside className={cn(
          "fixed lg:sticky top-0 z-50 lg:z-0 flex flex-col h-full transition-all duration-300 ease-out will-change-transform",
          "bg-white dark:bg-gray-950 border-r border-gray-200 dark:border-gray-800",
          isOpen ? "w-60 translate-x-0" : "w-14 -translate-x-full lg:translate-x-0"
        )}>
          {/* Header */}
          <div className={cn(
            "flex items-center gap-2 border-b border-gray-200 dark:border-gray-800",
            isOpen ? "px-4 py-3" : "px-2 py-3 justify-center"
          )}>
            <Avatar className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600">
              <AvatarFallback className="bg-transparent text-white text-xs font-bold">RE</AvatarFallback>
            </Avatar>
            {isOpen && (
              <div className="flex-1 min-w-0">
                <span className="font-semibold text-gray-900 dark:text-white text-sm block truncate">RealEstate ERP</span>
                <span className="text-[10px] text-gray-500">Enterprise Suite</span>
              </div>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={onToggle} className="h-7 w-7 hidden lg:flex">
                  {isOpen ? <ChevronLeft className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">{isOpen ? 'Collapse' : 'Expand'}</TooltipContent>
            </Tooltip>
            <Button variant="ghost" size="icon" onClick={onToggle} className="h-7 w-7 lg:hidden">
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Search */}
          {isOpen && (
            <div className="px-3 py-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <Input
                  placeholder="Search menu..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 pl-8 text-xs bg-gray-100 dark:bg-gray-800 border-0 focus-visible:ring-1 focus-visible:ring-blue-500"
                />
              </div>
            </div>
          )}

          {/* Content */}
          <ScrollArea className="flex-1 py-1 overflow-y-auto scroll-smooth">
            <div className={cn("space-y-0.5 pb-4", isOpen ? "px-2" : "px-1.5")}>
              {/* Pinned / Favorites */}
              {favorites.length > 0 && (
                <div className="mb-1">
                  {isOpen && (
                    <div className="flex items-center gap-1.5 px-2 py-1.5">
                      <Star className="h-3 w-3 text-amber-500" />
                      <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Favorites</span>
                    </div>
                  )}
                  {favorites.map(item => <NavButton key={item.id} item={item} showPin />)}
                </div>
              )}

              {/* Dashboards */}
              <div className="mb-1">
                {isOpen && (
                  <div className="flex items-center gap-1.5 px-2 py-1.5">
                    <LayoutGrid className="h-3 w-3 text-blue-500" />
                    <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Dashboards</span>
                  </div>
                )}
                {dashboards.map(item => <NavButton key={item.id} item={item} />)}
              </div>

              {/* Grouped Pages */}
              {Object.entries(groupedPages).map(([group, items]) => {
                const groupInfo = ITEM_GROUPS[group] || { label: group, icon: FileText };
                const isExpanded = expandedGroups.has(group) && isOpen;
                
                return (
                  <div key={group} className="mb-1">
                    {isOpen ? (
                      <>
                        <button
                          onClick={() => toggleGroup(group)}
                          className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                        >
                          <ChevronDown className={cn("h-3 w-3 text-gray-400 transition-transform", !isExpanded && "-rotate-90")} />
                          <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{groupInfo.label}</span>
                          <span className="ml-auto text-[10px] text-gray-400">{items.length}</span>
                        </button>
                        {isExpanded && (
                          <div className="ml-2 space-y-0.5 border-l border-gray-200 dark:border-gray-800 pl-2 mt-0.5">
                            {items.map(item => <NavButton key={item.id} item={item} showPin />)}
                          </div>
                        )}
                      </>
                    ) : (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div>
                            {items.slice(0, 3).map(item => <NavButton key={item.id} item={item} />)}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="max-w-48">
                          <div className="text-xs font-medium mb-1">{groupInfo.label}</div>
                          <div className="text-[10px] text-gray-400">{items.map(i => i.label).join(', ')}</div>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                );
              })}

              {searchQuery && filteredPages.length === 0 && (
                <div className="px-4 py-8 text-center text-sm text-gray-500">
                  No results found
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Footer */}
          <div className="border-t border-gray-200 dark:border-gray-800 p-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onLogout}
                  className={cn(
                    "w-full flex items-center gap-2 px-2.5 py-2 text-sm rounded-md transition-colors",
                    "text-gray-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400"
                  )}
                >
                  <LogOut className="h-4 w-4" />
                  {isOpen && <span>Logout</span>}
                </button>
              </TooltipTrigger>
              {!isOpen && <TooltipContent side="right">Logout</TooltipContent>}
            </Tooltip>
          </div>
        </aside>
      </TooltipProvider>
    </>
  );
}

export default AppSidebar;
