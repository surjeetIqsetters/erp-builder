'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Home, IndianRupee, FileText, Calendar, CreditCard, Download,
  CheckCircle, AlertTriangle
} from 'lucide-react';
import { format } from 'date-fns';
import { useDataFetch, usePayments, useCustomerBookings } from '@/hooks/use-erp-api';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function MyBookingPage() {
  const { data: bookingsData, isLoading: bookingsLoading } = useDataFetch<{ bookings: any[] }>({
    endpoint: '/bookings',
    params: { limit: 1 },
  });
  
  const bookings = bookingsData?.bookings || [];
  const booking = bookings[0] || null;
  
  const { data: paymentsData, isLoading: paymentsLoading } = useDataFetch<{ payments: any[] }>({
    endpoint: booking ? `/bookings/${booking.id}/payments` : '/bookings',
    enabled: !!booking,
  });
  
  const { data: docsData, isLoading: docsLoading } = useDataFetch<{ documents: any[] }>({
    endpoint: booking ? `/customers/documents` : '/customers',
    enabled: !!booking,
  });

  const payments = paymentsData?.payments || [];
  const documents = docsData?.documents || [];
  const [activeTab, setActiveTab] = useState('overview');

  const isLoading = bookingsLoading || paymentsLoading || docsLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-48 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Booking</h1>
          <p className="text-gray-500">View your property booking details</p>
        </div>
        <Card>
          <CardContent className="p-12 text-center">
            <Home className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No Booking Found</h3>
            <p className="text-muted-foreground">You don't have any active bookings yet.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const paidAmount = booking.paidAmount || payments.filter((p: any) => p.status === 'PAID').reduce((sum: number, p: any) => sum + (p.paidAmount || p.amount || 0), 0);
  const totalAmount = booking.totalAmount || booking.agreementValue || 0;
  const paymentProgress = totalAmount > 0 ? (paidAmount / totalAmount) * 100 : 0;
  const nextPayment = payments.find((p: any) => p.status !== 'PAID');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Booking</h1>
        <p className="text-gray-500">Booking #{booking.bookingNumber}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Home className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Unit</p>
                <p className="text-lg font-bold">{booking.property?.unitNumber || booking.unitNumber || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <IndianRupee className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Value</p>
                <p className="text-lg font-bold">{formatCurrency(totalAmount)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <CreditCard className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Paid</p>
                <p className="text-lg font-bold">{formatCurrency(paidAmount)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <CreditCard className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-lg font-bold">{formatCurrency(totalAmount - paidAmount)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payment Progress */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Payment Progress</span>
            <span className="text-sm text-muted-foreground">{paymentProgress.toFixed(1)}%</span>
          </div>
          <Progress value={paymentProgress} className="h-2" />
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Property Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Project</p>
                    <p className="font-medium">{booking.property?.project?.name || booking.project?.name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Unit</p>
                    <p className="font-medium">{booking.property?.unitNumber || booking.unit?.number || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Configuration</p>
                    <p className="font-medium">{booking.property?.configuration || booking.unit?.configuration || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Area</p>
                    <p className="font-medium">{booking.property?.superArea || booking.unit?.area || 'N/A'} sq ft</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Booking Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <Badge className={booking.status === 'CONFIRMED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                      {booking.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Booking Date</p>
                    <p className="font-medium">{booking.createdAt ? format(new Date(booking.createdAt), 'dd MMM yyyy') : 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Expected Possession</p>
                    <p className="font-medium">{booking.expectedPossession ? format(new Date(booking.expectedPossession), 'dd MMM yyyy') : booking.property?.project?.expectedCompletion ? format(new Date(booking.property.project.expectedCompletion), 'dd MMM yyyy') : 'N/A'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment Schedule</CardTitle>
              <CardDescription>Track your payment milestones</CardDescription>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">No payment records found.</p>
              ) : (
                <div className="space-y-4">
                  {payments.map((payment: any) => (
                    <div key={payment.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-full ${payment.status === 'PAID' ? 'bg-green-100' : payment.status === 'OVERDUE' ? 'bg-red-100' : 'bg-yellow-100'}`}>
                          {payment.status === 'PAID' ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : payment.status === 'OVERDUE' ? (
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                          ) : (
                            <Calendar className="h-4 w-4 text-yellow-600" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{payment.paymentType || payment.milestone || 'Payment'}</p>
                          <p className="text-sm text-muted-foreground">
                            Due: {payment.dueDate ? format(new Date(payment.dueDate), 'dd MMM yyyy') : 'N/A'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatCurrency(payment.amount || 0)}</p>
                        <Badge className={
                          payment.status === 'PAID' ? 'bg-green-100 text-green-800' :
                          payment.status === 'OVERDUE' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }>
                          {payment.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Documents</CardTitle>
              <CardDescription>Related documents for your booking</CardDescription>
            </CardHeader>
            <CardContent>
              {documents.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">No documents found.</p>
              ) : (
                <div className="space-y-3">
                  {documents.map((doc: any) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{doc.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {doc.createdAt ? format(new Date(doc.createdAt), 'dd MMM yyyy') : 'N/A'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={
                          doc.status === 'VERIFIED' ? 'bg-green-100 text-green-800' :
                          doc.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }>
                          {doc.status}
                        </Badge>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
