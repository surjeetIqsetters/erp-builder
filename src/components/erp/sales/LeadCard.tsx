'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Phone, Mail, Building2, Calendar, Clock, User, ChevronRight,
  TrendingUp, AlertCircle, CheckCircle, PhoneCall, MapPin
} from 'lucide-react';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format currency
const formatCurrency = (amount: number) => {
  if (!amount && amount !== 0) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format date
const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Format relative time
const formatRelativeTime = (date: string | Date) => {
  const now = new Date();
  const d = new Date(date);
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(date);
};

export interface LeadData {
  id: string;
  name: string;
  phone: string;
  email?: string;
  project?: string;
  source: string;
  status: 'HOT' | 'WARM' | 'COLD' | 'CONVERTED' | 'LOST';
  stage: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  budgetMin?: number;
  budgetMax?: number;
  assignedTo?: { name: string };
  lastContact?: string;
  nextFollowUp?: string;
  notes?: string;
  createdAt: string;
}

interface LeadCardProps {
  lead: LeadData;
  onView?: () => void;
  onCall?: () => void;
  onEdit?: () => void;
  compact?: boolean;
  showAssignee?: boolean;
}

export function LeadCard({ lead, onView, onCall, onEdit, compact = false, showAssignee = false }: LeadCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'HOT': return 'bg-red-100 text-red-700 border-red-200';
      case 'WARM': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'COLD': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'CONVERTED': return 'bg-green-100 text-green-700 border-green-200';
      case 'LOST': return 'bg-gray-100 text-gray-600 border-gray-200';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'text-red-600';
      case 'MEDIUM': return 'text-amber-600';
      case 'LOW': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  if (compact) {
    return (
      <div 
        className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer transition-colors"
        onClick={onView}
      >
        <Avatar className="h-10 w-10">
          <AvatarFallback className={cn(
            "text-sm font-medium",
            lead.status === 'HOT' && "bg-red-100 text-red-700",
            lead.status === 'WARM' && "bg-amber-100 text-amber-700",
            lead.status === 'COLD' && "bg-blue-100 text-blue-700",
            lead.status === 'CONVERTED' && "bg-green-100 text-green-700"
          )}>
            {lead.name.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 dark:text-white truncate">{lead.name}</p>
          <p className="text-xs text-gray-500">{lead.project || 'No project'}</p>
        </div>
        <Badge className={getStatusColor(lead.status)}>{lead.status}</Badge>
      </div>
    );
  }

  return (
    <Card className="card-hover">
      <CardContent className="pt-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarFallback className={cn(
                "text-lg font-medium",
                lead.status === 'HOT' && "bg-red-100 text-red-700",
                lead.status === 'WARM' && "bg-amber-100 text-amber-700",
                lead.status === 'COLD' && "bg-blue-100 text-blue-700",
                lead.status === 'CONVERTED' && "bg-green-100 text-green-700"
              )}>
                {lead.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">{lead.name}</p>
              <p className="text-sm text-gray-500">{lead.id}</p>
            </div>
          </div>
          <Badge className={getStatusColor(lead.status)}>{lead.status}</Badge>
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
            <Phone className="h-4 w-4" />
            <span>{lead.phone}</span>
          </div>
          {lead.email && (
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
              <Mail className="h-4 w-4" />
              <span>{lead.email}</span>
            </div>
          )}
          {lead.project && (
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
              <Building2 className="h-4 w-4" />
              <span>{lead.project}</span>
            </div>
          )}
          {lead.budgetMin && lead.budgetMax && (
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
              <TrendingUp className="h-4 w-4" />
              <span>{formatCurrency(lead.budgetMin)} - {formatCurrency(lead.budgetMax)}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Badge variant="outline">{lead.source}</Badge>
            <Badge variant="outline" className={getPriorityColor(lead.priority)}>
              {lead.priority}
            </Badge>
          </div>
          <span className="text-xs text-gray-500">{lead.stage.replace('_', ' ')}</span>
        </div>

        {lead.nextFollowUp && (
          <div className="flex items-center gap-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg mb-4">
            <Calendar className="h-4 w-4 text-blue-600" />
            <span className="text-sm text-blue-700 dark:text-blue-400">
              Next: {formatDate(lead.nextFollowUp)}
            </span>
          </div>
        )}

        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="flex-1" onClick={onView}>
            <User className="h-4 w-4 mr-1" /> View
          </Button>
          <Button variant="outline" size="sm" onClick={onCall}>
            <PhoneCall className="h-4 w-4" />
          </Button>
          {onEdit && (
            <Button variant="outline" size="sm" onClick={onEdit}>
              Edit
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default LeadCard;
