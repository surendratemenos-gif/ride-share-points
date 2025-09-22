import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { Users, FileCheck, CreditCard, Car } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { KYCVerificationPanel } from '@/components/admin/KYCVerificationPanel';
import { CustomerManagementPanel } from '@/components/admin/CustomerManagementPanel';

interface AdminStats {
  totalUsers: number;
  pendingKYC: number;
  totalWalletBalance: number;
  totalRides: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    pendingKYC: 0,
    totalWalletBalance: 0,
    totalRides: 0,
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchAdminStats();
  }, []);

  const fetchAdminStats = async () => {
    try {
      // Fetch total users
      const { count: usersCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Fetch pending KYC documents
      const { count: pendingKYCCount } = await supabase
        .from('kyc_documents')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      // Fetch total wallet balance
      const { data: walletData } = await supabase
        .from('wallet')
        .select('balance');
      
      const totalBalance = walletData?.reduce((sum, wallet) => sum + (wallet.balance || 0), 0) || 0;

      // Fetch total rides
      const { count: ridesCount } = await supabase
        .from('rides')
        .select('*', { count: 'exact', head: true });

      setStats({
        totalUsers: usersCount || 0,
        pendingKYC: pendingKYCCount || 0,
        totalWalletBalance: totalBalance,
        totalRides: ridesCount || 0,
      });
    } catch (error) {
      console.error('Error fetching admin stats:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch admin statistics',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage users, KYC verification, and platform overview</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{loading ? '...' : stats.totalUsers}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending KYC</CardTitle>
              <FileCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{loading ? '...' : stats.pendingKYC}</div>
              {stats.pendingKYC > 0 && (
                <Badge variant="destructive" className="mt-1">
                  Requires Attention
                </Badge>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{loading ? '...' : `${stats.totalWalletBalance} pts`}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Rides</CardTitle>
              <Car className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{loading ? '...' : stats.totalRides}</div>
            </CardContent>
          </Card>
        </div>

        {/* Management Tabs */}
        <Tabs defaultValue="kyc" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="kyc">KYC Verification</TabsTrigger>
            <TabsTrigger value="customers">Customer Management</TabsTrigger>
          </TabsList>

          <TabsContent value="kyc">
            <KYCVerificationPanel onStatsUpdate={fetchAdminStats} />
          </TabsContent>

          <TabsContent value="customers">
            <CustomerManagementPanel />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}