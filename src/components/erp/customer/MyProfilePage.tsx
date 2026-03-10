'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  User, Mail, Phone, MapPin, Building, Calendar, Edit, Save,
  Upload, FileText, Download, Eye, Trash2
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  salutation: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: Date;
  gender: string;
  panNumber: string;
  aadhaarNumber: string;
  occupation: string;
  companyName?: string;
  permanentAddress: string;
  permanentCity: string;
  permanentState: string;
  permanentPincode: string;
  communicationAddress: string;
  communicationCity: string;
  communicationState: string;
  communicationPincode: string;
}

interface Document {
  id: string;
  name: string;
  type: string;
  status: 'VERIFIED' | 'PENDING' | 'REJECTED';
  uploadedAt: Date;
}

// Mock data
const mockProfile: Profile = {
  id: 'U001',
  name: 'Rajesh Kumar',
  email: 'rajesh.kumar@email.com',
  phone: '+91-98765-43210',
  salutation: 'Mr.',
  firstName: 'Rajesh',
  lastName: 'Kumar',
  dateOfBirth: new Date('1985-05-15'),
  gender: 'Male',
  panNumber: 'ABCDE1234F',
  aadhaarNumber: '1234-5678-9012',
  occupation: 'Software Engineer',
  companyName: 'Tech Corp India',
  permanentAddress: '123, MG Road',
  permanentCity: 'Bangalore',
  permanentState: 'Karnataka',
  permanentPincode: '560001',
  communicationAddress: '123, MG Road',
  communicationCity: 'Bangalore',
  communicationState: 'Karnataka',
  communicationPincode: '560001',
};

const mockDocuments: Document[] = [
  { id: '1', name: 'PAN Card', type: 'PDF', status: 'VERIFIED', uploadedAt: new Date('2024-01-01') },
  { id: '2', name: 'Aadhaar Card', type: 'PDF', status: 'VERIFIED', uploadedAt: new Date('2024-01-01') },
  { id: '3', name: 'Passport Photo', type: 'JPG', status: 'VERIFIED', uploadedAt: new Date('2024-01-01') },
  { id: '4', name: 'Address Proof', type: 'PDF', status: 'PENDING', uploadedAt: new Date('2024-03-01') },
];

export default function MyProfilePage() {
  const [profile] = useState<Profile>(mockProfile);
  const [documents] = useState<Document[]>(mockDocuments);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'VERIFIED': return 'bg-green-100 text-green-800';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
          <p className="text-gray-500">Manage your personal information</p>
        </div>
        <Button variant={isEditing ? 'default' : 'outline'} onClick={() => setIsEditing(!isEditing)}>
          {isEditing ? (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </>
          ) : (
            <>
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </>
          )}
        </Button>
      </div>

      {/* Profile Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <div className="relative">
              <Avatar className="h-24 w-24">
                <AvatarImage src={profile.avatar} />
                <AvatarFallback className="text-2xl">
                  {profile.firstName[0]}{profile.lastName[0]}
                </AvatarFallback>
              </Avatar>
              <Button variant="secondary" size="sm" className="absolute -bottom-2 -right-2 rounded-full h-8 w-8 p-0">
                <Upload className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold">{profile.salutation} {profile.name}</h2>
              <div className="mt-2 space-y-1">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>{profile.email}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  <span>{profile.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building className="h-4 w-4" />
                  <span>{profile.companyName || profile.occupation}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Badge variant="default" className="bg-green-600">KYC Verified</Badge>
              <Badge variant="outline">Customer</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="personal">Personal Info</TabsTrigger>
          <TabsTrigger value="address">Address</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        {/* Personal Info Tab */}
        <TabsContent value="personal" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Your personal details as per KYC records</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Salutation</Label>
                  <Input value={profile.salutation} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>First Name</Label>
                  <Input value={profile.firstName} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>Last Name</Label>
                  <Input value={profile.lastName} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={profile.email} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input value={profile.phone} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>Date of Birth</Label>
                  <Input 
                    value={profile.dateOfBirth ? format(profile.dateOfBirth, 'dd/MM/yyyy') : ''} 
                    disabled={!isEditing} 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Gender</Label>
                  <Input value={profile.gender} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>Occupation</Label>
                  <Input value={profile.occupation} disabled={!isEditing} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Identity Details</CardTitle>
              <CardDescription>Government-issued identification</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>PAN Number</Label>
                  <Input value={profile.panNumber} disabled />
                </div>
                <div className="space-y-2">
                  <Label>Aadhaar Number</Label>
                  <Input value={profile.aadhaarNumber} disabled />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Address Tab */}
        <TabsContent value="address" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Permanent Address</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2 md:col-span-2">
                  <Label>Address</Label>
                  <Input value={profile.permanentAddress} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>City</Label>
                  <Input value={profile.permanentCity} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>State</Label>
                  <Input value={profile.permanentState} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>Pincode</Label>
                  <Input value={profile.permanentPincode} disabled={!isEditing} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Communication Address</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2 md:col-span-2">
                  <Label>Address</Label>
                  <Input value={profile.communicationAddress} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>City</Label>
                  <Input value={profile.communicationCity} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>State</Label>
                  <Input value={profile.communicationState} disabled={!isEditing} />
                </div>
                <div className="space-y-2">
                  <Label>Pincode</Label>
                  <Input value={profile.communicationPincode} disabled={!isEditing} />
                </div>
              </div>
            </CardContent>
          </Card>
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
                    <th className="text-left p-4">Document</th>
                    <th className="text-left p-4">Type</th>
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
                      <td className="p-4 text-muted-foreground">{doc.type}</td>
                      <td className="p-4 text-muted-foreground">
                        {format(doc.uploadedAt, 'dd MMM yyyy')}
                      </td>
                      <td className="p-4">
                        <Badge className={getStatusColor(doc.status)}>
                          {doc.status}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Update your account password</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Current Password</Label>
                <Input type="password" placeholder="Enter current password" />
              </div>
              <div className="space-y-2">
                <Label>New Password</Label>
                <Input type="password" placeholder="Enter new password" />
              </div>
              <div className="space-y-2">
                <Label>Confirm New Password</Label>
                <Input type="password" placeholder="Confirm new password" />
              </div>
              <Button>Update Password</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Two-Factor Authentication</CardTitle>
              <CardDescription>Add an extra layer of security</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Status</p>
                  <p className="text-sm text-muted-foreground">Two-factor authentication is currently disabled</p>
                </div>
                <Button variant="outline">Enable 2FA</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
