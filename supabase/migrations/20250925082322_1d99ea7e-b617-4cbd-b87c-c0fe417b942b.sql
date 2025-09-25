-- Add CO2 tracking to profiles table
ALTER TABLE public.profiles 
ADD COLUMN total_co2_saved_kg DECIMAL(10,2) DEFAULT 0.00;

-- Add CO2 tracking to ride bookings
ALTER TABLE public.ride_bookings
ADD COLUMN co2_saved_kg DECIMAL(10,2) DEFAULT 0.00;

-- Update the ride booking trigger to calculate and award CO2 savings
CREATE OR REPLACE FUNCTION public.calculate_co2_savings()
RETURNS TRIGGER AS $$
DECLARE
  ride_distance DECIMAL(10,2);
  co2_per_km DECIMAL(5,2) := 0.12; -- 120g CO2 per km for average car
  co2_savings DECIMAL(10,2);
BEGIN
  -- Get the distance for this ride
  SELECT distance_km INTO ride_distance
  FROM public.rides
  WHERE id = NEW.ride_id;
  
  -- Calculate CO2 savings (assuming carpooling saves 50% of emissions)
  co2_savings := ride_distance * co2_per_km * 0.5;
  
  -- Update the booking record with CO2 savings
  NEW.co2_saved_kg := co2_savings;
  
  -- Update user's total CO2 savings in profile
  UPDATE public.profiles
  SET total_co2_saved_kg = total_co2_saved_kg + co2_savings
  WHERE user_id = NEW.passenger_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for CO2 calculation on ride bookings
CREATE TRIGGER calculate_co2_savings_trigger
  BEFORE INSERT ON public.ride_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_co2_savings();