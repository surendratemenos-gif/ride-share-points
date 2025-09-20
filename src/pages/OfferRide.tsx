import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  Users, 
  Calculator,
  Car,
  AlertCircle
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

interface Profile {
  kyc_verified: boolean;
}

export default function OfferRide() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    departureDate: '',
    departureTime: '',
    availableSeats: 1,
    distanceKm: 0,
    notes: ''
  });

  const pointsPerKm = 50;
  const totalPoints = formData.distanceKm * pointsPerKm;

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('kyc_verified')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile?.kyc_verified) return;

    setLoading(true);

    try {
      // Combine date and time
      const departureDateTime = new Date(`${formData.departureDate}T${formData.departureTime}`);
      
      if (departureDateTime <= new Date()) {
        toast({
          title: "Invalid Date",
          description: "Departure time must be in the future.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const { error } = await supabase
        .from('rides')
        .insert({
          driver_id: user.id,
          origin: formData.origin,
          destination: formData.destination,
          distance_km: formData.distanceKm,
          points_per_km: pointsPerKm,
          total_points: totalPoints,
          available_seats: formData.availableSeats,
          departure_time: departureDateTime.toISOString(),
          status: 'active'
        });

      if (error) throw error;

      toast({
        title: "Ride Offered Successfully!",
        description: `Your ride from ${formData.origin} to ${formData.destination} has been listed.`,
      });

      navigate('/');
    } catch (error) {
      console.error('Error creating ride:', error);
      toast({
        title: "Error",
        description: "Failed to create ride. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (profile && !profile.kyc_verified) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center mb-6">
            <Link to="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>

          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="p-6">
              <div className="flex items-start">
                <AlertCircle className="w-6 h-6 text-orange-600 mr-3 mt-1" />
                <div>
                  <h2 className="text-lg font-semibold text-orange-800 mb-2">
                    KYC Verification Required
                  </h2>
                  <p className="text-orange-700 mb-4">
                    You need to complete your KYC verification before you can offer rides. 
                    This helps ensure the safety and security of our community.
                  </p>
                  <Link to="/kyc">
                    <Button className="bg-orange-600 hover:bg-orange-700">
                      Complete KYC Verification
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center mb-6">
          <Link to="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Offer a Ride</h1>
          <p className="text-muted-foreground">
            Share your journey and earn points while helping others travel eco-friendly
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Route Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <MapPin className="w-5 h-5 mr-2" />
                Route Details
              </CardTitle>
              <CardDescription>
                Enter your starting point and destination
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="origin">From (Starting Location)</Label>
                <Input
                  id="origin"
                  type="text"
                  placeholder="e.g., Mumbai Central"
                  value={formData.origin}
                  onChange={(e) => handleInputChange('origin', e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="destination">To (Destination)</Label>
                <Input
                  id="destination"
                  type="text"
                  placeholder="e.g., Pune Station"
                  value={formData.destination}
                  onChange={(e) => handleInputChange('destination', e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="distance">Distance (km)</Label>
                <Input
                  id="distance"
                  type="number"
                  min="1"
                  step="0.1"
                  placeholder="150"
                  value={formData.distanceKm || ''}
                  onChange={(e) => handleInputChange('distanceKm', parseFloat(e.target.value) || 0)}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Enter the approximate distance in kilometers
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Schedule */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                Schedule
              </CardTitle>
              <CardDescription>
                When are you planning to travel?
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="departureDate">Departure Date</Label>
                  <Input
                    id="departureDate"
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={formData.departureDate}
                    onChange={(e) => handleInputChange('departureDate', e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="departureTime">Departure Time</Label>
                  <Input
                    id="departureTime"
                    type="time"
                    value={formData.departureTime}
                    onChange={(e) => handleInputChange('departureTime', e.target.value)}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Capacity & Earnings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="w-5 h-5 mr-2" />
                Capacity & Earnings
              </CardTitle>
              <CardDescription>
                How many passengers can you take?
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="seats">Available Seats</Label>
                <Input
                  id="seats"
                  type="number"
                  min="1"
                  max="7"
                  value={formData.availableSeats}
                  onChange={(e) => handleInputChange('availableSeats', parseInt(e.target.value))}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Maximum 7 seats available for passengers
                </p>
              </div>
              
              {formData.distanceKm > 0 && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center mb-2">
                    <Calculator className="w-5 h-5 text-green-600 mr-2" />
                    <h4 className="font-semibold text-green-800">Earnings Calculation</h4>
                  </div>
                  <div className="space-y-1 text-sm">
                    <p className="text-green-700">
                      Distance: {formData.distanceKm} km × {pointsPerKm} points/km = {totalPoints} points
                    </p>
                    <p className="text-green-600 font-semibold">
                      You'll earn {totalPoints} points for this ride!
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Additional Notes */}
          <Card>
            <CardHeader>
              <CardTitle>Additional Notes (Optional)</CardTitle>
              <CardDescription>
                Any special instructions or requirements?
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="e.g., Non-smoking car, pickup point details, contact preferences..."
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                rows={3}
              />
            </CardContent>
          </Card>

          {/* Submit */}
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-6">
              <div className="flex items-start">
                <Car className="w-6 h-6 text-primary mr-3 mt-1" />
                <div className="flex-1">
                  <h3 className="font-semibold mb-2">Ready to offer your ride?</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    By offering this ride, you agree to our community guidelines and 
                    commit to providing a safe, friendly journey.
                  </p>
                  <Button 
                    type="submit" 
                    disabled={loading || !formData.origin || !formData.destination || !formData.distanceKm}
                    className="w-full"
                  >
                    {loading ? 'Creating Ride...' : `Offer Ride & Earn ${totalPoints} Points`}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}