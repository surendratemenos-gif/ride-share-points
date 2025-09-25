import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  MapPin, 
  Clock,
  Users,
  Search,
  Car,
  ArrowLeft,
  Calendar
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'react-router-dom';

interface Ride {
  id: string;
  driver_id: string;
  origin: string;
  destination: string;
  distance_km: number;
  total_points: number;
  available_seats: number;
  departure_time: string;
  status: string;
  created_at: string;
}

export default function FindRides() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (user) {
      fetchAvailableRides();
    }
  }, [user]);

  const fetchAvailableRides = async () => {
    if (!user) return;

    try {
      const { data: ridesData, error } = await supabase
        .from('rides')
        .select('*')
        .neq('driver_id', user.id)
        .eq('status', 'active')
        .order('departure_time', { ascending: true });

      if (error) throw error;
      setRides(ridesData || []);

    } catch (error) {
      console.error('Error fetching rides:', error);
      toast({
        title: "Error",
        description: "Failed to load available rides. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredRides = rides.filter(ride => 
    ride.origin.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ride.destination.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleBookRide = async (rideId: string, totalPoints: number, availableSeats: number) => {
    if (!user) return;

    try {
      // Check user's wallet balance first
      const { data: walletData, error: walletError } = await supabase
        .from('wallet')
        .select('balance, total_spent')
        .eq('user_id', user.id)
        .single();

      if (walletError) throw walletError;

      if (!walletData || walletData.balance < totalPoints) {
        toast({
          title: "Insufficient Balance",
          description: `You need ${totalPoints} points but only have ${walletData?.balance || 0} points.`,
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
          balance: walletData.balance - totalPoints,
          total_spent: walletData.total_spent + totalPoints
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

      // Refresh the rides list
      fetchAvailableRides();

    } catch (error) {
      console.error('Error booking ride:', error);
      toast({
        title: "Booking Failed",
        description: "Failed to book ride. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Car className="w-8 h-8 animate-pulse text-primary mx-auto mb-2" />
          <p>Finding available rides...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <Link to="/">
              <Button variant="ghost" size="sm" className="mr-4">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Find Rides</h1>
              <p className="text-muted-foreground">
                Discover available carpools and save points
              </p>
            </div>
          </div>
        </div>

        {/* Search */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Search className="w-5 h-5 mr-2" />
              Search Rides
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search by origin or destination..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Rides List */}
        <div className="space-y-4">
          {filteredRides.length > 0 ? (
            filteredRides.map((ride) => (
              <Card key={ride.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-lg font-semibold flex items-center">
                            <MapPin className="w-4 h-4 mr-2 text-primary" />
                            {ride.origin} → {ride.destination}
                          </h3>
                          <div className="flex items-center text-sm text-muted-foreground mt-1">
                            <Calendar className="w-4 h-4 mr-1" />
                            {new Date(ride.departure_time).toLocaleString()}
                          </div>
                        </div>
                        <Badge variant="secondary" className="ml-4">
                          <Users className="w-3 h-3 mr-1" />
                          {ride.available_seats} seats
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                        <div className="flex items-center">
                          <Car className="w-4 h-4 mr-2 text-muted-foreground" />
                          <span>{ride.distance_km} km</span>
                        </div>
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-2 text-muted-foreground" />
                          <span>{ride.total_points} points</span>
                        </div>
                        <div className="flex items-center">
                          <Badge variant="outline">{ride.status}</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 lg:mt-0 lg:ml-6">
                      <Button 
                        onClick={() => handleBookRide(ride.id, ride.total_points, ride.available_seats)}
                        className="w-full lg:w-auto"
                        disabled={ride.available_seats === 0}
                      >
                        {ride.available_seats === 0 ? 'Fully Booked' : 'Book Ride'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <MapPin className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">
                  {searchTerm ? 'No matching rides found' : 'No rides available'}
                </h3>
                <p className="text-muted-foreground mb-4">
                  {searchTerm 
                    ? 'Try adjusting your search terms or check back later.' 
                    : 'Check back later for new ride opportunities.'
                  }
                </p>
                {searchTerm && (
                  <Button variant="outline" onClick={() => setSearchTerm('')}>
                    Clear Search
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}