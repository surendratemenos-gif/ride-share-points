import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Wallet as WalletIcon, 
  ArrowLeft, 
  Plus, 
  Minus, 
  TrendingUp, 
  TrendingDown,
  Clock,
  Car,
  MapPin,
  Trophy
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import MilestoneProgress from '@/components/MilestoneProgress';
import CO2Impact from '@/components/CO2Impact';

interface Wallet {
  balance: number;
  total_earned: number;
  total_spent: number;
}

interface Transaction {
  id: string;
  amount: number;
  transaction_type: 'credit' | 'debit';
  description: string;
  created_at: string;
  ride_id?: string;
}

export default function Wallet() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchWalletData();
    }
  }, [user]);

  const fetchWalletData = async () => {
    if (!user) return;

    try {
      // Fetch wallet info
      const { data: walletData, error: walletError } = await supabase
        .from('wallet')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (walletError) throw walletError;
      setWallet(walletData);

      // Fetch transactions
      const { data: transactionsData, error: transactionsError } = await supabase
        .from('wallet_transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (transactionsError) throw transactionsError;
      setTransactions(transactionsData as Transaction[] || []);

    } catch (error) {
      console.error('Error fetching wallet data:', error);
      toast({
        title: "Error",
        description: "Failed to load wallet data. Please refresh the page.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getTransactionIcon = (type: string, description: string) => {
    if (description.includes('KYC')) return <Plus className="w-4 h-4 text-green-600" />;
    if (description.includes('Ride')) {
      return type === 'credit' ? 
        <Car className="w-4 h-4 text-blue-600" /> : 
        <MapPin className="w-4 h-4 text-orange-600" />;
    }
    return type === 'credit' ? 
      <Plus className="w-4 h-4 text-green-600" /> : 
      <Minus className="w-4 h-4 text-red-600" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <WalletIcon className="w-8 h-8 animate-pulse text-primary mx-auto mb-2" />
          <p>Loading wallet...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center mb-6">
          <Link to="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Your Wallet</h1>
          <p className="text-muted-foreground">
            Manage your Eco-Ride points and track your transactions
          </p>
        </div>

        {/* Wallet Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="md:col-span-1">
            <CardHeader className="text-center">
              <WalletIcon className="w-12 h-12 mx-auto mb-2 text-primary" />
              <CardTitle className="text-3xl font-bold text-primary">
                {wallet?.balance || 0}
              </CardTitle>
              <CardDescription>Available Points</CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Earned</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                +{wallet?.total_earned || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Points earned from rides
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                -{wallet?.total_spent || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Points spent on rides
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Monthly Milestones and CO2 Impact */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <MilestoneProgress />
          <CO2Impact />
        </div>

        {/* How to Earn Points */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Plus className="w-5 h-5 mr-2 text-green-600" />
              How to Earn Points
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <Plus className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <h4 className="font-semibold">Complete KYC Verification</h4>
                  <p className="text-sm text-muted-foreground">Get 1000 bonus points</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <Car className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-semibold">Offer Rides</h4>
                  <p className="text-sm text-muted-foreground">Earn 50 points per km driven</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center">
                  <Trophy className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <h4 className="font-semibold">Monthly Milestones</h4>
                  <p className="text-sm text-muted-foreground">Bonus points for 10k/15k/20k</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transaction History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Transaction History
            </CardTitle>
            <CardDescription>
              Your recent point transactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {transactions.length > 0 ? (
              <div className="space-y-4">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      {getTransactionIcon(transaction.transaction_type, transaction.description)}
                      <div>
                        <p className="font-medium">{transaction.description}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(transaction.created_at).toLocaleDateString()} at{' '}
                          {new Date(transaction.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${
                        transaction.transaction_type === 'credit' 
                          ? 'text-green-600' 
                          : 'text-red-600'
                      }`}>
                        {transaction.transaction_type === 'credit' ? '+' : '-'}
                        {transaction.amount} points
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Clock className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground mb-4">No transactions yet</p>
                <p className="text-sm text-muted-foreground">
                  Complete your KYC verification or offer your first ride to see transactions here.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
            <CardContent className="p-6">
              <div className="flex items-center mb-4">
                <Car className="w-8 h-8 text-primary mr-3" />
                <div>
                  <h3 className="font-semibold">Offer a Ride</h3>
                  <p className="text-sm text-muted-foreground">
                    Earn 50 points per kilometer
                  </p>
                </div>
              </div>
              <Link to="/offer-ride">
                <Button className="w-full">
                  Start Earning Points
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-6">
              <div className="flex items-center mb-4">
                <Plus className="w-8 h-8 text-green-600 mr-3" />
                <div>
                  <h3 className="font-semibold">Complete KYC</h3>
                  <p className="text-sm text-muted-foreground">
                    Get 1000 bonus points
                  </p>
                </div>
              </div>
              <Link to="/kyc">
                <Button variant="outline" className="w-full border-green-200 text-green-700 hover:bg-green-50">
                  Verify Identity
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}