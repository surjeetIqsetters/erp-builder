'use client';

// ============================================
// COMPREHENSIVE ROLE-SPECIFIC DASHBOARDS
// Real Estate ERP - Dynamic Dashboard System
// ============================================

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { 
  Building2, Users, IndianRupee, Target, Calendar, FileText, 
  AlertTriangle, Clock, Phone, Mail, MapPin, BarChart3, Activity,
  Bell, Settings, Briefcase, Award, Home, Upload, Plus, RefreshCw,
  FileCheck, HardHat, Shield, Banknote, TrendingUp, TrendingDown,
  ArrowUpRight, ArrowDownRight, CreditCard, DollarSign, PieChart,
  LineChart, BarChart, CheckCircle2, XCircle, Zap, Eye, Send,
  MessageSquare, Headphones, Wrench, FileSignature, AlertCircle, UserPlus
} from 'lucide-react';
import { ALL_ROLES, type RoleDefinition } from '@/config/roles';

// ============================================
// TYPES
// ============================================

export interface DashboardKPI {
  label: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: React.ElementType;
  color?: string;
  suffix?: string;
}

export interface DashboardAction {
  label: string;
  icon: React.ElementType;
  onClick?: () => void;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost';
}

export interface DashboardAlert {
  title: string;
  description?: string;
  type: 'warning' | 'error' | 'info' | 'success';
  count?: number;
  action?: string;
}

// ============================================
// KPI CARD COMPONENT
// ============================================

function KPICard({ kpi, size = 'default' }: { kpi: DashboardKPI; size?: 'small' | 'default' | 'large' }) {
  const sizeClasses = {
    small: 'p-4',
    default: 'p-6',
    large: 'p-8'
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className={sizeClasses[size]}>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground mb-1">{kpi.label}</p>
            <p className="text-2xl font-bold">
              {kpi.value}
              {kpi.suffix && <span className="text-sm font-normal text-muted-foreground ml-1">{kpi.suffix}</span>}
            </p>
            {kpi.change && (
              <div className="flex items-center gap-1 mt-2 text-sm">
                {kpi.trend === 'up' && <ArrowUpRight className="h-4 w-4 text-green-500" />}
                {kpi.trend === 'down' && <ArrowDownRight className="h-4 w-4 text-red-500" />}
                <span className={kpi.trend === 'up' ? 'text-green-500' : kpi.trend === 'down' ? 'text-red-500' : 'text-muted-foreground'}>
                  {kpi.change}
                </span>
              </div>
            )}
          </div>
          {kpi.icon && (
            <div className={`p-3 rounded-xl \${kpi.color || 'bg-blue-100 dark:bg-blue-900'}`}>
              <kpi.icon className="h-6 w-6" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================
// QUICK ACTIONS COMPONENT
// ============================================

function QuickActions({ actions, title = "Quick Actions" }: { actions: DashboardAction[]; title?: string }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {actions.map((action, i) => (
            <Button key={i} variant={action.variant || 'outline'} className="h-auto py-4 flex-col gap-2" onClick={action.onClick}>
              <action.icon className="h-5 w-5" />
              <span className="text-sm">{action.label}</span>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================
// ALERTS COMPONENT
// ============================================

function AlertsPanel({ alerts }: { alerts: DashboardAlert[] }) {
  const getAlertStyles = (type: DashboardAlert['type']) => {
    switch (type) {
      case 'error': return 'border-red-200 bg-red-50 dark:bg-red-950';
      case 'warning': return 'border-yellow-200 bg-yellow-50 dark:bg-yellow-950';
      case 'success': return 'border-green-200 bg-green-50 dark:bg-green-950';
      default: return 'border-blue-200 bg-blue-50 dark:bg-blue-950';
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Alerts & Notifications
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {alerts.map((alert, i) => (
            <div key={i} className={`flex items-center justify-between p-3 rounded-lg border \${getAlertStyles(alert.type)}`}>
              <div className="flex items-center gap-3">
                {alert.type === 'error' && <AlertCircle className="h-5 w-5 text-red-500" />}
                {alert.type === 'warning' && <AlertTriangle className="h-5 w-5 text-yellow-500" />}
                {alert.type === 'success' && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                {alert.type === 'info' && <Bell className="h-5 w-5 text-blue-500" />}
                <div>
                  <p className="font-medium text-sm">{alert.title}</p>
                  {alert.description && <p className="text-xs text-muted-foreground">{alert.description}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {alert.count && <Badge variant="secondary">{alert.count}</Badge>}
                {alert.action && <Button size="sm" variant="ghost">{alert.action}</Button>}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================
// CHART PLACEHOLDER COMPONENT
// ============================================

function ChartCard({ title, type = 'bar' }: { title: string; type?: 'bar' | 'line' | 'pie' }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-48 flex items-center justify-center bg-muted/50 rounded-lg">
          <div className="text-center text-muted-foreground">
            {type === 'bar' && <BarChart className="h-12 w-12 mx-auto mb-2 opacity-50" />}
            {type === 'line' && <LineChart className="h-12 w-12 mx-auto mb-2 opacity-50" />}
            {type === 'pie' && <PieChart className="h-12 w-12 mx-auto mb-2 opacity-50" />}
            <p className="text-sm">{title}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export { KPICard, QuickActions, AlertsPanel, ChartCard };
export default function DynamicRoleDashboard({ roleCode }: { roleCode: string }) {
  const role = ALL_ROLES[roleCode];
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{role?.name || 'Dashboard'}</h2>
          <p className="text-muted-foreground">{role?.description || ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">{role?.category || ''}</Badge>
          <Badge variant="secondary">{role?.department || ''}</Badge>
        </div>
      </div>
      <KPICard kpi={{ label: 'Total Revenue', value: '₹452.5 Cr', change: '+18.5%', trend: 'up', icon: IndianRupee }} />
    </div>
  );
}
