'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Menu, Search, Sun, Moon, Bell, LayoutGrid, List, Columns, ChevronDown, LogOut } from 'lucide-react';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

interface User {
  id: string;
  email: string;
  name: string;
  currentRole?: {
    name: string;
  };
}

interface AppHeaderProps {
  user: User | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  viewMode: 'grid' | 'list' | 'kanban';
  onViewModeChange: (mode: 'grid' | 'list' | 'kanban') => void;
  activeModule: string;
  onOpenSidebar: () => void;
  onLogout: () => void;
  onOpenCommand: () => void;
  notificationCount?: number;
}

export function AppHeader({
  user,
  darkMode,
  onToggleDarkMode,
  viewMode,
  onViewModeChange,
  activeModule,
  onOpenSidebar,
  onLogout,
  onOpenCommand,
  notificationCount = 0,
}: AppHeaderProps) {
  return (
    <header className="h-14 sm:h-16 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 backdrop-blur flex items-center justify-between px-3 sm:px-6 sticky top-0 z-30">
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onOpenSidebar}
        className="lg:hidden text-gray-500 hover:text-gray-900 dark:hover:text-white mr-2"
      >
        <Menu className="h-5 w-5" />
      </Button>
      
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
        <nav className="flex items-center space-x-1 text-xs sm:text-sm text-gray-500 min-w-0">
          <span className="hidden sm:inline hover:text-gray-900 dark:hover:text-white cursor-pointer transition-colors">Dashboards</span>
          <span className="hidden sm:inline text-gray-400 mx-1">/</span>
          <span className="text-gray-900 dark:text-white font-medium capitalize truncate">{activeModule}</span>
        </nav>
      </div>

      {/* Header Actions */}
      <div className="flex items-center gap-1 sm:gap-2 md:gap-4">
        {/* Search - Hidden on mobile */}
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            className="w-48 lg:w-64 pl-9 pr-12 bg-gray-50 dark:bg-gray-700 border-none text-sm"
            placeholder="Search..."
            onClick={onOpenCommand}
            readOnly
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 bg-gray-100 dark:bg-gray-600 px-1.5 py-0.5 rounded hidden lg:inline">⌘K</kbd>
        </div>

        {/* Mobile Search Button */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden text-gray-500 hover:text-gray-900 dark:hover:text-white"
          onClick={onOpenCommand}
        >
          <Search className="h-5 w-5" />
        </Button>

        {/* Theme Toggle */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-gray-500 hover:text-gray-900 dark:hover:text-white"
                onClick={onToggleDarkMode}
              >
                {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Toggle theme</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* Notifications */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-900 dark:hover:text-white relative">
                <Bell className="h-5 w-5" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center text-white">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Notifications</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-7 w-7", viewMode === 'grid' && "bg-white dark:bg-gray-600 shadow-sm")}
            onClick={() => onViewModeChange('grid')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-7 w-7", viewMode === 'list' && "bg-white dark:bg-gray-600 shadow-sm")}
            onClick={() => onViewModeChange('list')}
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-7 w-7", viewMode === 'kanban' && "bg-white dark:bg-gray-600 shadow-sm")}
            onClick={() => onViewModeChange('kanban')}
          >
            <Columns className="h-4 w-4" />
          </Button>
        </div>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 px-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm">
                  {user?.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-gray-900 dark:text-white">{user?.name}</p>
                <p className="text-xs text-gray-500">{user?.currentRole?.name}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-gray-400" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onLogout} className="text-red-600">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export default AppHeader;
