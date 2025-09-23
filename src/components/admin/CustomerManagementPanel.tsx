import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { Search, Eye, Shield, ShieldOff, Wallet } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Customer {
  id: string;
  user_id: string;
  full_name: string | null;
  phone: string | null;
  kyc_verified: boolean;
  kyc_status: string;
  is_blocked: boolean;
  created_at: string;
  wallet: Array<{
    balance: number;
    total_earned: number;
    total_spent: number;
  }>;
  kyc_documents: Array<{
    document_type: string;
    status: string;
  }>;
}

export function CustomerManagementPanel() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      // Fetch customers (profiles)
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      if (profilesData && profilesData.length > 0) {
        const userIds = profilesData.map(profile => profile.user_id);
        
        // Fetch wallet data
        const { data: walletData } = await supabase
          .from('wallet')
          .select('user_id, balance, total_spent, total_earned')
          .in('user_id', userIds);

        // Fetch KYC documents
        const { data: kycData } = await supabase
          .from('kyc_documents')
          .select('user_id, document_type, status')
          .in('user_id', userIds);

        // Combine the data
        const customersWithDetails = profilesData.map(profile => ({
          ...profile,
          wallet: walletData?.filter(w => w.user_id === profile.user_id) || [],
          kyc_documents: kycData?.filter(k => k.user_id === profile.user_id) || []
        }));

        setCustomers(customersWithDetails as Customer[]);
      } else {
        setCustomers([]);
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch customers',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleBlockStatus = async (customerId: string, isBlocked: boolean) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_blocked: !isBlocked })
        .eq('id', customerId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Customer ${!isBlocked ? 'blocked' : 'unblocked'} successfully`,
      });

      // Refresh the list
      fetchCustomers();
    } catch (error) {
      console.error('Error updating customer status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update customer status',
        variant: 'destructive',
      });
    }
  };

  const filteredCustomers = customers.filter(customer =>
    customer.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone?.includes(searchTerm)
  );

  const getKYCStatusBadge = (status: string, verified: boolean) => {
    if (verified) {
      return <Badge variant="default">Verified</Badge>;
    }
    
    switch (status) {
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'approved':
        return <Badge variant="default">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Customer Management</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Loading customers...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Management</CardTitle>
        <p className="text-sm text-muted-foreground">
          View and manage customer profiles and access
        </p>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search by name or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>KYC Status</TableHead>
                <TableHead>Wallet Balance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{customer.full_name || 'N/A'}</div>
                      <div className="text-sm text-muted-foreground">{customer.phone || 'N/A'}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getKYCStatusBadge(customer.kyc_status, customer.kyc_verified)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Wallet className="h-4 w-4 text-muted-foreground" />
                      {customer.wallet[0]?.balance || 0} pts
                    </div>
                  </TableCell>
                  <TableCell>
                    {customer.is_blocked ? (
                      <Badge variant="destructive">Blocked</Badge>
                    ) : (
                      <Badge variant="default">Active</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {new Date(customer.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedCustomer(customer)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>Customer Details</DialogTitle>
                          </DialogHeader>
                          {selectedCustomer && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="text-sm font-medium">Full Name</label>
                                  <p className="text-sm text-muted-foreground">{selectedCustomer.full_name || 'N/A'}</p>
                                </div>
                                <div>
                                  <label className="text-sm font-medium">Phone</label>
                                  <p className="text-sm text-muted-foreground">{selectedCustomer.phone || 'N/A'}</p>
                                </div>
                                <div>
                                  <label className="text-sm font-medium">KYC Status</label>
                                  <div>{getKYCStatusBadge(selectedCustomer.kyc_status, selectedCustomer.kyc_verified)}</div>
                                </div>
                                <div>
                                  <label className="text-sm font-medium">Account Status</label>
                                  <div>
                                    {selectedCustomer.is_blocked ? (
                                      <Badge variant="destructive">Blocked</Badge>
                                    ) : (
                                      <Badge variant="default">Active</Badge>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {selectedCustomer.wallet[0] && (
                                <div>
                                  <label className="text-sm font-medium">Wallet Information</label>
                                  <div className="grid grid-cols-3 gap-4 mt-2 p-4 border rounded">
                                    <div>
                                      <p className="text-sm text-muted-foreground">Balance</p>
                                      <p className="font-medium">{selectedCustomer.wallet[0].balance} pts</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Total Earned</p>
                                      <p className="font-medium">{selectedCustomer.wallet[0].total_earned} pts</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Total Spent</p>
                                      <p className="font-medium">{selectedCustomer.wallet[0].total_spent} pts</p>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {selectedCustomer.kyc_documents.length > 0 && (
                                <div>
                                  <label className="text-sm font-medium">KYC Documents</label>
                                  <div className="space-y-2 mt-2">
                                    {selectedCustomer.kyc_documents.map((doc, index) => (
                                      <div key={index} className="flex justify-between items-center p-2 border rounded">
                                        <span className="capitalize">{doc.document_type.replace('_', ' ')}</span>
                                        {getKYCStatusBadge(doc.status, false)}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>

                      <Button
                        variant={customer.is_blocked ? "default" : "destructive"}
                        size="sm"
                        onClick={() => toggleBlockStatus(customer.id, customer.is_blocked)}
                        className="flex items-center gap-1"
                      >
                        {customer.is_blocked ? (
                          <>
                            <Shield className="h-4 w-4" />
                            Unblock
                          </>
                        ) : (
                          <>
                            <ShieldOff className="h-4 w-4" />
                            Block
                          </>
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {filteredCustomers.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            {searchTerm ? 'No customers found matching your search.' : 'No customers found.'}
          </div>
        )}
      </CardContent>
    </Card>
  );
}