'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  User, Mail, Phone, MapPin, Building, Edit, Save, IndianRupee, FileText
} from 'lucide-react';
import { format } from 'date-fns';
import { useVendorProfile } from '@/hooks/use-erp-api';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function VendorProfilePage() {
  const { data: profileData, isLoading } = useVendorProfile();
  const profile = profileData || {} as any;
  const [isEditing, setIsEditing] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Card>
          <CardContent className="p-6">
            <div className="flex gap-6">
              <Skeleton className="h-20 w-20 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
          <p className="text-gray-500">Manage your vendor profile</p>
        </div>
        <Button variant={isEditing ? 'default' : 'outline'} onClick={() => setIsEditing(!isEditing)}>
          {isEditing ? <><Save className="h-4 w-4 mr-2"/>Save Changes</> : <><Edit className="h-4 w-4 mr-2"/>Edit Profile</>}
        </Button>
      </div>

      {/* Profile Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <Avatar className="h-20 w-20">
              <AvatarFallback className="text-xl">{profile.companyName.slice(0, 2)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h2 className="text-xl font-semibold">{profile.companyName}</h2>
              <p className="text-muted-foreground">{profile.category}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant={profile.status === 'ACTIVE' ? 'default' : 'secondary'} className={profile.status === 'ACTIVE' ? 'bg-green-600' : ''}>{profile.status}</Badge>
                <Badge variant="outline">Rating: {profile.rating}/5</Badge>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div><p className="text-2xl font-bold">{profile.totalOrders}</p><p className="text-sm text-muted-foreground">Total Orders</p></div>
              <div><p className="text-2xl font-bold text-green-600">{formatCurrency(profile.totalValue)}</p><p className="text-sm text-muted-foreground">Total Value</p></div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="company">
        <TabsList>
          <TabsTrigger value="company">Company Info</TabsTrigger>
          <TabsTrigger value="bank">Bank Details</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        <TabsContent value="company" className="space-y-6 mt-6">
          <Card>
            <CardHeader><CardTitle>Company Information</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Company Name</Label>
                  <Input value={profile.companyName} disabled={!isEditing}/>
                </div>
                <div className="space-y-2">
                  <Label>Contact Person</Label>
                  <Input value={profile.contactPerson} disabled={!isEditing}/>
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={profile.email} disabled={!isEditing}/>
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input value={profile.phone} disabled={!isEditing}/>
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Input value={profile.category} disabled/>
                </div>
                <div className="space-y-2">
                  <Label>GST Number</Label>
                  <Input value={profile.gstNumber} disabled/>
                </div>
                <div className="space-y-2">
                  <Label>PAN Number</Label>
                  <Input value={profile.panNumber} disabled/>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Address</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2 md:col-span-2">
                  <Label>Address</Label>
                  <Input value={profile.address} disabled={!isEditing}/>
                </div>
                <div className="space-y-2">
                  <Label>City</Label>
                  <Input value={profile.city} disabled={!isEditing}/>
                </div>
                <div className="space-y-2">
                  <Label>State</Label>
                  <Input value={profile.state} disabled={!isEditing}/>
                </div>
                <div className="space-y-2">
                  <Label>Pincode</Label>
                  <Input value={profile.pincode} disabled={!isEditing}/>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bank" className="space-y-6 mt-6">
          <Card>
            <CardHeader><CardTitle>Bank Details</CardTitle><CardDescription>Payments will be made to this account</CardDescription></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Bank Name</Label>
                  <Input value={profile.bankName} disabled={!isEditing}/>
                </div>
                <div className="space-y-2">
                  <Label>Account Number</Label>
                  <Input value={profile.bankAccount} disabled={!isEditing}/>
                </div>
                <div className="space-y-2">
                  <Label>IFSC Code</Label>
                  <Input value={profile.bankIfsc} disabled={!isEditing}/>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents" className="space-y-6 mt-6">
          <Card>
            <CardHeader><CardTitle>Submitted Documents</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { name: 'GST Certificate', status: 'Verified', date: '2024-01-01' },
                  { name: 'PAN Card', status: 'Verified', date: '2024-01-01' },
                  { name: 'Company Registration', status: 'Verified', date: '2024-01-01' },
                  { name: 'Bank Statement', status: 'Verified', date: '2024-01-01' },
                ].map((doc, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-muted-foreground"/>
                      <div>
                        <p className="font-medium">{doc.name}</p>
                        <p className="text-sm text-muted-foreground">Submitted: {format(new Date(doc.date), 'dd MMM yyyy')}</p>
                      </div>
                    </div>
                    <Badge className="bg-green-100 text-green-800">{doc.status}</Badge>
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
