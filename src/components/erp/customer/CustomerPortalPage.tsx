'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Home, IndianRupee, FileText, MessageSquare, Download, Users,
  Calendar, Building2, Target, Eye, ChevronRight, Plus, Phone,
  CheckCircle2, AlertCircle, Upload, TrendingUp,
  CreditCard, Bell, User, Settings, Search, PenTool, Shield,
  Fingerprint, Clock, ExternalLink, Lock, Smartphone, Wallet, Building,
  Loader2, AlertTriangle
} from 'lucide-react';

// Payment Gateway Configuration
const paymentGateways = [
  { id: 'RAZORPAY', name: 'Razorpay', icon: Building, color: 'text-blue-600' },
  { id: 'PAYTM', name: 'PayTM', icon: Wallet, color: 'text-blue-500' },
  { id: 'PHONEPE', name: 'PhonePe', icon: Smartphone, color: 'text-purple-600' },
];

export function CustomerPortalPage() {
  // State
  const [activePayment, setActivePayment] = useState<string | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showSignatureDialog, setShowSignatureDialog] = useState(false);
  const [selectedGateway, setSelectedGateway] = useState('RAZORPAY');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [signatureProcessing, setSignatureProcessing] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');

  // Mock customer data - In production, this would come from API
  const customer = {
    id: 'cust-001',
    name: 'Rajesh Kumar',
    email: 'rajesh.kumar@email.com',
    phone: '+91-98765-43210',
    booking: {
      id: 'bk-001',
      project: 'Green Valley',
      tower: 'Tower A',
      unit: 'A-301',
      configuration: '3 BHK',
      area: 1450,
      totalAmount: 8500000,
      paidAmount: 4250000,
      outstandingAmount: 4250000,
      bookingDate: '2024-01-15',
      expectedPossession: '2025-12-31',
      constructionProgress: 65,
    },
    payments: [
      { id: '1', milestone: 'Booking Amount', amount: 850000, status: 'PAID', date: '2024-01-15', receiptNo: 'RCP-001' },
      { id: '2', milestone: 'Agreement', amount: 1700000, status: 'PAID', date: '2024-02-15', receiptNo: 'RCP-002' },
      { id: '3', milestone: 'Foundation', amount: 1700000, status: 'PAID', date: '2024-03-15', receiptNo: 'RCP-003' },
      { id: '4', milestone: 'First Slab', amount: 850000, status: 'DUE', dueDate: '2024-05-15', receiptNo: null },
      { id: '5', milestone: 'Brickwork', amount: 850000, status: 'UPCOMING', dueDate: '2024-07-15', receiptNo: null },
    ],
    documents: [
      { id: '1', name: 'Booking Receipt', status: 'AVAILABLE', date: '2024-01-15', type: 'receipt', signed: true },
      { id: '2', name: 'Sale Agreement', status: 'PENDING_SIGNATURE', date: '2024-02-20', type: 'agreement', signed: false },
      { id: '3', name: 'Payment Receipts', status: 'AVAILABLE', date: '2024-03-15', type: 'receipt', signed: true },
      { id: '4', name: 'KYC Documents', status: 'PENDING_SIGNATURE', date: '2024-02-10', type: 'kyc', signed: false },
    ],
    signatures: [
      { id: 'sig-1', documentName: 'Sale Agreement', status: 'PENDING', createdAt: '2024-01-20', expiresAt: '2024-02-20' },
    ],
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Handle payment
  const handlePayment = async () => {
    try {
      setPaymentProcessing(true);
      
      // In production, this would call the payment gateway API
      const response = await fetch('/api/payments/gateway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          amount: customer.booking.outstandingAmount,
          currency: 'INR',
          gateway: selectedGateway,
          bookingId: customer.booking.id,
          customerId: customer.id,
          customerEmail: customer.email,
          customerPhone: customer.phone,
          customerName: customer.name,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        // In production, redirect to payment gateway
        // For demo, simulate success
        setTimeout(() => {
          setPaymentProcessing(false);
          setShowPaymentDialog(false);
        }, 2000);
      }
    } catch (error) {
      setPaymentProcessing(false);
      console.error('Payment error:', error);
    }
  };

  // Handle signature initiation
  const handleSignatureInitiate = async () => {
    try {
      setSignatureProcessing(true);
      
      // Simulate OTP sending
      setTimeout(() => {
        setOtpSent(true);
        setSignatureProcessing(false);
      }, 1500);
    } catch (error) {
      setSignatureProcessing(false);
    }
  };

  // Verify OTP and sign
  const handleVerifyOtp = async () => {
    try {
      setSignatureProcessing(true);
      
      // Simulate OTP verification
      setTimeout(() => {
        setSignatureProcessing(false);
        setShowSignatureDialog(false);
        setOtpSent(false);
        setOtp('');
      }, 1500);
    } catch (error) {
      setSignatureProcessing(false);
    }
  };

  // Get due payments
  const duePayments = customer.payments.filter(p => p.status === 'DUE');
  const pendingSignatures = customer.documents.filter(d => d.status === 'PENDING_SIGNATURE');

  return (
    <div className="space-y-6">
      {/* Alert for pending actions */}
      {(duePayments.length > 0 || pendingSignatures.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {duePayments.length > 0 && (
            <Alert className="border-orange-200 bg-orange-50">
              <AlertCircle className="h-4 w-4 text-orange-600" />
              <AlertTitle className="text-orange-800">Payment Due</AlertTitle>
              <AlertDescription className="text-orange-700">
                You have {duePayments.length} payment(s) due. Total: {formatCurrency(duePayments.reduce((sum, p) => sum + p.amount, 0))}
                <Button 
                  variant="link" 
                  className="p-0 h-auto ml-2 text-orange-800"
                  onClick={() => setShowPaymentDialog(true)}
                >
                  Pay Now
                </Button>
              </AlertDescription>
            </Alert>
          )}
          
          {pendingSignatures.length > 0 && (
            <Alert className="border-blue-200 bg-blue-50">
              <PenTool className="h-4 w-4 text-blue-600" />
              <AlertTitle className="text-blue-800">Signature Required</AlertTitle>
              <AlertDescription className="text-blue-700">
                {pendingSignatures.length} document(s) awaiting your signature
                <Button 
                  variant="link" 
                  className="p-0 h-auto ml-2 text-blue-800"
                  onClick={() => setShowSignatureDialog(true)}
                >
                  Sign Now
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {/* Welcome Header */}
      <Card className="bg-gradient-to-r from-teal-500 to-cyan-600 text-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 bg-white/20">
                <AvatarFallback className="text-xl text-teal-600">
                  {customer.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold">Welcome, {customer.name}</h1>
                <p className="text-white/80">{customer.email} • {customer.phone}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-white/80">Your Unit</p>
              <p className="text-xl font-bold">{customer.booking.unit}</p>
              <p className="text-sm">{customer.booking.project}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Booking & Payment Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Home className="h-5 w-5" />Booking Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div><p className="text-sm text-muted-foreground">Project</p><p className="font-medium">{customer.booking.project}</p></div>
              <div><p className="text-sm text-muted-foreground">Unit</p><p className="font-medium">{customer.booking.unit}</p></div>
              <div><p className="text-sm text-muted-foreground">Type</p><p className="font-medium">{customer.booking.configuration}</p></div>
              <div><p className="text-sm text-muted-foreground">Area</p><p className="font-medium">{customer.booking.area} sq.ft</p></div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Payment Progress</span>
                <span className="text-sm font-medium">{formatCurrency(customer.booking.paidAmount)} / {formatCurrency(customer.booking.totalAmount)}</span>
              </div>
              <Progress value={(customer.booking.paidAmount / customer.booking.totalAmount) * 100} className="h-3" />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Outstanding: {formatCurrency(customer.booking.outstandingAmount)}</span>
                <Button size="sm" onClick={() => setShowPaymentDialog(true)}>
                  <CreditCard className="h-4 w-4 mr-2" />Pay Now
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" />Construction</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <div className="text-4xl font-bold text-teal-600">{customer.booking.constructionProgress}%</div>
              <p className="text-sm text-muted-foreground">Complete</p>
            </div>
            <Progress value={customer.booking.constructionProgress} className="h-2" />
            <div className="text-sm">
              <div className="flex justify-between mb-1"><span>Possession</span><span>{new Date(customer.booking.expectedPossession).toLocaleDateString()}</span></div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setShowPaymentDialog(true)}>
          <CardContent className="p-4 text-center">
            <CreditCard className="h-8 w-8 mx-auto mb-2 text-teal-600" />
            <p className="font-medium">Make Payment</p>
            <p className="text-xs text-muted-foreground">Pay your dues online</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setShowSignatureDialog(true)}>
          <CardContent className="p-4 text-center">
            <PenTool className="h-8 w-8 mx-auto mb-2 text-blue-600" />
            <p className="font-medium">Sign Documents</p>
            <p className="text-xs text-muted-foreground">{pendingSignatures.length} pending</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-4 text-center">
            <FileText className="h-8 w-8 mx-auto mb-2 text-purple-600" />
            <p className="font-medium">Documents</p>
            <p className="text-xs text-muted-foreground">View all documents</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-4 text-center">
            <MessageSquare className="h-8 w-8 mx-auto mb-2 text-orange-600" />
            <p className="font-medium">Support</p>
            <p className="text-xs text-muted-foreground">Get help</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="payments">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
          <TabsTrigger value="profile">Profile</TabsTrigger>
        </TabsList>

        <TabsContent value="payments" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Payment Schedule</CardTitle>
                <CardDescription>Track your payment milestones</CardDescription>
              </div>
              <Button onClick={() => setShowPaymentDialog(true)}>
                <CreditCard className="h-4 w-4 mr-2" />Pay Now
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Milestone</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Receipt</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customer.payments.map(p => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.milestone}</TableCell>
                      <TableCell>{formatCurrency(p.amount)}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={p.status === 'PAID' ? 'default' : p.status === 'DUE' ? 'destructive' : 'secondary'} 
                          className={p.status === 'PAID' ? 'bg-green-600' : ''}
                        >
                          {p.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(p.date || p.dueDate || '').toLocaleDateString()}</TableCell>
                      <TableCell>
                        {p.receiptNo ? (
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4 mr-1" />{p.receiptNo}
                          </Button>
                        ) : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        {p.status === 'DUE' && (
                          <Button size="sm" onClick={() => {
                            setActivePayment(p.id);
                            setShowPaymentDialog(true);
                          }}>
                            Pay Now
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Documents</CardTitle>
                <CardDescription>Your agreements and receipts</CardDescription>
              </div>
              <Button variant="outline" size="sm"><Upload className="h-4 w-4 mr-2" />Upload</Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customer.documents.map(d => (
                    <TableRow key={d.id}>
                      <TableCell className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        {d.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{d.type}</Badge>
                      </TableCell>
                      <TableCell>
                        {d.status === 'PENDING_SIGNATURE' ? (
                          <Badge className="bg-orange-500">
                            <PenTool className="h-3 w-3 mr-1" />Signature Required
                          </Badge>
                        ) : (
                          <Badge className="bg-green-600">{d.status}</Badge>
                        )}
                      </TableCell>
                      <TableCell>{d.date ? new Date(d.date).toLocaleDateString() : '-'}</TableCell>
                      <TableCell className="text-right">
                        {d.status === 'PENDING_SIGNATURE' ? (
                          <Button size="sm" onClick={() => setShowSignatureDialog(true)}>
                            <PenTool className="h-4 w-4 mr-2" />Sign
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="support" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Support Tickets</CardTitle>
                <CardDescription>Get help with your queries</CardDescription>
              </div>
              <Button size="sm"><MessageSquare className="h-4 w-4 mr-2" />New Ticket</Button>
            </CardHeader>
            <CardContent className="text-center py-8">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No active support tickets</p>
              <p className="text-sm text-muted-foreground mt-1">Create a new ticket if you need assistance</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="profile" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile & Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <h4 className="font-medium">Personal Information</h4>
                  <div className="grid gap-3">
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label className="text-muted-foreground">Name</Label>
                      <span className="col-span-2 font-medium">{customer.name}</span>
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label className="text-muted-foreground">Email</Label>
                      <span className="col-span-2 font-medium">{customer.email}</span>
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label className="text-muted-foreground">Phone</Label>
                      <span className="col-span-2 font-medium">{customer.phone}</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="font-medium">Verification Status</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-green-600" />
                        <span>KYC Verification</span>
                      </div>
                      <Badge className="bg-green-600">Verified</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-2">
                        <Fingerprint className="h-4 w-4 text-green-600" />
                        <span>Aadhaar eSign</span>
                      </div>
                      <Badge className="bg-green-600">Active</Badge>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />Make Payment
            </DialogTitle>
            <DialogDescription>
              Choose your preferred payment method
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Payment Summary */}
            <div className="bg-muted/50 rounded-lg p-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Outstanding Amount</span>
                <span className="text-2xl font-bold">{formatCurrency(customer.booking.outstandingAmount)}</span>
              </div>
              <Separator className="my-3" />
              <div className="text-sm text-muted-foreground">
                {customer.booking.project} - Unit {customer.booking.unit}
              </div>
            </div>

            {/* Payment Gateway Selection */}
            <div className="space-y-3">
              <Label>Select Payment Method</Label>
              <div className="grid grid-cols-3 gap-3">
                {paymentGateways.map((gateway) => (
                  <Button
                    key={gateway.id}
                    type="button"
                    variant={selectedGateway === gateway.id ? 'default' : 'outline'}
                    className="h-auto py-4 flex-col"
                    onClick={() => setSelectedGateway(gateway.id)}
                  >
                    <gateway.icon className={`h-6 w-6 mb-2 ${gateway.color}`} />
                    <span className="text-xs">{gateway.name}</span>
                  </Button>
                ))}
              </div>
            </div>

            {/* Amount Input */}
            <div className="grid gap-2">
              <Label>Amount to Pay</Label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="number"
                  className="pl-10"
                  defaultValue={customer.booking.outstandingAmount}
                />
              </div>
            </div>

            {/* Security Notice */}
            <Alert>
              <Lock className="h-4 w-4" />
              <AlertTitle>Secure Payment</AlertTitle>
              <AlertDescription>
                Your payment is secured with 256-bit SSL encryption
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handlePayment} disabled={paymentProcessing}>
              {paymentProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Pay {formatCurrency(customer.booking.outstandingAmount)}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Signature Dialog */}
      <Dialog open={showSignatureDialog} onOpenChange={setShowSignatureDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PenTool className="h-5 w-5" />Digital Signature
            </DialogTitle>
            <DialogDescription>
              Sign documents securely using Aadhaar eSign
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Documents to Sign */}
            <div className="space-y-3">
              <Label>Documents Awaiting Signature</Label>
              {pendingSignatures.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span>{doc.name}</span>
                  </div>
                  <Badge variant="outline">{doc.type}</Badge>
                </div>
              ))}
            </div>

            {!otpSent ? (
              <>
                {/* Signature Method */}
                <div className="space-y-3">
                  <Label>Signature Method</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <Button variant="outline" className="h-auto py-4 flex-col justify-start">
                      <Fingerprint className="h-6 w-6 mb-2 text-blue-600" />
                      <span className="font-medium">Aadhaar eSign</span>
                      <span className="text-xs text-muted-foreground">Fast & Secure</span>
                    </Button>
                    <Button variant="outline" className="h-auto py-4 flex-col justify-start">
                      <Smartphone className="h-6 w-6 mb-2 text-green-600" />
                      <span className="font-medium">OTP Verification</span>
                      <span className="text-xs text-muted-foreground">Via registered mobile</span>
                    </Button>
                  </div>
                </div>

                {/* Aadhaar Details */}
                <div className="grid gap-2">
                  <Label>Aadhaar Number</Label>
                  <Input type="text" placeholder="XXXX XXXX XXXX" maxLength={14} />
                  <p className="text-xs text-muted-foreground">
                    Your Aadhaar details are encrypted and secure
                  </p>
                </div>
              </>
            ) : (
              <>
                {/* OTP Input */}
                <div className="space-y-4">
                  <Alert>
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertTitle>OTP Sent</AlertTitle>
                    <AlertDescription>
                      Please enter the OTP sent to your registered mobile number
                    </AlertDescription>
                  </Alert>
                  <div className="grid gap-2">
                    <Label>Enter OTP</Label>
                    <Input
                      type="text"
                      placeholder="Enter 6-digit OTP"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Legal Notice */}
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertTitle>Legal Notice</AlertTitle>
              <AlertDescription className="text-xs">
                By signing, you agree that this digital signature is legally binding under the Information Technology Act, 2000. Your IP address and timestamp will be recorded.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowSignatureDialog(false);
              setOtpSent(false);
              setOtp('');
            }}>
              Cancel
            </Button>
            {!otpSent ? (
              <Button onClick={handleSignatureInitiate} disabled={signatureProcessing}>
                {signatureProcessing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    <Fingerprint className="mr-2 h-4 w-4" />
                    Send OTP
                  </>
                )}
              </Button>
            ) : (
              <Button onClick={handleVerifyOtp} disabled={signatureProcessing || otp.length !== 6}>
                {signatureProcessing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <PenTool className="mr-2 h-4 w-4" />
                    Sign Documents
                  </>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default CustomerPortalPage;
