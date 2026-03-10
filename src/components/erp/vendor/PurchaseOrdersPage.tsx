'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  FileText, Search, Eye, Download, Clock, CheckCircle, XCircle,
  Package, Calendar, Building, AlertTriangle, Truck, IndianRupee
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface PurchaseOrder {
  id: string;
  poNumber: string;
  project: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalAmount: number;
  status: 'DRAFT' | 'SENT' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  orderDate: Date;
  expectedDelivery: Date;
  actualDelivery?: Date;
  deliveryProgress: number;
  acknowledgedAt?: Date;
  notes?: string;
}

// Mock data
const mockPurchaseOrders: PurchaseOrder[] = [
  {
    id: '1',
    poNumber: 'PO-2024-001',
    project: 'Green Valley - Tower A',
    description: 'Cement - OPC 53 Grade',
    quantity: 500,
    unit: 'Bags',
    unitPrice: 450,
    totalAmount: 225000,
    status: 'IN_PROGRESS',
    orderDate: new Date('2024-03-01'),
    expectedDelivery: new Date('2024-03-25'),
    deliveryProgress: 60,
    acknowledgedAt: new Date('2024-03-02'),
  },
  {
    id: '2',
    poNumber: 'PO-2024-002',
    project: 'Sunrise Heights',
    description: 'Steel Reinforcement Bars - TMT',
    quantity: 10,
    unit: 'Tons',
    unitPrice: 65000,
    totalAmount: 650000,
    status: 'ACKNOWLEDGED',
    orderDate: new Date('2024-03-10'),
    expectedDelivery: new Date('2024-04-05'),
    deliveryProgress: 0,
    acknowledgedAt: new Date('2024-03-11'),
  },
  {
    id: '3',
    poNumber: 'PO-2024-003',
    project: 'Green Valley - Tower A',
    description: 'Bricks - Red Clay',
    quantity: 50000,
    unit: 'Pieces',
    unitPrice: 8,
    totalAmount: 400000,
    status: 'COMPLETED',
    orderDate: new Date('2024-02-01'),
    expectedDelivery: new Date('2024-02-20'),
    actualDelivery: new Date('2024-02-18'),
    deliveryProgress: 100,
    acknowledgedAt: new Date('2024-02-02'),
  },
  {
    id: '4',
    poNumber: 'PO-2024-004',
    project: 'Urban Oasis',
    description: 'Sand - River Sand',
    quantity: 100,
    unit: 'Units',
    unitPrice: 3500,
    totalAmount: 350000,
    status: 'SENT',
    orderDate: new Date('2024-03-20'),
    expectedDelivery: new Date('2024-04-10'),
    deliveryProgress: 0,
  },
];

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>(mockPurchaseOrders);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  const filteredOrders = orders.filter(order =>
    order.poNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: orders.length,
    pending: orders.filter(o => o.status === 'SENT' || o.status === 'ACKNOWLEDGED').length,
    inProgress: orders.filter(o => o.status === 'IN_PROGRESS').length,
    completed: orders.filter(o => o.status === 'COMPLETED').length,
    totalValue: orders.reduce((sum, o) => sum + o.totalAmount, 0),
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800';
      case 'SENT': return 'bg-blue-100 text-blue-800';
      case 'ACKNOWLEDGED': return 'bg-purple-100 text-purple-800';
      case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleAcknowledge = (orderId: string) => {
    setOrders(orders.map(o => 
      o.id === orderId ? { ...o, status: 'ACKNOWLEDGED', acknowledgedAt: new Date() } : o
    ));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Purchase Orders</h1>
          <p className="text-gray-500">Manage orders from builder</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card><CardContent className="p-4"><div className="flex justify-between"><div><p className="text-sm text-muted-foreground">Total Orders</p><p className="text-2xl font-bold">{stats.total}</p></div><FileText className="h-8 w-8 text-gray-400"/></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex justify-between"><div><p className="text-sm text-muted-foreground">Pending</p><p className="text-2xl font-bold text-blue-600">{stats.pending}</p></div><Clock className="h-8 w-8 text-blue-400"/></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex justify-between"><div><p className="text-sm text-muted-foreground">In Progress</p><p className="text-2xl font-bold text-yellow-600">{stats.inProgress}</p></div><Truck className="h-8 w-8 text-yellow-400"/></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex justify-between"><div><p className="text-sm text-muted-foreground">Completed</p><p className="text-2xl font-bold text-green-600">{stats.completed}</p></div><CheckCircle className="h-8 w-8 text-green-400"/></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex justify-between"><div><p className="text-sm text-muted-foreground">Total Value</p><p className="text-xl font-bold">{formatCurrency(stats.totalValue)}</p></div><IndianRupee className="h-8 w-8 text-gray-400"/></div></CardContent></Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All Orders</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-6">
          <OrdersTable 
            orders={filteredOrders} 
            getStatusColor={getStatusColor} 
            onView={(o) => { setSelectedOrder(o); setIsDetailOpen(true); }}
            onAcknowledge={handleAcknowledge}
          />
        </TabsContent>
        <TabsContent value="pending" className="mt-6">
          <OrdersTable 
            orders={filteredOrders.filter(o => o.status === 'SENT' || o.status === 'ACKNOWLEDGED')} 
            getStatusColor={getStatusColor}
            onView={(o) => { setSelectedOrder(o); setIsDetailOpen(true); }}
            onAcknowledge={handleAcknowledge}
          />
        </TabsContent>
        <TabsContent value="active" className="mt-6">
          <OrdersTable 
            orders={filteredOrders.filter(o => o.status === 'IN_PROGRESS')} 
            getStatusColor={getStatusColor}
            onView={(o) => { setSelectedOrder(o); setIsDetailOpen(true); }}
            onAcknowledge={handleAcknowledge}
          />
        </TabsContent>
        <TabsContent value="completed" className="mt-6">
          <OrdersTable 
            orders={filteredOrders.filter(o => o.status === 'COMPLETED')} 
            getStatusColor={getStatusColor}
            onView={(o) => { setSelectedOrder(o); setIsDetailOpen(true); }}
            onAcknowledge={handleAcknowledge}
          />
        </TabsContent>
      </Tabs>

      {/* Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{selectedOrder?.poNumber}</DialogTitle></DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-sm text-muted-foreground">Project</p><p className="font-medium">{selectedOrder.project}</p></div>
                <div><p className="text-sm text-muted-foreground">Status</p><Badge className={getStatusColor(selectedOrder.status)}>{selectedOrder.status}</Badge></div>
              </div>
              <div><p className="text-sm text-muted-foreground">Item</p><p className="font-medium">{selectedOrder.description}</p></div>
              <div className="grid grid-cols-3 gap-4">
                <div><p className="text-sm text-muted-foreground">Quantity</p><p className="font-medium">{selectedOrder.quantity} {selectedOrder.unit}</p></div>
                <div><p className="text-sm text-muted-foreground">Unit Price</p><p className="font-medium">{formatCurrency(selectedOrder.unitPrice)}</p></div>
                <div><p className="text-sm text-muted-foreground">Total</p><p className="font-bold">{formatCurrency(selectedOrder.totalAmount)}</p></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-sm text-muted-foreground">Order Date</p><p className="font-medium">{format(selectedOrder.orderDate, 'dd MMM yyyy')}</p></div>
                <div><p className="text-sm text-muted-foreground">Expected Delivery</p><p className="font-medium">{format(selectedOrder.expectedDelivery, 'dd MMM yyyy')}</p></div>
              </div>
              {selectedOrder.status === 'IN_PROGRESS' && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Delivery Progress</p>
                  <Progress value={selectedOrder.deliveryProgress} />
                  <p className="text-sm text-right mt-1">{selectedOrder.deliveryProgress}%</p>
                </div>
              )}
              <div className="flex gap-2">
                <Button className="flex-1" variant="outline"><Download className="h-4 w-4 mr-2"/>Download PDF</Button>
                {selectedOrder.status === 'SENT' && <Button className="flex-1" onClick={() => handleAcknowledge(selectedOrder.id)}>Acknowledge</Button>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OrdersTable({ 
  orders, 
  getStatusColor, 
  onView,
  onAcknowledge 
}: { 
  orders: PurchaseOrder[]; 
  getStatusColor: (status: string) => string;
  onView: (order: PurchaseOrder) => void;
  onAcknowledge: (orderId: string) => void;
}) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="p-4"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"/><Input placeholder="Search orders..." className="pl-10"/></div></div>
        <Table>
          <TableHeader><TableRow>
            <TableHead>PO Number</TableHead>
            <TableHead>Project</TableHead>
            <TableHead>Item</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Delivery</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-500">No orders found</TableCell></TableRow>
            ) : (
              orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.poNumber}</TableCell>
                  <TableCell>{order.project}</TableCell>
                  <TableCell>{order.description}</TableCell>
                  <TableCell>{formatCurrency(order.totalAmount)}</TableCell>
                  <TableCell>{format(order.expectedDelivery, 'dd MMM')}</TableCell>
                  <TableCell><Badge className={getStatusColor(order.status)}>{order.status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => onView(order)}><Eye className="h-4 w-4"/></Button>
                      {order.status === 'SENT' && <Button size="sm" onClick={() => onAcknowledge(order.id)}>Ack</Button>}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
