'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Building2, Lock, Mail, AlertCircle, Loader2, Eye, EyeOff, ChevronDown, ChevronUp, Crown, Shield, Target, IndianRupee, Gavel, Home, Users, Package } from 'lucide-react';

// Simplified Quick login credentials - 8 Essential Roles
const CREDENTIAL_CATEGORIES = [
  {
    name: 'Platform Management',
    icon: Crown,
    color: 'bg-gradient-to-r from-purple-500 to-violet-500',
    credentials: [
      { email: 'platform.owner@realestateserp.com', password: 'Platform@123456', label: 'Platform Owner', icon: Crown, description: 'Multi-tenant SaaS admin' },
      { email: 'admin@realestateserp.com', password: 'Admin@123456', label: 'Super Admin', icon: Shield, description: 'Full system access' },
    ],
  },
  {
    name: 'Internal Teams',
    icon: Target,
    color: 'bg-gradient-to-r from-blue-500 to-cyan-500',
    credentials: [
      { email: 'sales.executive@realestateserp.com', password: 'Sales@123456', label: 'Sales Executive', icon: Target, description: 'Lead & customer management' },
      { email: 'finance.manager@realestateserp.com', password: 'Finance@123456', label: 'Finance Manager', icon: IndianRupee, description: 'Payments & commissions' },
      { email: 'legal.manager@realestateserp.com', password: 'Legal@123456', label: 'Legal Manager', icon: Gavel, description: 'KYC & agreements' },
    ],
  },
  {
    name: 'External Users',
    icon: Users,
    color: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    credentials: [
      { email: 'customer@realestateserp.com', password: 'Customer@123456', label: 'Customer', icon: Home, description: 'Bookings & payments' },
      { email: 'channel.partner@realestateserp.com', password: 'Partner@123456', label: 'Channel Partner', icon: Users, description: 'Leads & commissions' },
      { email: 'vendor@realestateserp.com', password: 'Vendor@123456', label: 'Vendor', icon: Package, description: 'POs & invoices' },
    ],
  },
];

// Flatten all credentials for quick access
const ALL_CREDENTIALS = CREDENTIAL_CATEGORIES.flatMap(cat => cat.credentials);

interface LoginScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  loading: boolean;
  error: string | null;
}

export function LoginScreen({ onLogin, loading, error }: LoginScreenProps) {
  const [email, setEmail] = useState('admin@realestateserp.com');
  const [password, setPassword] = useState('Admin@123456');
  const [showPassword, setShowPassword] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['Internal Teams']);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onLogin(email, password);
  };

  const handleQuickLogin = (cred: typeof ALL_CREDENTIALS[0]) => {
    setEmail(cred.email);
    setPassword(cred.password);
  };

  const toggleCategory = (categoryName: string) => {
    setExpandedCategories(prev =>
      prev.includes(categoryName)
        ? prev.filter(c => c !== categoryName)
        : [...prev, categoryName]
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-md space-y-8 animate-slideIn">
        {/* Logo and Brand */}
        <div className="text-center">
          <div className="mx-auto w-16 h-16 bg-gray-900 dark:bg-white rounded-2xl flex items-center justify-center mb-4 shadow-lg">
            <Building2 className="w-8 h-8 text-white dark:text-gray-900" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Real Estate ERP</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">Enterprise Resource Planning System</p>
        </div>

        {/* Login Card */}
        <Card className="border border-gray-200 dark:border-gray-700 shadow-xl">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl">Sign In</CardTitle>
            <CardDescription>Enter your credentials to continue</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive" className="animate-fadeIn">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10"
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-10 w-10"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
              
              {/* Demo Credentials Quick Select */}
              <div className="w-full space-y-2 pt-2 border-t">
                <p className="text-xs text-center text-gray-500 mb-3">Quick Login as:</p>
                <div className="space-y-2">
                  {CREDENTIAL_CATEGORIES.map((category) => {
                    const Icon = category.icon;
                    const isExpanded = expandedCategories.includes(category.name);
                    
                    return (
                      <div key={category.name} className="border rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => toggleCategory(category.name)}
                          className={`w-full flex items-center justify-between p-2.5 text-left ${category.color} text-white`}
                        >
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            <span className="text-sm font-medium">{category.name}</span>
                          </div>
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                        
                        {isExpanded && (
                          <div className="p-2 space-y-1.5 bg-gray-50 dark:bg-gray-800">
                            {category.credentials.map((cred) => {
                              const CredIcon = cred.icon;
                              return (
                                <Button
                                  key={cred.email}
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="w-full text-xs h-auto py-2.5 px-3 justify-start"
                                  onClick={() => handleQuickLogin(cred)}
                                >
                                  <CredIcon className="h-3.5 w-3.5 mr-2 text-gray-500" />
                                  <span className="font-medium">{cred.label}</span>
                                  <span className="ml-auto text-gray-400 text-[10px]">{cred.description}</span>
                                </Button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              
              <div className="text-sm text-center text-gray-500">
                <span className="mr-1">Don't have an account?</span>
                <Button variant="link" className="p-0 h-auto" type="button">
                  Contact Admin
                </Button>
              </div>
            </CardFooter>
          </form>
        </Card>
        
        {/* Role Summary */}
        <Card className="bg-white/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
          <CardContent className="p-4">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">8 Essential Roles</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <Crown className="h-3 w-3 text-purple-500" />
                <span>Platform Owner</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Shield className="h-3 w-3 text-red-500" />
                <span>Super Admin</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Target className="h-3 w-3 text-blue-500" />
                <span>Sales Executive</span>
              </div>
              <div className="flex items-center gap-1.5">
                <IndianRupee className="h-3 w-3 text-green-500" />
                <span>Finance Manager</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Gavel className="h-3 w-3 text-orange-500" />
                <span>Legal Manager</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Home className="h-3 w-3 text-teal-500" />
                <span>Customer</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="h-3 w-3 text-indigo-500" />
                <span>Channel Partner</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Package className="h-3 w-3 text-amber-500" />
                <span>Vendor</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default LoginScreen;
