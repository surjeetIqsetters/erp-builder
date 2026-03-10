/**
 * ============================================
 * PAYMENT GATEWAY MANAGEMENT COMPONENT
 * ============================================
 * 
 * Purpose: UI for payment gateway configuration and transaction management
 * 
 * Features:
 * - Gateway configuration (Razorpay/Stripe)
 * - Transaction monitoring
 * - Payment reconciliation
 * - Refund processing
 * - Gateway health monitoring
 * 
 * @module components/erp/payments/PaymentGatewayManagement
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import {
  CreditCard,
  DollarSign,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  RefreshCw,
  Settings,
  Shield,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Globe,
  Link2,
  Eye,
  Download,
  Search,
  Filter,
  Calendar,
  Building,
  Wallet,
  Banknote,
  Receipt,
  XCircle,
  MoreVertical,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// ============================================
// TYPES
// ============================================

type GatewayType = 'RAZORPAY' | 'STRIPE' | 'MANUAL';
type TransactionStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
type PaymentMethod = 'CREDIT_CARD' | 'DEBIT_CARD' | 'NETBANKING' | 'UPI' | 'WALLET' | 'EMI' | 'CHEQUE' | 'NEFT' | 'RTGS' | 'CASH';

interface GatewayConfig {
  id: string;
  name: string;
  type: GatewayType;
  isActive: boolean;
  isDefault: boolean;
  merchantId: string;
  apiKey: string;
  webhookUrl: string;
  testMode: boolean;
  lastSync?: Date;
  healthStatus: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  successRate: number;
  avgResponseTime: number;
}

interface Transaction {
  id: string;
  gatewayTransactionId: string;
  gateway: GatewayType;
  bookingId: string;
  customerName: string;
  projectName: string;
  unitNumber: string;
  amount: number;
  currency: string;
  status: TransactionStatus;
  paymentMethod: PaymentMethod;
  createdAt: Date;
  paidAt?: Date;
  refundedAmount?: number;
  failureReason?: string;
}

interface TransactionStats {
  totalTransactions: number;
  totalAmount: number;
  successfulPayments: number;
  failedPayments: number;
  pendingPayments: number;
  refundedAmount: number;
  successRate: number;
  averageAmount: number;
}

interface ReconciliationRecord {
  id: string;
  date: Date;
  gateway: GatewayType;
  expectedTransactions: number;
  actualTransactions: number;
  discrepancy: number;
  status: 'MATCHED' | 'DISCREPANCY' | 'PENDING';
}

// ============================================
// MOCK DATA
// ============================================

const mockGateways: GatewayConfig[] = [
  {
    id: 'GW001',
    name: 'Razorpay',
    type: 'RAZORPAY',
    isActive: true,
    isDefault: true,
    merchantId: 'MERCHANT123',
    apiKey: 'rzp_live_*******',
    webhookUrl: 'https://api.example.com/webhooks/razorpay',
    testMode: false,
    lastSync: new Date('2024-01-22T10:30:00'),
    healthStatus: 'HEALTHY',
    successRate: 99.2,
    avgResponseTime: 245,
  },
  {
    id: 'GW002',
    name: 'Stripe',
    type: 'STRIPE',
    isActive: true,
    isDefault: false,
    merchantId: 'acct_1234567890',
    apiKey: 'sk_live_*******',
    webhookUrl: 'https://api.example.com/webhooks/stripe',
    testMode: false,
    lastSync: new Date('2024-01-22T10:25:00'),
    healthStatus: 'HEALTHY',
    successRate: 99.8,
    avgResponseTime: 180,
  },
];

const mockTransactions: Transaction[] = [
  {
    id: 'TXN001',
    gatewayTransactionId: 'pay_RZP123456',
    gateway: 'RAZORPAY',
    bookingId: 'BK001',
    customerName: 'Rajesh Kumar',
    projectName: 'Green Valley Residency',
    unitNumber: 'A-101',
    amount: 500000,
    currency: 'INR',
    status: 'COMPLETED',
    paymentMethod: 'UPI',
    createdAt: new Date('2024-01-22T09:30:00'),
    paidAt: new Date('2024-01-22T09:32:15'),
  },
  {
    id: 'TXN002',
    gatewayTransactionId: 'pay_RZP123457',
    gateway: 'RAZORPAY',
    bookingId: 'BK002',
    customerName: 'Priya Sharma',
    projectName: 'Sunrise Heights',
    unitNumber: 'B-205',
    amount: 750000,
    currency: 'INR',
    status: 'PENDING',
    paymentMethod: 'NETBANKING',
    createdAt: new Date('2024-01-22T10:15:00'),
  },
  {
    id: 'TXN003',
    gatewayTransactionId: 'pi_STR123456',
    gateway: 'STRIPE',
    bookingId: 'BK003',
    customerName: 'Mohammed Ali',
    projectName: 'Green Valley Residency',
    unitNumber: 'C-302',
    amount: 1200000,
    currency: 'INR',
    status: 'COMPLETED',
    paymentMethod: 'CREDIT_CARD',
    createdAt: new Date('2024-01-21T14:20:00'),
    paidAt: new Date('2024-01-21T14:22:30'),
  },
  {
    id: 'TXN004',
    gatewayTransactionId: 'pay_RZP123458',
    gateway: 'RAZORPAY',
    bookingId: 'BK004',
    customerName: 'Sunita Patel',
    projectName: 'Lakeview Apartments',
    unitNumber: 'D-401',
    amount: 250000,
    currency: 'INR',
    status: 'FAILED',
    paymentMethod: 'DEBIT_CARD',
    createdAt: new Date('2024-01-21T16:45:00'),
    failureReason: 'Insufficient funds',
  },
  {
    id: 'TXN005',
    gatewayTransactionId: 'pay_RZP123459',
    gateway: 'RAZORPAY',
    bookingId: 'BK005',
    customerName: 'Anil Mehta',
    projectName: 'Sunrise Heights',
    unitNumber: 'E-102',
    amount: 600000,
    currency: 'INR',
    status: 'REFUNDED',
    paymentMethod: 'UPI',
    createdAt: new Date('2024-01-20T11:00:00'),
    paidAt: new Date('2024-01-20T11:02:00'),
    refundedAmount: 600000,
  },
];

const mockReconciliation: ReconciliationRecord[] = [
  {
    id: 'REC001',
    date: new Date('2024-01-22'),
    gateway: 'RAZORPAY',
    expectedTransactions: 45,
    actualTransactions: 45,
    discrepancy: 0,
    status: 'MATCHED',
  },
  {
    id: 'REC002',
    date: new Date('2024-01-21'),
    gateway: 'RAZORPAY',
    expectedTransactions: 52,
    actualTransactions: 51,
    discrepancy: 1,
    status: 'DISCREPANCY',
  },
  {
    id: 'REC003',
    date: new Date('2024-01-22'),
    gateway: 'STRIPE',
    expectedTransactions: 12,
    actualTransactions: 12,
    discrepancy: 0,
    status: 'MATCHED',
  },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const getStatusBadge = (status: TransactionStatus) => {
  const config: Record<TransactionStatus, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ReactNode }> = {
    COMPLETED: { variant: 'default', icon: <CheckCircle className="h-3 w-3" /> },
    PENDING: { variant: 'secondary', icon: <Clock className="h-3 w-3" /> },
    PROCESSING: { variant: 'default', icon: <RefreshCw className="h-3 w-3" /> },
    FAILED: { variant: 'destructive', icon: <XCircle className="h-3 w-3" /> },
    REFUNDED: { variant: 'outline', icon: <RefreshCw className="h-3 w-3" /> },
  };
  const { variant, icon } = config[status];
  return (
    <Badge variant={variant} className="flex items-center gap-1">
      {icon}
      {status}
    </Badge>
  );
};

const getHealthBadge = (status: 'HEALTHY' | 'DEGRADED' | 'DOWN') => {
  const colors = {
    HEALTHY: 'bg-green-100 text-green-800',
    DEGRADED: 'bg-yellow-100 text-yellow-800',
    DOWN: 'bg-red-100 text-red-800',
  };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status]}`}>
      {status}
    </span>
  );
};

const getPaymentMethodIcon = (method: PaymentMethod) => {
  const icons: Record<PaymentMethod, React.ReactNode> = {
    CREDIT_CARD: <CreditCard className="h-4 w-4" />,
    DEBIT_CARD: <CreditCard className="h-4 w-4" />,
    NETBANKING: <Building className="h-4 w-4" />,
    UPI: <Wallet className="h-4 w-4" />,
    WALLET: <Wallet className="h-4 w-4" />,
    EMI: <Calendar className="h-4 w-4" />,
    CHEQUE: <Banknote className="h-4 w-4" />,
    NEFT: <Building className="h-4 w-4" />,
    RTGS: <Building className="h-4 w-4" />,
    CASH: <Banknote className="h-4 w-4" />,
  };
  return icons[method];
};

// ============================================
// SUB-COMPONENTS
// ============================================

/**
 * Statistics Cards
 */
const StatsCards: React.FC<{ stats: TransactionStats }> = ({ stats }) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Total Transactions</p>
            <p className="text-2xl font-bold">{stats.totalTransactions}</p>
          </div>
          <Activity className="h-8 w-8 text-muted-foreground" />
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Total Amount</p>
            <p className="text-2xl font-bold">{formatCurrency(stats.totalAmount)}</p>
          </div>
          <DollarSign className="h-8 w-8 text-green-600" />
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Success Rate</p>
            <p className="text-2xl font-bold">{stats.successRate.toFixed(1)}%</p>
          </div>
          <TrendingUp className="h-8 w-8 text-blue-600" />
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Pending</p>
            <p className="text-2xl font-bold text-yellow-600">{stats.pendingPayments}</p>
          </div>
          <Clock className="h-8 w-8 text-yellow-600" />
        </div>
      </CardContent>
    </Card>
  </div>
);

/**
 * Gateway Status Card
 */
interface GatewayCardProps {
  gateway: GatewayConfig;
  onConfigure: (gateway: GatewayConfig) => void;
}

const GatewayCard: React.FC<GatewayCardProps> = ({ gateway, onConfigure }) => (
  <Card>
    <CardHeader className="pb-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${gateway.type === 'RAZORPAY' ? 'bg-blue-100' : 'bg-purple-100'}`}>
            <CreditCard className={`h-5 w-5 ${gateway.type === 'RAZORPAY' ? 'text-blue-600' : 'text-purple-600'}`} />
          </div>
          <div>
            <CardTitle className="text-lg">{gateway.name}</CardTitle>
            <CardDescription>
              {gateway.testMode ? 'Test Mode' : 'Live Mode'}
            </CardDescription>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {gateway.isDefault && <Badge>Default</Badge>}
          {getHealthBadge(gateway.healthStatus)}
        </div>
      </div>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-muted-foreground">Success Rate</p>
          <p className="font-medium">{gateway.successRate}%</p>
        </div>
        <div>
          <p className="text-muted-foreground">Avg Response</p>
          <p className="font-medium">{gateway.avgResponseTime}ms</p>
        </div>
        <div>
          <p className="text-muted-foreground">Merchant ID</p>
          <p className="font-medium font-mono text-xs">{gateway.merchantId}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Last Sync</p>
          <p className="font-medium">
            {gateway.lastSync ? new Date(gateway.lastSync).toLocaleTimeString() : 'Never'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t">
        <div className="flex items-center gap-2">
          <Switch checked={gateway.isActive} />
          <span className="text-sm">{gateway.isActive ? 'Active' : 'Inactive'}</span>
        </div>
        <Button variant="outline" size="sm" onClick={() => onConfigure(gateway)}>
          <Settings className="h-4 w-4 mr-2" />
          Configure
        </Button>
      </div>
    </CardContent>
  </Card>
);

// ============================================
// MAIN COMPONENT
// ============================================

export default function PaymentGatewayManagement() {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [gatewayFilter, setGatewayFilter] = useState<string>('all');
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [selectedGateway, setSelectedGateway] = useState<GatewayConfig | null>(null);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const { toast } = useToast();

  // Calculate stats
  const stats = useMemo<TransactionStats>(() => {
    const totalTransactions = mockTransactions.length;
    const totalAmount = mockTransactions.reduce((sum, t) => sum + t.amount, 0);
    const successfulPayments = mockTransactions.filter(t => t.status === 'COMPLETED').length;
    const failedPayments = mockTransactions.filter(t => t.status === 'FAILED').length;
    const pendingPayments = mockTransactions.filter(t => t.status === 'PENDING').length;
    const refundedAmount = mockTransactions
      .filter(t => t.status === 'REFUNDED')
      .reduce((sum, t) => sum + (t.refundedAmount || 0), 0);

    return {
      totalTransactions,
      totalAmount,
      successfulPayments,
      failedPayments,
      pendingPayments,
      refundedAmount,
      successRate: totalTransactions > 0 ? (successfulPayments / totalTransactions) * 100 : 0,
      averageAmount: totalTransactions > 0 ? totalAmount / totalTransactions : 0,
    };
  }, []);

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    return mockTransactions.filter(t => {
      const matchesSearch = t.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.bookingId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.gatewayTransactionId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesGateway = gatewayFilter === 'all' || t.gateway === gatewayFilter;
      return matchesSearch && matchesStatus && matchesGateway;
    });
  }, [searchQuery, statusFilter, gatewayFilter]);

  const handleConfigure = (gateway: GatewayConfig) => {
    setSelectedGateway(gateway);
    setConfigDialogOpen(true);
  };

  const handleRefund = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setRefundDialogOpen(true);
  };

  const processRefund = () => {
    toast({
      title: 'Refund Initiated',
      description: 'The refund has been initiated and will be processed within 5-7 business days.',
    });
    setRefundDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <CreditCard className="h-6 w-6" />
            Payment Gateway Management
          </h2>
          <p className="text-muted-foreground">
            Configure payment gateways and manage transactions
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Sync All
          </Button>
          <Button>
            <Settings className="h-4 w-4 mr-2" />
            Add Gateway
          </Button>
        </div>
      </div>

      {/* Statistics */}
      <StatsCards stats={stats} />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="gateways">Gateways</TabsTrigger>
          <TabsTrigger value="reconciliation">Reconciliation</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          {/* Gateway Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mockGateways.map(gateway => (
              <GatewayCard key={gateway.id} gateway={gateway} onConfigure={handleConfigure} />
            ))}
          </div>

          {/* Recent Transactions */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest payment activities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockTransactions.slice(0, 5).map(txn => (
                  <div key={txn.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-muted">
                        {getPaymentMethodIcon(txn.paymentMethod)}
                      </div>
                      <div>
                        <p className="font-medium">{txn.customerName}</p>
                        <p className="text-sm text-muted-foreground">
                          {txn.projectName} - {txn.unitNumber}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatCurrency(txn.amount)}</p>
                      {getStatusBadge(txn.status)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Alerts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Reconciliation Required</AlertTitle>
              <AlertDescription>
                1 transaction discrepancy detected for Razorpay on Jan 21.
                <Button variant="link" className="p-0 ml-2">Review now</Button>
              </AlertDescription>
            </Alert>

            <Alert>
              <Zap className="h-4 w-4" />
              <AlertTitle>Webhook Received</AlertTitle>
              <AlertDescription>
                Last webhook from Razorpay received 2 minutes ago.
              </AlertDescription>
            </Alert>
          </div>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
                <SelectItem value="REFUNDED">Refunded</SelectItem>
              </SelectContent>
            </Select>
            <Select value={gatewayFilter} onValueChange={setGatewayFilter}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Gateway" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Gateways</SelectItem>
                <SelectItem value="RAZORPAY">Razorpay</SelectItem>
                <SelectItem value="STRIPE">Stripe</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          {/* Transactions Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transaction</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Property</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.map(txn => (
                    <TableRow key={txn.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium font-mono text-sm">{txn.gatewayTransactionId}</p>
                          <p className="text-xs text-muted-foreground">{txn.gateway}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{txn.customerName}</p>
                          <p className="text-xs text-muted-foreground">{txn.bookingId}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{txn.projectName}</p>
                          <p className="text-xs text-muted-foreground">{txn.unitNumber}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{formatCurrency(txn.amount)}</p>
                        {txn.refundedAmount && (
                          <p className="text-xs text-muted-foreground">
                            Refunded: {formatCurrency(txn.refundedAmount)}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getPaymentMethodIcon(txn.paymentMethod)}
                          <span className="text-sm">{txn.paymentMethod}</span>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(txn.status)}</TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{new Date(txn.createdAt).toLocaleDateString()}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(txn.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Receipt className="h-4 w-4 mr-2" />
                              Download Receipt
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {txn.status === 'COMPLETED' && (
                              <DropdownMenuItem onClick={() => handleRefund(txn)}>
                                <RefreshCw className="h-4 w-4 mr-2" />
                                Initiate Refund
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Gateways Tab */}
        <TabsContent value="gateways" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mockGateways.map(gateway => (
              <GatewayCard key={gateway.id} gateway={gateway} onConfigure={handleConfigure} />
            ))}
          </div>

          {/* Webhook Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="h-5 w-5" />
                Webhook Endpoints
              </CardTitle>
              <CardDescription>Configure webhook URLs for payment notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {mockGateways.map(gateway => (
                <div key={gateway.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Globe className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{gateway.name} Webhook</p>
                      <code className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                        {gateway.webhookUrl}
                      </code>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">Test</Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reconciliation Tab */}
        <TabsContent value="reconciliation" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Daily Reconciliation</CardTitle>
                  <CardDescription>Compare gateway transactions with system records</CardDescription>
                </div>
                <Button>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Run Reconciliation
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Gateway</TableHead>
                    <TableHead>Expected</TableHead>
                    <TableHead>Actual</TableHead>
                    <TableHead>Discrepancy</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockReconciliation.map(rec => (
                    <TableRow key={rec.id}>
                      <TableCell>{new Date(rec.date).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{rec.gateway}</Badge>
                      </TableCell>
                      <TableCell>{rec.expectedTransactions}</TableCell>
                      <TableCell>{rec.actualTransactions}</TableCell>
                      <TableCell>
                        <span className={rec.discrepancy > 0 ? 'text-red-600 font-medium' : ''}>
                          {rec.discrepancy}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={rec.status === 'MATCHED' ? 'default' : rec.status === 'DISCREPANCY' ? 'destructive' : 'secondary'}>
                          {rec.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Configuration Dialog */}
      <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Configure {selectedGateway?.name}</DialogTitle>
            <DialogDescription>Update gateway settings and credentials</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Enable Gateway</span>
              <Switch checked={selectedGateway?.isActive} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Test Mode</span>
              <Switch checked={selectedGateway?.testMode} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Merchant ID</label>
              <Input value={selectedGateway?.merchantId} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">API Key</label>
              <Input type="password" value={selectedGateway?.apiKey} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">API Secret</label>
              <Input type="password" placeholder="••••••••••••" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Webhook Secret</label>
              <Input type="password" placeholder="••••••••••••" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfigDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              toast({ title: 'Configuration Saved', description: 'Gateway settings have been updated.' });
              setConfigDialogOpen(false);
            }}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Refund Dialog */}
      <Dialog open={refundDialogOpen} onOpenChange={setRefundDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Initiate Refund</DialogTitle>
            <DialogDescription>Process a refund for this transaction</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedTransaction && (
              <>
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">Transaction ID</p>
                  <p className="font-mono">{selectedTransaction.gatewayTransactionId}</p>
                </div>
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">Amount</p>
                  <p className="text-xl font-bold">{formatCurrency(selectedTransaction.amount)}</p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Refund Reason</label>
                  <Textarea placeholder="Enter reason for refund..." rows={3} />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={processRefund}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Process Refund
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
