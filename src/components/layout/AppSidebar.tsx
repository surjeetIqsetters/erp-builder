'use client';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Menu, X, ChevronLeft, ChevronDown, LogOut, LucideIcon } from 'lucide-react';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

export interface SidebarItem {
  id: string;
  icon: LucideIcon;
  label: string;
  subItems?: string[];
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
}

export function AppSidebar({
  isOpen,
  onToggle,
  favorites,
  dashboards,
  pages,
  activeModule,
  onModuleChange,
  onLogout,
}: AppSidebarProps) {
  const renderNavItem = (item: SidebarItem) => (
    <div key={item.id}>
      <button
        onClick={() => onModuleChange(item.id)}
        className={cn(
          "w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors",
          activeModule === item.id
            ? "menu-button-active"
            : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"
        )}
      >
        <item.icon className="h-4 w-4" />
        {isOpen && (
          <>
            <span className="flex-1 text-left">{item.label}</span>
            {item.subItems && <ChevronDown className="h-3 w-3 text-gray-400" />}
          </>
        )}
      </button>
      {isOpen && item.subItems && activeModule === item.id && (
        <div className="ml-4 mt-1 space-y-1 border-l border-gray-200 dark:border-gray-700 pl-4">
          {item.subItems.map((subItem) => (
            <button
              key={subItem}
              className="w-full text-left px-3 py-2 text-sm rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              {subItem}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onToggle}
        />
      )}
      
      {/* Sidebar */}
      <aside className={cn(
        "fixed lg:sticky top-0 z-50 lg:z-0 bg-gray-50/80 dark:bg-gray-900/80 border-r border-gray-200 dark:border-gray-700 flex flex-col h-screen transition-all duration-300",
        "w-64",
        isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0 lg:w-16"
      )}>
        {/* Sidebar Header */}
        <div className="px-4 py-5 flex items-center gap-3 border-b border-gray-200 dark:border-gray-700">
          <Avatar className="h-8 w-8 rounded-lg bg-gray-900 dark:bg-white">
            <AvatarFallback className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-lg text-sm font-semibold">
              RE
            </AvatarFallback>
          </Avatar>
          {isOpen && (
            <div className="flex-1">
              <span className="font-semibold text-gray-900 dark:text-white text-sm">RealEstate ERP</span>
              <p className="text-xs text-gray-500">Enterprise Suite</p>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="text-gray-500 hover:text-gray-900 dark:hover:text-white"
          >
            {isOpen ? <ChevronLeft className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
          {/* Mobile close button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="lg:hidden text-gray-500 hover:text-gray-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Sidebar Content */}
        <ScrollArea className="flex-1 px-3 py-2 scrollbar-thin">
          {/* Favorites Section */}
          {isOpen && favorites.length > 0 && (
            <div className="py-4">
              <h4 className="px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Favorites</h4>
              <nav className="space-y-1">
                {favorites.map(renderNavItem)}
              </nav>
            </div>
          )}

          {/* Dashboards Section */}
          <div className="py-4">
            {isOpen && (
              <h4 className="px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Dashboards</h4>
            )}
            <nav className="space-y-1">
              {dashboards.map(renderNavItem)}
            </nav>
          </div>

          {/* Pages Section */}
          <div className="py-4">
            {isOpen && (
              <h4 className="px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Pages</h4>
            )}
            <nav className="space-y-1">
              {pages.map(renderNavItem)}
            </nav>
          </div>
        </ScrollArea>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <LogOut className="h-4 w-4" />
            {isOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

export default AppSidebar;
