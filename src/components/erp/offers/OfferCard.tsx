'use client';

import { memo } from 'react';
import {
  Percent, DollarSign, Calendar, Users, TrendingUp, Copy, Pause, Play,
  MoreVertical, Edit, Eye, BarChart3, Trash2, Timer, Zap
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import type { Offer, OfferStatus } from '@/types/offers';
import { OFFER_STATUS_CONFIG } from '@/types/offers';

interface OfferCardProps {
  offer: Offer;
  onEdit: (offer: Offer) => void;
  onDelete: (offer: Offer) => void;
  onToggleStatus: (offer: Offer, status: string) => void;
  onCopyCode: (code: string) => void;
}

// Memoized Offer Card Component
export const OfferCard = memo(function OfferCard({
  offer,
  onEdit,
  onDelete,
  onToggleStatus,
  onCopyCode,
}: OfferCardProps) {
  const daysRemaining = getDaysRemaining(offer.endDate);
  const usagePercent = offer.maxUsage ? (offer.currentUsage / offer.maxUsage) * 100 : null;
  const statusConfig = OFFER_STATUS_CONFIG.find(s => s.value === offer.status);
  
  return (
    <Card className="overflow-hidden group hover:shadow-md transition-shadow">
      <div className="flex flex-col lg:flex-row">
        {/* Color indicator */}
        <div
          className="lg:w-1.5 h-1.5 lg:h-auto flex-shrink-0"
          style={{ backgroundColor: offer.highlightColor || '#f97316' }}
        />
        
        <div className="flex-1 p-4 lg:p-5">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
            {/* Left side - Offer info */}
            <div className="flex-1 min-w-0">
              {/* Header */}
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <h3 className="text-base font-semibold truncate">{offer.name}</h3>
                <Badge className={statusConfig?.color || 'bg-gray-100 text-gray-800'}>
                  {statusConfig?.label || offer.status}
                </Badge>
                {offer.isLimitedTime && (
                  <Badge variant="outline" className="gap-1 text-amber-600 border-amber-300">
                    <Zap className="h-3 w-3" />
                    Limited
                  </Badge>
                )}
              </div>
              
              {/* Offer code */}
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                <code className="bg-muted px-2 py-0.5 rounded font-mono text-xs">
                  {offer.offerCode || offer.id.substring(0, 8).toUpperCase()}
                </code>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => onCopyCode(offer.offerCode || offer.id)}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
              
              {/* Description */}
              {offer.description && (
                <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                  {offer.description}
                </p>
              )}
              
              {/* Stats row */}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <div className="flex items-center gap-1">
                  {offer.discountType === 'PERCENTAGE' ? (
                    <Percent className="h-3.5 w-3.5 text-green-500" />
                  ) : (
                    <DollarSign className="h-3.5 w-3.5 text-green-500" />
                  )}
                  <span className="font-medium text-green-600">
                    {offer.discountType === 'PERCENTAGE'
                      ? `${offer.discountValue}% off`
                      : `${formatCurrency(offer.discountValue)} off`}
                  </span>
                </div>
                
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{formatDate(offer.startDate)} - {formatDate(offer.endDate)}</span>
                </div>
                
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Users className="h-3.5 w-3.5" />
                  <span>{offer.currentUsage} uses</span>
                </div>
                
                <div className="flex items-center gap-1 text-muted-foreground">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>{formatCurrency(offer.totalSavings)} saved</span>
                </div>
              </div>
            </div>
            
            {/* Right side - Actions */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {/* Quick status toggle */}
              {offer.status === 'ACTIVE' && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => onToggleStatus(offer, 'PAUSED')}
                  title="Pause offer"
                >
                  <Pause className="h-4 w-4" />
                </Button>
              )}
              {offer.status === 'PAUSED' && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => onToggleStatus(offer, 'ACTIVE')}
                  title="Activate offer"
                >
                  <Play className="h-4 w-4" />
                </Button>
              )}
              
              {/* More actions */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem onClick={() => onEdit(offer)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Analytics
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-red-600 focus:text-red-600"
                    onClick={() => onDelete(offer)}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          
          {/* Progress bar for usage limit */}
          {usagePercent !== null && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Usage</span>
                <span>{offer.currentUsage} / {offer.maxUsage}</span>
              </div>
              <Progress
                value={Math.min(usagePercent, 100)}
                className={`h-1.5 ${usagePercent >= 90 ? '[&>div]:bg-red-500' : ''}`}
              />
            </div>
          )}
          
          {/* Days remaining warning */}
          {offer.status === 'ACTIVE' && daysRemaining <= 7 && daysRemaining > 0 && (
            <div className="mt-3 flex items-center gap-1.5 text-amber-600 text-sm">
              <Timer className="h-4 w-4" />
              <span>Expires in {daysRemaining} day{daysRemaining !== 1 ? 's' : ''}</span>
            </div>
          )}
          
          {/* Expired indicator */}
          {offer.status === 'ACTIVE' && daysRemaining <= 0 && (
            <div className="mt-3 flex items-center gap-1.5 text-red-600 text-sm">
              <Timer className="h-4 w-4" />
              <span>Offer has ended</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
});

// Helper functions
function getDaysRemaining(endDate: string): number {
  const end = new Date(endDate);
  const now = new Date();
  return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
