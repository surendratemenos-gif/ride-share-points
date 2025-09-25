import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Car, 
  Wallet, 
  FileCheck, 
  Users, 
  MapPin, 
  Clock,
  Plus,
  Eye,
  CheckCircle,
  AlertCircle,
  Shield
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'react-router-dom';
import MilestoneProgress from '@/components/MilestoneProgress';
import CO2Impact from '@/components/CO2Impact';

interface Profile {
  id: string;
  full_name: string;
  kyc_verified: boolean;
  kyc_status: 'pending' | 'approved' | 'rejected';
}

interface Wallet {
  balance: number;
  total_earned: number;
  total_spent: number;
}

interface Ride {
  id: string;
  origin: string;
  destination: string;
  distance_km: number;
  total_points: number;
  available_seats: number;
  departure_time: string;
  status: string;
}

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [myRides, setMyRides] = useState<Ride[]>([]);
  const [availableRides, setAvailableRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchUserData();
    }
  }, [user]);

  const fetchUserData = async () => {
    if (!user) return;

    try {
      // Fetch profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Fetch wallet
      const { data: walletData, error: walletError } = await supabase
        .from('wallet')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (walletError) throw walletError;
      setWallet(walletData);

      // Fetch my rides
      const { data: myRidesData, error: myRidesError } = await supabase
        .from('rides')
        .select('*')
        .eq('driver_id', user.id)
        .order('created_at', { ascending: false })
        .limit(3);

      if (myRidesError) throw myRidesError;
      setMyRides(myRidesData || []);

      // Fetch available rides (not created by current user)
      const { data: availableRidesData, error: availableRidesError } = await supabase
        .from('rides')
        .select('*')
        .neq('driver_id', user.id)
        .eq('status', 'active')
        .order('departure_time', { ascending: true })
        .limit(3);

      if (availableRidesError) throw availableRidesError;
      setAvailableRides(availableRidesData || []);

    } catch (error) {
      console.error('Error fetching user data:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data. Please refresh the page.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
  };

  const handleBookRide = async (rideId: string, totalPoints: number, availableSeats: number) => {
    if (!user) return;

    try {
      // Check user's wallet balance
      if (!wallet || wallet.balance < totalPoints) {
        toast({
          title: "Insufficient Balance",
          description: `You need ${totalPoints} points but only have ${wallet?.balance || 0} points.`,
          variant: "destructive",
        });
        return;
      }

      if (availableSeats <= 0) {
        toast({
          title: "No Seats Available",
          description: "This ride is fully booked.",
          variant: "destructive",
        });
        return;
      }

      // Get ride details for CO2 calculation
      const { data: rideData, error: rideError } = await supabase
        .from('rides')
        .select('distance_km')
        .eq('id', rideId)
        .single();

      if (rideError) throw rideError;

      const co2Saved = (rideData.distance_km * 0.12 * 0.5).toFixed(1); // CO2 savings calculation

      // Create booking record
      const { error: bookingError } = await supabase
        .from('ride_bookings')
        .insert({
          passenger_id: user.id,
          ride_id: rideId,
          points_paid: totalPoints,
          seats_booked: 1,
          status: 'confirmed'
        });

      if (bookingError) throw bookingError;

      // Update wallet balance and total_spent
      const { error: walletUpdateError } = await supabase
        .from('wallet')
        .update({
          balance: wallet.balance - totalPoints,
          total_spent: wallet.total_spent + totalPoints
        })
        .eq('user_id', user.id);

      if (walletUpdateError) throw walletUpdateError;

      // Create wallet transaction record
      const { error: transactionError } = await supabase
        .from('wallet_transactions')
        .insert({
          user_id: user.id,
          amount: -totalPoints,
          transaction_type: 'debit',
          description: 'Ride booking payment',
          ride_id: rideId
        });

      if (transactionError) throw transactionError;

      // Update ride available seats
      const { error: rideUpdateError } = await supabase
        .from('rides')
        .update({
          available_seats: availableSeats - 1
        })
        .eq('id', rideId);

      if (rideUpdateError) throw rideUpdateError;

      toast({
        title: "Booking Confirmed! 🌱",
        description: `Successfully booked ride for ${totalPoints} points. You saved ${co2Saved}kg CO₂!`,
      });

      // Refresh the dashboard data
      fetchUserData();

    } catch (error) {
      console.error('Error booking ride:', error);
      toast({
        title: "Booking Failed",
        description: "Failed to book ride. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getKYCStatusBadge = (status: string, verified: boolean) => {
    if (verified) {
      return <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Verified</Badge>;
    }
    
    switch (status) {
      case 'pending':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline">Not Started</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Car className="w-8 h-8 animate-pulse text-primary mx-auto mb-2" />
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Welcome back, {profile?.full_name || 'User'}!
            </h1>
            <p className="text-muted-foreground">
              Ready to make your next eco-friendly journey?
            </p>
          </div>
          <Button onClick={handleLogout} variant="outline">
            Sign Out
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Wallet Balance */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Points Balance</CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {wallet?.balance || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Available points
              </p>
            </CardContent>
          </Card>

          {/* Total Earned */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Earned</CardTitle>
              <Plus className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {wallet?.total_earned || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Points earned
              </p>
            </CardContent>
          </Card>

          {/* Total Spent */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
              <Users className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {wallet?.total_spent || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Points spent
              </p>
            </CardContent>
          </Card>

          {/* KYC Status */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">KYC Status</CardTitle>
              <FileCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="mb-2">
                {getKYCStatusBadge(profile?.kyc_status || '', profile?.kyc_verified || false)}
              </div>
              <p className="text-xs text-muted-foreground">
                Verification status
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Monthly Milestones Progress and CO2 Impact */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <MilestoneProgress compact />
          <CO2Impact compact />
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Link to="/offer-ride">
            <Button className="w-full h-24 flex flex-col">
              <Car className="w-6 h-6 mb-2" />
              Offer Ride
            </Button>
          </Link>
          <Link to="/rides">
            <Button variant="outline" className="w-full h-24 flex flex-col">
              <MapPin className="w-6 h-6 mb-2" />
              Find Rides
            </Button>
          </Link>
          <Link to="/kyc">
            <Button variant="outline" className="w-full h-24 flex flex-col">
              <FileCheck className="w-6 h-6 mb-2" />
              KYC Verification
            </Button>
          </Link>
          <Link to="/wallet">
            <Button variant="outline" className="w-full h-24 flex flex-col">
              <Wallet className="w-6 h-6 mb-2" />
              Wallet
            </Button>
          </Link>
        </div>

        {/* Admin Section - Only shown to admins */}
        {isAdmin && (
          <div className="mb-8">
            <Card className="border-orange-200 bg-orange-50/50">
              <CardHeader>
                <CardTitle className="flex items-center text-orange-800">
                  <Shield className="w-5 h-5 mr-2" />
                  Admin Panel
                </CardTitle>
                <CardDescription>
                  Manage users, KYC verification, and platform overview
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link to="/admin">
                  <Button variant="outline" className="border-orange-200 text-orange-800 hover:bg-orange-100">
                    <Shield className="w-4 h-4 mr-2" />
                    Access Admin Dashboard
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* My Rides */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Car className="w-5 h-5 mr-2" />
                My Rides
              </CardTitle>
              <CardDescription>
                Rides you've offered
              </CardDescription>
            </CardHeader>
            <CardContent>
              {myRides.length > 0 ? (
                <div className="space-y-4">
                  {myRides.map((ride) => (
                    <div key={ride.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium">{ride.origin} → {ride.destination}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(ride.departure_time).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge>{ride.status}</Badge>
                      </div>
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>{ride.distance_km}km</span>
                        <span>{ride.total_points} points</span>
                        <span>{ride.available_seats} seats</span>
                      </div>
                    </div>
                  ))}
                  <Link to="/my-rides">
                    <Button variant="outline" className="w-full">
                      <Eye className="w-4 h-4 mr-2" />
                      View All My Rides
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Car className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground mb-4">You haven't offered any rides yet</p>
                  <Link to="/offer-ride">
                    <Button>
                      <Plus className="w-4 h-4 mr-2" />
                      Offer Your First Ride
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Available Rides */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <MapPin className="w-5 h-5 mr-2" />
                Available Rides
              </CardTitle>
              <CardDescription>
                Rides you can join
              </CardDescription>
            </CardHeader>
            <CardContent>
              {availableRides.length > 0 ? (
                <div className="space-y-4">
                  {availableRides.map((ride) => (
                    <div key={ride.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium">{ride.origin} → {ride.destination}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(ride.departure_time).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant="secondary">{ride.available_seats} seats</Badge>
                      </div>
                      <div className="flex justify-between items-center text-sm text-muted-foreground mb-3">
                        <span>{ride.distance_km}km</span>
                        <span>{ride.total_points} points</span>
                      </div>
                      <Button 
                        onClick={() => handleBookRide(ride.id, ride.total_points, ride.available_seats)}
                        size="sm" 
                        className="w-full"
                        disabled={ride.available_seats === 0}
                      >
                        {ride.available_seats === 0 ? 'Fully Booked' : 'Book Ride'}
                      </Button>
                    </div>
                  ))}
                  <Link to="/rides">
                    <Button variant="outline" className="w-full">
                      <Eye className="w-4 h-4 mr-2" />
                      Browse All Rides
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="text-center py-8">
                  <MapPin className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No rides available right now</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}