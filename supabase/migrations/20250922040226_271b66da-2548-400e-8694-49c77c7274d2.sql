-- Create user roles enum and table
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Add blocked status to profiles
ALTER TABLE public.profiles ADD COLUMN is_blocked BOOLEAN DEFAULT FALSE;

-- Create security definer function to check user roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
    AND role = _role
  );
$$;

-- Create function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin');
$$;

-- RLS policies for user_roles (admins can manage all roles, users can view their own)
CREATE POLICY "Admins can manage all user roles" 
ON public.user_roles 
FOR ALL 
USING (public.is_admin(auth.uid()));

CREATE POLICY "Users can view their own roles" 
ON public.user_roles 
FOR SELECT 
USING (auth.uid() = user_id);

-- Update profiles policies to allow admin access
CREATE POLICY "Admins can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can update all profiles" 
ON public.profiles 
FOR UPDATE 
USING (public.is_admin(auth.uid()));

-- Update KYC documents policies for admin access
CREATE POLICY "Admins can view all KYC documents" 
ON public.kyc_documents 
FOR SELECT 
USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can update KYC documents" 
ON public.kyc_documents 
FOR UPDATE 
USING (public.is_admin(auth.uid()));

-- Add admin access to wallet data
CREATE POLICY "Admins can view all wallets" 
ON public.wallet 
FOR SELECT 
USING (public.is_admin(auth.uid()));

-- Add admin access to wallet transactions
CREATE POLICY "Admins can view all wallet transactions" 
ON public.wallet_transactions 
FOR SELECT 
USING (public.is_admin(auth.uid()));

-- Add admin access to rides
CREATE POLICY "Admins can view all rides" 
ON public.rides 
FOR SELECT 
USING (public.is_admin(auth.uid()));

-- Add admin access to ride bookings
CREATE POLICY "Admins can view all ride bookings" 
ON public.ride_bookings 
FOR SELECT 
USING (public.is_admin(auth.uid()));