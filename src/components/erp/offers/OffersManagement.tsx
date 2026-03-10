'use client';

import { useState, useCallback } from 'react';
import { Gift, Plus, Search, CheckCircle, DollarSign, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { toast } from 'sonner';
import { useOffers, useOfferForm } from '@/hooks/useOffers';
import { OfferCard } from './OfferCard';
import { OfferForm } from './OfferForm';
import type { Offer } from '@/types/offers';
import { OFFER_STATUS_CONFIG, OFFER_TYPES } from '@/types/offers';

// Stats Card Component
function StatsCard({
  title,
  value,
  icon: Icon,
  iconColor = 'text-muted-foreground',
  valueColor = '',
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  iconColor?: string;
  valueColor?: string;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className={`text-2xl font-bold ${valueColor}`}>{value}</p>
          </div>
          <Icon className={`h-8 w-8 ${iconColor}`} />
        </div>
      </CardContent>
    </Card>
  );
}

// Main Component
export function OffersManagement() {
  // Hooks
  const {
    offers,
    stats,
    loading,
    saving,
    filters,
    fetchOffers,
    createOffer,
    updateOffer,
    deleteOffer,
    toggleStatus,
    setFilters,
  } = useOffers({ autoFetch: true });
  
  const {
    formData,
    errors,
    updateField,
    reset: resetForm,
    validate,
    populateFromOffer,
  } = useOfferForm();
  
  // Dialog state
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  
  // Handlers
  const handleCreateOpen = useCallback(() => {
    resetForm();
    setShowCreateDialog(true);
  }, [resetForm]);
  
  const handleEditOpen = useCallback((offer: Offer) => {
    setSelectedOffer(offer);
    populateFromOffer(offer);
    setShowEditDialog(true);
  }, [populateFromOffer]);
  
  const handleCreateSubmit = useCallback(async () => {
    if (!validate()) return;
    
    const success = await createOffer(formData);
    if (success) {
      setShowCreateDialog(false);
      resetForm();
    }
  }, [formData, validate, createOffer, resetForm]);
  
  const handleEditSubmit = useCallback(async () => {
    if (!selectedOffer || !validate()) return;
    
    const success = await updateOffer(selectedOffer.id, formData);
    if (success) {
      setShowEditDialog(false);
      setSelectedOffer(null);
      resetForm();
    }
  }, [selectedOffer, formData, validate, updateOffer, resetForm]);
  
  const handleDelete = useCallback(async (offer: Offer) => {
    if (!confirm(`Are you sure you want to delete offer "${offer.name}"?`)) return;
    await deleteOffer(offer.id);
  }, [deleteOffer]);
  
  const handleToggleStatus = useCallback(async (offer: Offer, status: string) => {
    await toggleStatus(offer.id, status);
  }, [toggleStatus]);
  
  const handleCopyCode = useCallback((code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Offer code copied to clipboard');
  }, []);
  
  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Gift className="h-6 w-6 text-orange-500" />
            Offers & Discounts
          </h1>
          <p className="text-muted-foreground">Manage promotional offers, discounts, and flash sales</p>
        </div>
        <Button onClick={handleCreateOpen} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Offer
        </Button>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Offers"
          value={stats?.totalOffers || 0}
          icon={Gift}
        />
        <StatsCard
          title="Active Offers"
          value={stats?.activeOffers || 0}
          icon={CheckCircle}
          iconColor="text-green-500"
          valueColor="text-green-600"
        />
        <StatsCard
          title="Total Savings"
          value={formatCurrency(stats?.totalSavings || 0)}
          icon={DollarSign}
          iconColor="text-blue-500"
        />
        <StatsCard
          title="Total Usage"
          value={stats?.totalUsage || 0}
          icon={Users}
          iconColor="text-purple-500"
        />
      </div>
      
      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search offers..."
                value={filters.search}
                onChange={(e) => setFilters({ search: e.target.value })}
                className="pl-10"
              />
            </div>
            
            <Select
              value={filters.status}
              onValueChange={(value) => setFilters({ status: value })}
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {OFFER_STATUS_CONFIG.map(s => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select
              value={filters.type}
              onValueChange={(value) => setFilters({ type: value })}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {OFFER_TYPES.map(t => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      
      {/* Offers List */}
      <div className="grid gap-4">
        {loading ? (
          <Card>
            <CardContent className="py-12 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
              <p className="mt-4 text-muted-foreground">Loading offers...</p>
            </CardContent>
          </Card>
        ) : offers.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Gift className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No offers found</h3>
              <p className="text-muted-foreground mb-4">
                {filters.search || filters.status !== 'all' || filters.type !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Create your first offer to get started'}
              </p>
              {!filters.search && filters.status === 'all' && filters.type === 'all' && (
                <Button onClick={handleCreateOpen}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Offer
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          offers.map(offer => (
            <OfferCard
              key={offer.id}
              offer={offer}
              onEdit={handleEditOpen}
              onDelete={handleDelete}
              onToggleStatus={handleToggleStatus}
              onCopyCode={handleCopyCode}
            />
          ))
        )}
      </div>
      
      {/* Create Dialog */}
      <OfferForm
        open={showCreateDialog}
        onOpenChange={(open) => {
          setShowCreateDialog(open);
          if (!open) resetForm();
        }}
        mode="create"
        formData={formData}
        errors={errors}
        saving={saving}
        onUpdateField={updateField}
        onSubmit={handleCreateSubmit}
      />
      
      {/* Edit Dialog */}
      <OfferForm
        open={showEditDialog}
        onOpenChange={(open) => {
          setShowEditDialog(open);
          if (!open) {
            setSelectedOffer(null);
            resetForm();
          }
        }}
        mode="edit"
        formData={formData}
        errors={errors}
        saving={saving}
        onUpdateField={updateField}
        onSubmit={handleEditSubmit}
      />
    </div>
  );
}

export default OffersManagement;
