'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  FileCheck, Search, Eye, Download, Plus, Clock, CheckCircle,
  IndianRupee, Calendar, Building, Send, AlertTriangle
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface Invoice {
  id: string;
  invoiceNumber: string;
  poNumber: string;
  project: string;
  description: string;
  amount: number;
  gstAmount: number;
  totalAmount: number;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PAID' | 'REJECTED';
  invoiceDate: Date;
  dueDate: Date;
  paidDate?: Date;
  paymentReference?: string;
  notes?: string;
}

// Mock data
const mockInvoices: Invoice[] = [
  {
    id: '1',
    invoiceNumber: 'INV-2024-001',
    poNumber: 'PO-2024-001',
    project: 'Green Valley - Tower A',
    description: 'Cement Supply - March 2024',
    amount: 225000,
    gstAmount: 40500,
    totalAmount: 265500,
    status: 'PAID',
    invoiceDate: new Date('2024-03-05'),
    dueDate: new Date('2024-03-20'),
    paidDate: new Date('2024-03-18'),
    paymentReference: 'NEFT-123456789',
  },
  {
    id: '2',
    invoiceNumber: 'INV-2024-002',
    poNumber: 'PO-2024-003',
    project: 'Green Valley - Tower A',
    description: 'Bricks Supply - February 2024',
    amount: 400000,
    gstAmount: 72000,
    totalAmount: 472000,
    status: 'APPROVED',
    invoiceDate: new Date('2024-02-25'),
    dueDate: new Date('2024-03-15'),
  },
  {
    id: '3',
    invoiceNumber: 'INV-2024-003',
    poNumber: 'PO-2024-002',
    project: 'Sunrise Heights',
    description: 'Steel Supply - March 2024',
    amount: 650000,
    gstAmount: 117000,
    totalAmount: 767000,
    status: 'SUBMITTED',
    invoiceDate: new Date('2024-03-15'),
    dueDate: new Date('2024-03-30'),
  },
];

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function VendorInvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>(mockInvoices);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [newInvoice, setNewInvoice] = useState({
    poNumber: '',
    description: '',
    amount: '',
    notes: '',
  });

  const filteredInvoices = invoices.filter(inv =>
    inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inv.poNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inv.project.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: invoices.length,
    pending: invoices.filter(i => i.status === 'SUBMITTED' || i.status === 'APPROVED').length,
    paid: invoices.filter(i => i.status === 'PAID').length,
    totalPending: invoices.filter(i => i.status !== 'PAID' && i.status !== 'REJECTED').reduce((sum, i) => sum + i.totalAmount, 0),
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800';
      case 'SUBMITTED': return 'bg-blue-100 text-blue-800';
      case 'APPROVED': return 'bg-purple-100 text-purple-800';
      case 'PAID': return 'bg-green-100 text-green-800';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleCreateInvoice = () => {
    const amount = parseFloat(newInvoice.amount) || 0;
    const gstAmount = amount * 0.18;
    const invoice: Invoice = {
      id: `${invoices.length + 1}`,
      invoiceNumber: `INV-2024-${String(invoices.length + 1).padStart(3, '0')}`,
      poNumber: newInvoice.poNumber,
      project: 'Green Valley',
      description: newInvoice.description,
      amount,
      gstAmount,
      totalAmount: amount + gstAmount,
      status: 'DRAFT',
      invoiceDate: new Date(),
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      notes: newInvoice.notes,
    };
    setInvoices([invoice, ...invoices]);
    setIsCreateOpen(false);
    setNewInvoice({ poNumber: '', description: '', amount: '', notes: '' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          <p className="text-gray-500">Manage your invoices</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2"/>Create Invoice</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Create New Invoice</DialogTitle></DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>PO Number</Label>
                <Input value={newInvoice.poNumber} onChange={(e) => setNewInvoice({...newInvoice, poNumber: e.target.value})} placeholder="PO-2024-XXX"/>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={newInvoice.description} onChange={(e) => setNewInvoice({...newInvoice, description: e.target.value})} rows={2}/>
              </div>
              <div className="space-y-2">
                <Label>Amount (excl. GST)</Label>
                <Input type="number" value={newInvoice.amount} onChange={(e) => setNewInvoice({...newInvoice, amount: e.target.value})} placeholder="Amount"/>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea value={newInvoice.notes} onChange={(e) => setNewInvoice({...newInvoice, notes: e.target.value})} rows={2}/>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateInvoice}>Create</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-4"><div className="flex justify-between"><div><p className="text-sm text-muted-foreground">Total Invoices</p><p className="text-2xl font-bold">{stats.total}</p></div><FileCheck className="h-8 w-8 text-gray-400"/></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex justify-between"><div><p className="text-sm text-muted-foreground">Pending</p><p className="text-2xl font-bold text-yellow-600">{stats.pending}</p></div><Clock className="h-8 w-8 text-yellow-400"/></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex justify-between"><div><p className="text-sm text-muted-foreground">Paid</p><p className="text-2xl font-bold text-green-600">{stats.paid}</p></div><CheckCircle className="h-8 w-8 text-green-400"/></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex justify-between"><div><p className="text-sm text-muted-foreground">Amount Pending</p><p className="text-xl font-bold">{formatCurrency(stats.totalPending)}</p></div><IndianRupee className="h-8 w-8 text-gray-400"/></div></CardContent></Card>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="p-4"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"/><Input placeholder="Search invoices..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10"/></div></div>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Invoice #</TableHead>
              <TableHead>PO #</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filteredInvoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                  <TableCell>{invoice.poNumber}</TableCell>
                  <TableCell>{invoice.project}</TableCell>
                  <TableCell>{formatCurrency(invoice.totalAmount)}</TableCell>
                  <TableCell>{format(invoice.invoiceDate, 'dd MMM')}</TableCell>
                  <TableCell><Badge className={getStatusColor(invoice.status)}>{invoice.status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => { setSelectedInvoice(invoice); setIsDetailOpen(true); }}><Eye className="h-4 w-4"/></Button>
                      <Button variant="ghost" size="sm"><Download className="h-4 w-4"/></Button>
                      {invoice.status === 'DRAFT' && <Button size="sm"><Send className="h-4 w-4 mr-1"/>Submit</Button>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{selectedInvoice?.invoiceNumber}</DialogTitle></DialogHeader>
          {selectedInvoice && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-sm text-muted-foreground">PO Number</p><p className="font-medium">{selectedInvoice.poNumber}</p></div>
                <div><p className="text-sm text-muted-foreground">Status</p><Badge className={getStatusColor(selectedInvoice.status)}>{selectedInvoice.status}</Badge></div>
              </div>
              <div><p className="text-sm text-muted-foreground">Description</p><p>{selectedInvoice.description}</p></div>
              <div className="grid grid-cols-3 gap-4">
                <div><p className="text-sm text-muted-foreground">Base Amount</p><p className="font-medium">{formatCurrency(selectedInvoice.amount)}</p></div>
                <div><p className="text-sm text-muted-foreground">GST (18%)</p><p className="font-medium">{formatCurrency(selectedInvoice.gstAmount)}</p></div>
                <div><p className="text-sm text-muted-foreground">Total</p><p className="font-bold">{formatCurrency(selectedInvoice.totalAmount)}</p></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-sm text-muted-foreground">Invoice Date</p><p className="font-medium">{format(selectedInvoice.invoiceDate, 'dd MMM yyyy')}</p></div>
                <div><p className="text-sm text-muted-foreground">Due Date</p><p className="font-medium">{format(selectedInvoice.dueDate, 'dd MMM yyyy')}</p></div>
              </div>
              {selectedInvoice.paidDate && (
                <div className="bg-green-50 p-3 rounded-lg">
                  <p className="text-sm text-green-700">Paid on {format(selectedInvoice.paidDate, 'dd MMM yyyy')}</p>
                  <p className="text-xs text-green-600">Reference: {selectedInvoice.paymentReference}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
