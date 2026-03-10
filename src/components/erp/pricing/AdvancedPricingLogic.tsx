'use client';

/**
 * ============================================
 * ADVANCED PRICING LOGIC COMPONENT
 * ============================================
 * 
 * Purpose: Advanced pricing configuration and calculation
 * 
 * Features:
 * - Price list configuration
 * - PLC (Preferential Location Charges) management
 * - Discount rules and approval workflows
 * - Tax calculation configuration
 * - Price versioning and history
 * - Bulk price updates
 * - Price comparison tools
 */

import React, { useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  DollarSign, 
  Calculator,
  Percent,
  Tag,
  Layers,
  History,
  Plus,
  Search,
  Download,
  Upload,
  Edit,
  Trash2,
  Copy,
  CheckCircle,
  Clock,
  AlertCircle,
  TrendingUp,
  Building2,
  Home,
  MapPin,
  FileText,
  ArrowUpDown
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// ============================================
// TYPES
// ============================================

interface PriceList {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  version: string;
  effectiveFrom: string;
  effectiveTo?: string;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  totalUnits: number;
  avgPrice: number;
}

interface PLCRule {
  id: string;
  name: string;
  type: 'FLOOR' | 'VIEW' | 'CORNER' | 'ORIENTATION' | 'CUSTOM';
  calculationType: 'PERCENTAGE' | 'FIXED';
  value: number;
  conditions: Record<string, unknown>;
  isActive: boolean;
}

interface DiscountRule {
  id: string;
  name: string;
  type: 'EARLY_BIRD' | 'BULK' | 'SENIOR_CITIZEN' | 'EMPLOYEE' | 'CHANNEL_PARTNER' | 'CUSTOM';
  discountType: 'PERCENTAGE' | 'FIXED';
  value: number;
  maxDiscount?: number;
  requiresApproval: boolean;
  validFrom?: string;
  validTo?: string;
  isActive: boolean;
}

interface TaxConfiguration {
  id: string;
  name: string;
  type: 'GST' | 'STAMP_DUTY' | 'REGISTRATION' | 'OTHER';
  rate: number;
  calculationBase: 'BASE_PRICE' | 'TOTAL_PRICE' | 'AGREEMENT_VALUE';
  state?: string;
  isActive: boolean;
}

interface PriceVersion {
  id: string;
  version: string;
  changedBy: string;
  changedAt: string;
  changes: Array<{ field: string; oldValue: unknown; newValue: unknown }>;
  reason: string;
}

// ============================================
// MOCK DATA
// ============================================

const mockPriceLists: PriceList[] = [
  { id: 'PL001', name: 'Sunset Heights - 2024', projectId: 'PRJ001', projectName: 'Sunset Heights', version: 'v3.2', effectiveFrom: '2024-01-01', status: 'ACTIVE', totalUnits: 250, avgPrice: 6500 },
  { id: 'PL002', name: 'Green Valley - 2024', projectId: 'PRJ002', projectName: 'Green Valley', version: 'v2.1', effectiveFrom: '2024-01-01', status: 'ACTIVE', totalUnits: 180, avgPrice: 5200 },
  { id: 'PL003', name: 'Royal Enclave - Premium', projectId: 'PRJ003', projectName: 'Royal Enclave', version: 'v1.0', effectiveFrom: '2024-02-01', status: 'DRAFT', totalUnits: 120, avgPrice: 9800 },
];

const mockPLCRules: PLCRule[] = [
  { id: 'PLC001', name: 'Floor Rise (Above 4th)', type: 'FLOOR', calculationType: 'PERCENTAGE', value: 1.5, conditions: { minFloor: 5, perFloor: true }, isActive: true },
  { id: 'PLC002', name: 'Park View Premium', type: 'VIEW', calculationType: 'PERCENTAGE', value: 3, conditions: { view: 'PARK' }, isActive: true },
  { id: 'PLC003', name: 'Corner Unit Premium', type: 'CORNER', calculationType: 'PERCENTAGE', value: 2.5, conditions: { isCorner: true }, isActive: true },
  { id: 'PLC004', name: 'East Facing Premium', type: 'ORIENTATION', calculationType: 'PERCENTAGE', value: 1, conditions: { facing: 'EAST' }, isActive: true },
  { id: 'PLC005', name: 'Ground Floor Discount', type: 'FLOOR', calculationType: 'PERCENTAGE', value: -2, conditions: { floor: 0 }, isActive: true },
];

const mockDiscountRules: DiscountRule[] = [
  { id: 'DIS001', name: 'Early Bird Discount', type: 'EARLY_BIRD', discountType: 'PERCENTAGE', value: 5, maxDiscount: 500000, requiresApproval: false, validFrom: '2024-01-01', validTo: '2024-03-31', isActive: true },
  { id: 'DIS002', name: 'Bulk Booking (3+ units)', type: 'BULK', discountType: 'PERCENTAGE', value: 3, requiresApproval: true, isActive: true },
  { id: 'DIS003', name: 'Senior Citizen', type: 'SENIOR_CITIZEN', discountType: 'PERCENTAGE', value: 2, requiresApproval: false, isActive: true },
  { id: 'DIS004', name: 'Employee Discount', type: 'EMPLOYEE', discountType: 'PERCENTAGE', value: 4, requiresApproval: true, isActive: true },
  { id: 'DIS005', name: 'Channel Partner Special', type: 'CHANNEL_PARTNER', discountType: 'FIXED', value: 50000, requiresApproval: true, isActive: true },
];

const mockTaxConfig: TaxConfiguration[] = [
  { id: 'TAX001', name: 'GST (Under Construction)', type: 'GST', rate: 5, calculationBase: 'AGREEMENT_VALUE', isActive: true },
  { id: 'TAX002', name: 'GST (Ready to Move)', type: 'GST', rate: 12, calculationBase: 'TOTAL_PRICE', isActive: true },
  { id: 'TAX003', name: 'Stamp Duty - Maharashtra', type: 'STAMP_DUTY', rate: 6, calculationBase: 'AGREEMENT_VALUE', state: 'Maharashtra', isActive: true },
  { id: 'TAX004', name: 'Stamp Duty - Karnataka', type: 'STAMP_DUTY', rate: 5.6, calculationBase: 'AGREEMENT_VALUE', state: 'Karnataka', isActive: true },
  { id: 'TAX005', name: 'Registration Fee', type: 'REGISTRATION', rate: 1, calculationBase: 'AGREEMENT_VALUE', isActive: true },
];

// ============================================
// MAIN COMPONENT
// ============================================

export function AdvancedPricingLogic() {
  const [activeTab, setActiveTab] = useState('price-lists');
  const [priceLists, setPriceLists] = useState<PriceList[]>(mockPriceLists);
  const [plcRules, setPlcRules] = useState<PLCRule[]>(mockPLCRules);
  const [discountRules, setDiscountRules] = useState<DiscountRule[]>(mockDiscountRules);
  const [taxConfigs, setTaxConfigs] = useState<TaxConfiguration[]>(mockTaxConfig);
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const filteredPriceLists = useMemo(() => {
    return priceLists.filter(pl =>
      pl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pl.projectName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [priceLists, searchQuery]);

  // ============================================
  // HANDLERS
  // ============================================

  const handleCreatePriceList = useCallback(() => {
    toast({
      title: 'Price List Created',
      description: 'New price list has been created as draft',
    });
  }, [toast]);

  const handleTogglePLCRule = useCallback((ruleId: string) => {
    setPlcRules(prev =>
      prev.map(rule =>
        rule.id === ruleId ? { ...rule, isActive: !rule.isActive } : rule
      )
    );
  }, []);

  const handleToggleDiscountRule = useCallback((ruleId: string) => {
    setDiscountRules(prev =>
      prev.map(rule =>
        rule.id === ruleId ? { ...rule, isActive: !rule.isActive } : rule
      )
    );
  }, []);

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Advanced Pricing</h2>
          <p className="text-muted-foreground">Price lists, PLC, discounts, and tax configuration</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline">
            <History className="mr-2 h-4 w-4" />
            Price History
          </Button>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Price List
          </Button>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="price-lists">
            <DollarSign className="mr-2 h-4 w-4" />
            Price Lists
          </TabsTrigger>
          <TabsTrigger value="plc">
            <Layers className="mr-2 h-4 w-4" />
            PLC Rules
          </TabsTrigger>
          <TabsTrigger value="discounts">
            <Tag className="mr-2 h-4 w-4" />
            Discounts
          </TabsTrigger>
          <TabsTrigger value="taxes">
            <Percent className="mr-2 h-4 w-4" />
            Taxes
          </TabsTrigger>
          <TabsTrigger value="calculator">
            <Calculator className="mr-2 h-4 w-4" />
            Calculator
          </TabsTrigger>
        </TabsList>

        {/* Price Lists Tab */}
        <TabsContent value="price-lists" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search price lists..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select defaultValue="all">
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Upload className="mr-2 h-4 w-4" />
              Import
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredPriceLists.map(pl => (
              <Card key={pl.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{pl.name}</CardTitle>
                      <CardDescription>{pl.projectName}</CardDescription>
                    </div>
                    <Badge variant={pl.status === 'ACTIVE' ? 'default' : pl.status === 'DRAFT' ? 'secondary' : 'outline'}>
                      {pl.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Version</p>
                      <p className="font-medium">{pl.version}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Avg. Price</p>
                      <p className="font-medium">₹{pl.avgPrice.toLocaleString()}/sq.ft</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Units</p>
                      <p className="font-medium">{pl.totalUnits}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Effective</p>
                      <p className="font-medium">{new Date(pl.effectiveFrom).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="flex items-center gap-2">
                    <Button size="sm" className="flex-1">
                      <Edit className="mr-2 h-3 w-3" />
                      Edit
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1">
                      <Copy className="mr-2 h-3 w-3" />
                      Clone
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* PLC Rules Tab */}
        <TabsContent value="plc" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Preferential Location Charges</CardTitle>
                <CardDescription>Configure additional charges for preferred locations</CardDescription>
              </div>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add PLC Rule
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rule Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Calculation</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plcRules.map(rule => (
                    <TableRow key={rule.id}>
                      <TableCell className="font-medium">{rule.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{rule.type}</Badge>
                      </TableCell>
                      <TableCell>{rule.calculationType}</TableCell>
                      <TableCell className="font-medium">
                        {rule.value > 0 ? '+' : ''}{rule.value}%
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={rule.isActive}
                          onCheckedChange={() => handleTogglePLCRule(rule.id)}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>PLC Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 border rounded-lg">
                  <p className="text-2xl font-bold">{plcRules.filter(r => r.isActive).length}</p>
                  <p className="text-sm text-muted-foreground">Active Rules</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <p className="text-2xl font-bold">4</p>
                  <p className="text-sm text-muted-foreground">Rule Types</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <p className="text-2xl font-bold text-green-600">+8%</p>
                  <p className="text-sm text-muted-foreground">Max Premium</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <p className="text-2xl font-bold text-red-600">-2%</p>
                  <p className="text-sm text-muted-foreground">Max Discount</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Discounts Tab */}
        <TabsContent value="discounts" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Discount Rules</CardTitle>
                <CardDescription>Configure discount rules and approval workflows</CardDescription>
              </div>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Discount
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Discount Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Max Discount</TableHead>
                    <TableHead>Approval</TableHead>
                    <TableHead>Valid Until</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {discountRules.map(rule => (
                    <TableRow key={rule.id}>
                      <TableCell className="font-medium">{rule.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{rule.type.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        {rule.discountType === 'PERCENTAGE' ? `${rule.value}%` : `₹${rule.value.toLocaleString()}`}
                      </TableCell>
                      <TableCell>
                        {rule.maxDiscount ? `₹${rule.maxDiscount.toLocaleString()}` : '-'}
                      </TableCell>
                      <TableCell>
                        {rule.requiresApproval ? (
                          <Badge variant="secondary">Required</Badge>
                        ) : (
                          <Badge variant="outline">Auto</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {rule.validTo ? new Date(rule.validTo).toLocaleDateString() : 'No Expiry'}
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={rule.isActive}
                          onCheckedChange={() => handleToggleDiscountRule(rule.id)}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Taxes Tab */}
        <TabsContent value="taxes" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Tax Configuration</CardTitle>
                <CardDescription>GST, Stamp Duty, and other tax configurations</CardDescription>
              </div>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Tax
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tax Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Rate</TableHead>
                    <TableHead>Calculation Base</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {taxConfigs.map(tax => (
                    <TableRow key={tax.id}>
                      <TableCell className="font-medium">{tax.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{tax.type}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{tax.rate}%</TableCell>
                      <TableCell>{tax.calculationBase.replace('_', ' ')}</TableCell>
                      <TableCell>{tax.state || 'All India'}</TableCell>
                      <TableCell>
                        <Switch checked={tax.isActive} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Calculator Tab */}
        <TabsContent value="calculator" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Price Calculator</CardTitle>
                <CardDescription>Calculate final property price with all charges</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Project</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select project" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sunset">Sunset Heights</SelectItem>
                      <SelectItem value="green">Green Valley</SelectItem>
                      <SelectItem value="royal">Royal Enclave</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Unit Type</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select unit" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1bhk">1 BHK</SelectItem>
                        <SelectItem value="2bhk">2 BHK</SelectItem>
                        <SelectItem value="3bhk">3 BHK</SelectItem>
                        <SelectItem value="4bhk">4 BHK</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Floor</Label>
                    <Input type="number" placeholder="Floor number" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Carpet Area (sq.ft)</Label>
                    <Input type="number" placeholder="Area" defaultValue="1200" />
                  </div>
                  <div className="space-y-2">
                    <Label>Base Price (₹/sq.ft)</Label>
                    <Input type="number" placeholder="Price" defaultValue="6500" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>PLC Applicable</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Floor Rise', 'Park View', 'Corner Unit', 'East Facing'].map(plc => (
                      <div key={plc} className="flex items-center space-x-2">
                        <Switch id={plc} />
                        <Label htmlFor={plc} className="text-sm">{plc}</Label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Discount</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select discount" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Discount</SelectItem>
                      <SelectItem value="early">Early Bird (5%)</SelectItem>
                      <SelectItem value="bulk">Bulk Booking (3%)</SelectItem>
                      <SelectItem value="senior">Senior Citizen (2%)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full">
                  <Calculator className="mr-2 h-4 w-4" />
                  Calculate Price
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Price Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Base Price</span>
                      <span className="font-medium">₹78,00,000</span>
                    </div>
                    <Progress value={70} className="h-2" />
                  </div>
                  <Separator />
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Floor Rise (4%)</span>
                      <span className="font-medium text-green-600">+₹3,12,000</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Park View PLC (3%)</span>
                      <span className="font-medium text-green-600">+₹2,34,000</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Corner Premium (2.5%)</span>
                      <span className="font-medium text-green-600">+₹1,95,000</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Early Bird Discount (5%)</span>
                      <span className="font-medium text-red-600">-₹4,27,050</span>
                    </div>
                  </div>
                  <Separator />
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Subtotal</span>
                      <span className="font-medium">₹81,13,950</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">GST (5%)</span>
                      <span className="font-medium">₹4,05,698</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Stamp Duty (6%)</span>
                      <span className="font-medium">₹4,86,837</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Registration (1%)</span>
                      <span className="font-medium">₹81,140</span>
                    </div>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between text-lg">
                    <span className="font-semibold">Total Price</span>
                    <span className="font-bold">₹90,87,625</span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1">
                      <Download className="mr-2 h-4 w-4" />
                      Download
                    </Button>
                    <Button variant="outline" className="flex-1">
                      <FileText className="mr-2 h-4 w-4" />
                      Generate Quote
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default AdvancedPricingLogic;
