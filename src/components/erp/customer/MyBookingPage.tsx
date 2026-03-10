'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Home, IndianRupee, FileText, Calendar, CreditCard, Download,
  Phone, Mail, MapPin, Building, Clock, CheckCircle, AlertTriangle,
  MessageSquare, Bell, User, ChevronRight, Upload
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface Booking {
  id: string;
  bookingNumber: string;
  project: { name: string; location: string };
  unit: { number: string; configuration: string; area: number; floor: number };
  totalAmount: number;
  paidAmount: number;
  status: string;
  bookingDate: Date;
  expectedPossession: Date;
}

interface Payment {
  id: string;
  milestone: string;
  amount: number;
  paidAmount: number;
  dueDate: Date;
  status: 'PAID' | 'PENDING' | 'OVERDUE';
}

interface Document {
  id: string;
  name: string;
  category: string;
  uploadedAt: Date;
  status: 'VERIFIED' | 'PENDING' | 'REJECTED';
}

// Mock data
const mockBooking: Booking = {
  id: 'B001',
  bookingNumber: 'BK-2024-001',
  project: { name: 'Green Valley', location: 'Whitefield, Bangalore' },
  unit: { number: 'A-301', configuration: '3 BHK', area: 1450, floor: 3 },
  totalAmount: 8500000,
  paidAmount: 4250000,
  status: 'CONFIRMED',
  bookingDate: new Date('2024-01-15'),
  expectedPossession: new Date('2025-12-31'),
};

const mockPayments: Payment[] = [
  { id: '1', milestone: 'Booking Amount', amount: 850000, paidAmount: 850000, dueDate: new Date('2024-01-15'), status: 'PAID' },
  { id: '2', milestone: 'Agreement Signing', amount: 1700000, paidAmount: 1700000, dueDate: new Date('2024-02-15'), status: 'PAID' },
  { id: '3', milestone: 'Foundation Complete', amount: 1700000, paidAmount: 1700000, dueDate: new Date('2024-03-20'), status: 'PAID' },
  { id: '4', milestone: 'First Floor Slab', amount: 850000, paidAmount: 0, dueDate: new Date('2024-05-15'), status: 'PENDING' },
  { id: '5', milestone: 'Brick Work Complete', amount: 850000, paidAmount: 0, dueDate: new Date('2024-07-20'), status: 'PENDING' },
  { id: '6', milestone: 'Plumbing & Electrical', amount: 850000, paidAmount: 0, dueDate: new Date('2024-09-15'), status: 'PENDING' },
  { id: '7', milestone: 'Flooring Complete', amount: 850000, paidAmount: 0, dueDate: new Date('2024-11-20'), status: 'PENDING' },
  { id: '8', milestone: 'Possession', amount: 900000, paidAmount: 0, dueDate: new Date('2025-12-31'), status: 'PENDING' },
];

const mockDocuments: Document[] = [
  { id: '1', name: 'Booking Receipt', category: 'Booking', uploadedAt: new Date('2024-01-16'), status: 'VERIFIED' },
  { id: '2', name: 'Agreement Copy', category: 'Legal', uploadedAt: new Date('2024-02-16'), status: 'VERIFIED' },
  { id: '3', name: 'Payment Schedule', category: 'Finance', uploadedAt: new Date('2024-01-16'), status: 'VERIFIED' },
  { id: '4', name: 'Allotment Letter', category: 'Booking', uploadedAt: new Date('2024-01-20'), status: 'VERIFIED' },
  { id: '5', name: 'Possession Letter', category: 'Legal', uploadedAt: new Date('2024-01-01'), status: 'PENDING' },
];

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function MyBookingPage() {
  const [booking] = useState<Booking>(mockBooking);
  const [payments] = useState<Payment[]>(mockPayments);
  const [documents] = useState<Document[]>(mockDocuments);
  const [activeTab, setActiveTab] = useState('overview');

  const paymentProgress = (booking.paidAmount / booking.totalAmount) * 100;
  const nextPayment = payments.find(p => p.status === 'PENDING');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Booking</h1>
          <p className="text-gray-500">Booking #{booking.bookingNumber}</p>
        </div>
        <Badge variant="default" className="bg-green-600 text-base px-4 py-1">
          {booking.status}
        </Badge>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="construction">Construction</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6 mt-6">
          {/* Booking Summary Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Home className="h-5 w-5" />
                Property Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <p className="text-sm text-muted-foreground">Project</p>
                  <p className="font-semibold">{booking.project.name}</p>
                  <p className="text-sm text-muted-foreground">{booking.project.location}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Unit Number</p>
                  <p className="font-semibold">{booking.unit.number}</p>
                  <p className="text-sm text-muted-foreground">Floor {booking.unit.floor}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Configuration</p>
                  <p className="font-semibold">{booking.unit.configuration}</p>
                  <p className="text-sm text-muted-foreground">{booking.unit.area.toLocaleString()} sq.ft</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Expected Possession</p>
                  <p className="font-semibold">{format(booking.expectedPossession, 'MMM yyyy')}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IndianRupee className="h-5 w-5" />
                  Payment Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Total Amount</span>
                    <span className="font-medium">{formatCurrency(booking.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Amount Paid</span>
                    <span className="font-medium text-green-600">{formatCurrency(booking.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Balance</span>
                    <span className="font-medium text-orange-600">{formatCurrency(booking.totalAmount - booking.paidAmount)}</span>
                  </div>
                </div>
                <Separator />
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Progress</span>
                    <span>{paymentProgress.toFixed(0)}%</span>
                  </div>
                  <Progress value={paymentProgress} className="h-2" />
                </div>
                {nextPayment && (
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-sm text-muted-foreground">Next Payment Due</p>
                    <p className="font-semibold">{formatCurrency(nextPayment.amount)}</p>
                    <p className="text-sm text-blue-600">{format(nextPayment.dueDate, 'dd MMM yyyy')}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Important Dates
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-sm">Booking Date</span>
                  </div>
                  <span className="font-medium">{format(booking.bookingDate, 'dd MMM yyyy')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-sm">Agreement Signed</span>
                  </div>
                  <span className="font-medium">{format(new Date('2024-02-20'), 'dd MMM yyyy')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-600" />
                    <span className="text-sm">Expected Possession</span>
                  </div>
                  <span className="font-medium">{format(booking.expectedPossession, 'dd MMM yyyy')}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Button className="h-auto py-4 flex-col gap-2" variant="outline">
                  <IndianRupee className="h-5 w-5" />
                  <span>Pay Now</span>
                </Button>
                <Button className="h-auto py-4 flex-col gap-2" variant="outline">
                  <Download className="h-5 w-5" />
                  <span>Download Receipt</span>
                </Button>
                <Button className="h-auto py-4 flex-col gap-2" variant="outline">
                  <FileText className="h-5 w-5" />
                  <span>View Agreement</span>
                </Button>
                <Button className="h-auto py-4 flex-col gap-2" variant="outline">
                  <MessageSquare className="h-5 w-5" />
                  <span>Support</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment Schedule</CardTitle>
              <CardDescription>Construction-linked payment plan</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {payments.map((payment, index) => (
                  <div 
                    key={payment.id}
                    className={`flex items-center gap-4 p-4 rounded-lg border ${
                      payment.status === 'PAID' ? 'bg-green-50 border-green-200' :
                      payment.status === 'OVERDUE' ? 'bg-red-50 border-red-200' :
                      'bg-gray-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      payment.status === 'PAID' ? 'bg-green-600 text-white' :
                      payment.status === 'OVERDUE' ? 'bg-red-600 text-white' :
                      'bg-gray-300'
                    }`}>
                      {payment.status === 'PAID' ? (
                        <CheckCircle className="h-5 w-5" />
                      ) : (
                        <span>{index + 1}</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{payment.milestone}</p>
                      <p className="text-sm text-muted-foreground">Due: {format(payment.dueDate, 'dd MMM yyyy')}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatCurrency(payment.amount)}</p>
                      {payment.paidAmount > 0 && payment.paidAmount < payment.amount && (
                        <p className="text-sm text-green-600">Paid: {formatCurrency(payment.paidAmount)}</p>
                      )}
                    </div>
                    <Badge variant={payment.status === 'PAID' ? 'default' : 'secondary'}>
                      {payment.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Pay Now Card */}
          {nextPayment && (
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Next Payment Due</p>
                    <p className="text-xl font-bold">{formatCurrency(nextPayment.amount)}</p>
                    <p className="text-sm text-blue-600">{nextPayment.milestone} - {format(nextPayment.dueDate, 'dd MMM yyyy')}</p>
                  </div>
                  <Button size="lg">
                    <CreditCard className="h-5 w-5 mr-2" />
                    Pay Now
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-6 mt-6">
          <div className="flex justify-end">
            <Button variant="outline">
              <Upload className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
          </div>
          <Card>
            <CardContent className="p-0">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    <th className="text-left p-4">Document Name</th>
                    <th className="text-left p-4">Category</th>
                    <th className="text-left p-4">Uploaded</th>
                    <th className="text-left p-4">Status</th>
                    <th className="text-left p-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => (
                    <tr key={doc.id} className="border-t">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          {doc.name}
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge variant="outline">{doc.category}</Badge>
                      </td>
                      <td className="p-4 text-sm text-muted-foreground">
                        {format(doc.uploadedAt, 'dd MMM yyyy')}
                      </td>
                      <td className="p-4">
                        <Badge variant={doc.status === 'VERIFIED' ? 'default' : 'secondary'}>
                          {doc.status}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Construction Tab */}
        <TabsContent value="construction" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Construction Progress</CardTitle>
              <CardDescription>Track the progress of your property</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex justify-between mb-2">
                  <span>Overall Progress</span>
                  <span className="font-medium">45%</span>
                </div>
                <Progress value={45} className="h-3" />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { stage: 'Foundation', status: 'Completed', progress: 100 },
                  { stage: 'Structure', status: 'In Progress', progress: 60 },
                  { stage: 'Brickwork', status: 'Pending', progress: 0 },
                  { stage: 'Plumbing & Electrical', status: 'Pending', progress: 0 },
                  { stage: 'Flooring', status: 'Pending', progress: 0 },
                  { stage: 'Finishing', status: 'Pending', progress: 0 },
                ].map((item, i) => (
                  <div key={i} className="p-4 border rounded-lg">
                    <div className="flex justify-between mb-2">
                      <span className="font-medium">{item.stage}</span>
                      <Badge variant={item.status === 'Completed' ? 'default' : 'secondary'}>
                        {item.status}
                      </Badge>
                    </div>
                    <Progress value={item.progress} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
