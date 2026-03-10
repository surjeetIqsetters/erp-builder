'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Phone, Mail, Calendar, MessageSquare, FileText, User,
  Building2, CheckCircle, Clock, AlertCircle, PhoneCall
} from 'lucide-react';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format date
const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

export interface ActivityItem {
  id: string;
  type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE' | 'STATUS_CHANGE' | 'SITE_VISIT' | 'TASK' | 'BOOKING';
  title: string;
  description?: string;
  user: { name: string; avatar?: string };
  timestamp: string;
  metadata?: {
    duration?: number;
    outcome?: string;
    leadName?: string;
    projectName?: string;
    status?: string;
  };
}

interface ActivityTimelineProps {
  activities: ActivityItem[];
  title?: string;
  maxItems?: number;
}

export function ActivityTimeline({ activities, title = 'Activity Timeline', maxItems }: ActivityTimelineProps) {
  const displayActivities = maxItems ? activities.slice(0, maxItems) : activities;

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'CALL': return PhoneCall;
      case 'EMAIL': return Mail;
      case 'MEETING': return Calendar;
      case 'NOTE': return FileText;
      case 'STATUS_CHANGE': return CheckCircle;
      case 'SITE_VISIT': return Building2;
      case 'TASK': return Clock;
      case 'BOOKING': return FileText;
      default: return MessageSquare;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'CALL': return 'bg-green-100 text-green-600 dark:bg-green-900/20';
      case 'EMAIL': return 'bg-blue-100 text-blue-600 dark:bg-blue-900/20';
      case 'MEETING': return 'bg-purple-100 text-purple-600 dark:bg-purple-900/20';
      case 'NOTE': return 'bg-amber-100 text-amber-600 dark:bg-amber-900/20';
      case 'STATUS_CHANGE': return 'bg-teal-100 text-teal-600 dark:bg-teal-900/20';
      case 'SITE_VISIT': return 'bg-orange-100 text-orange-600 dark:bg-orange-900/20';
      case 'TASK': return 'bg-cyan-100 text-cyan-600 dark:bg-cyan-900/20';
      case 'BOOKING': return 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/20';
      default: return 'bg-gray-100 text-gray-600 dark:bg-gray-900/20';
    }
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {displayActivities.map((activity, index) => {
            const Icon = getActivityIcon(activity.type);
            
            return (
              <div key={activity.id} className="relative flex gap-4">
                {index < displayActivities.length - 1 && (
                  <div className="absolute left-[18px] top-10 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700" />
                )}
                <div className={cn(
                  "relative z-10 flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center",
                  getActivityColor(activity.type)
                )}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0 pb-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{activity.title}</p>
                      <p className="text-sm text-gray-500 mt-0.5">{activity.description}</p>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap">
                      {formatDate(activity.timestamp)}
                    </span>
                  </div>
                  {activity.metadata && (
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {activity.metadata.duration && (
                        <Badge variant="outline" className="text-xs">
                          {formatDuration(activity.metadata.duration)}
                        </Badge>
                      )}
                      {activity.metadata.outcome && (
                        <Badge variant="outline" className="text-xs">
                          {activity.metadata.outcome}
                        </Badge>
                      )}
                      {activity.metadata.leadName && (
                        <Badge variant="outline" className="text-xs">
                          {activity.metadata.leadName}
                        </Badge>
                      )}
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <Avatar className="h-5 w-5">
                      <AvatarFallback className="text-[10px] bg-gray-200 dark:bg-gray-700">
                        {activity.user.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs text-gray-500">{activity.user.name}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default ActivityTimeline;
