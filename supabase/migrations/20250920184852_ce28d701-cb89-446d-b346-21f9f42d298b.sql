-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum for KYC document types
CREATE TYPE kyc_document_type AS ENUM ('aadhar', 'driving_license', 'vehicle_rc');

-- Create enum for KYC verification status
CREATE TYPE kyc_status AS ENUM ('pending', 'approved', 'rejected');

-- Create enum for ride status
CREATE TYPE ride_status AS ENUM ('active', 'completed', 'cancelled');

-- Create profiles table for additional user information
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  full_name TEXT,
  phone TEXT,
  date_of_birth DATE,
  gender TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  pincode TEXT,
  kyc_verified BOOLEAN DEFAULT FALSE,
  kyc_status kyc_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create KYC documents table
CREATE TABLE public.kyc_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  document_type kyc_document_type NOT NULL,
  document_url TEXT NOT NULL,
  document_number TEXT,
  status kyc_status DEFAULT 'pending',
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  verified_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(user_id, document_type)
);

-- Create wallet table for points system
CREATE TABLE public.wallet (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  balance INTEGER DEFAULT 0,
  total_earned INTEGER DEFAULT 0,
  total_spent INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create wallet transactions table
CREATE TABLE public.wallet_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount INTEGER NOT NULL,
  transaction_type TEXT NOT NULL, -- 'credit' or 'debit'
  description TEXT NOT NULL,
  ride_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create rides table
CREATE TABLE public.rides (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  driver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  distance_km DECIMAL(10,2) NOT NULL,
  points_per_km INTEGER DEFAULT 50,
  total_points INTEGER NOT NULL,
  available_seats INTEGER NOT NULL,
  departure_time TIMESTAMP WITH TIME ZONE NOT NULL,
  status ride_status DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create ride bookings table
CREATE TABLE public.ride_bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ride_id UUID REFERENCES public.rides(id) ON DELETE CASCADE NOT NULL,
  passenger_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  seats_booked INTEGER NOT NULL DEFAULT 1,
  points_paid INTEGER NOT NULL,
  booking_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  status TEXT DEFAULT 'confirmed',
  UNIQUE(ride_id, passenger_id)
);

-- Create storage bucket for KYC documents
INSERT INTO storage.buckets (id, name, public) VALUES ('kyc-documents', 'kyc-documents', false);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ride_bookings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for profiles
CREATE POLICY "Users can view their own profile" 
ON public.profiles FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for KYC documents
CREATE POLICY "Users can view their own KYC documents" 
ON public.kyc_documents FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own KYC documents" 
ON public.kyc_documents FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for wallet
CREATE POLICY "Users can view their own wallet" 
ON public.wallet FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own wallet" 
ON public.wallet FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own wallet" 
ON public.wallet FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for wallet transactions
CREATE POLICY "Users can view their own transactions" 
ON public.wallet_transactions FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own transactions" 
ON public.wallet_transactions FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for rides
CREATE POLICY "Everyone can view active rides" 
ON public.rides FOR SELECT 
USING (status = 'active');

CREATE POLICY "Users can create rides" 
ON public.rides FOR INSERT 
WITH CHECK (auth.uid() = driver_id);

CREATE POLICY "Drivers can update their own rides" 
ON public.rides FOR UPDATE 
USING (auth.uid() = driver_id);

-- Create RLS policies for ride bookings
CREATE POLICY "Users can view their own bookings" 
ON public.ride_bookings FOR SELECT 
USING (auth.uid() = passenger_id OR 
       auth.uid() IN (SELECT driver_id FROM public.rides WHERE id = ride_id));

CREATE POLICY "Users can create bookings" 
ON public.ride_bookings FOR INSERT 
WITH CHECK (auth.uid() = passenger_id);

-- Create RLS policies for KYC documents storage
CREATE POLICY "Users can upload their own KYC documents" 
ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'kyc-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own KYC documents" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'kyc-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  
  -- Create wallet with 0 initial balance (will get 1000 points after KYC)
  INSERT INTO public.wallet (user_id, balance)
  VALUES (NEW.id, 0);
  
  RETURN NEW;
END;
$$;

-- Create trigger for new user registration
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to award KYC completion bonus
CREATE OR REPLACE FUNCTION public.award_kyc_completion_bonus()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Check if all required documents are approved
  IF (SELECT COUNT(*) FROM public.kyc_documents 
      WHERE user_id = NEW.user_id 
      AND status = 'approved') >= 3 THEN
    
    -- Update profile KYC status
    UPDATE public.profiles 
    SET kyc_verified = TRUE, kyc_status = 'approved' 
    WHERE user_id = NEW.user_id;
    
    -- Award 1000 bonus points if not already awarded
    IF NOT EXISTS (SELECT 1 FROM public.wallet_transactions 
                   WHERE user_id = NEW.user_id 
                   AND description = 'KYC Verification Bonus') THEN
      
      -- Update wallet balance
      UPDATE public.wallet 
      SET balance = balance + 1000,
          total_earned = total_earned + 1000
      WHERE user_id = NEW.user_id;
      
      -- Record transaction
      INSERT INTO public.wallet_transactions (user_id, amount, transaction_type, description)
      VALUES (NEW.user_id, 1000, 'credit', 'KYC Verification Bonus');
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for KYC document approval
CREATE TRIGGER on_kyc_document_approved
  AFTER UPDATE ON public.kyc_documents
  FOR EACH ROW 
  WHEN (NEW.status = 'approved' AND OLD.status != 'approved')
  EXECUTE FUNCTION public.award_kyc_completion_bonus();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_wallet_updated_at
  BEFORE UPDATE ON public.wallet
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_rides_updated_at
  BEFORE UPDATE ON public.rides
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();