-- Create sample test users with completed KYC and rides

-- Insert test user profiles (assuming these users have signed up through auth)
INSERT INTO public.profiles (user_id, full_name, phone, city, state, address, kyc_verified, kyc_status, date_of_birth, gender, pincode) VALUES
('11111111-1111-1111-1111-111111111111', 'Rahul Sharma', '+91-9876543210', 'Mumbai', 'Maharashtra', '123 Marine Drive, Mumbai', true, 'approved', '1990-05-15', 'Male', '400001'),
('22222222-2222-2222-2222-222222222222', 'Priya Patel', '+91-9876543211', 'Ahmedabad', 'Gujarat', '456 CG Road, Ahmedabad', true, 'approved', '1985-08-22', 'Female', '380009'),
('33333333-3333-3333-3333-333333333333', 'Amit Kumar', '+91-9876543212', 'Delhi', 'Delhi', '789 Connaught Place, New Delhi', true, 'approved', '1988-12-10', 'Male', '110001'),
('44444444-4444-4444-4444-444444444444', 'Sneha Reddy', '+91-9876543213', 'Bangalore', 'Karnataka', '321 Brigade Road, Bangalore', true, 'approved', '1992-03-18', 'Female', '560001');

-- Create wallets for test users with some initial balance
INSERT INTO public.wallet (user_id, balance, total_earned, total_spent) VALUES
('11111111-1111-1111-1111-111111111111', 2500, 1500, 0),
('22222222-2222-2222-2222-222222222222', 3200, 2200, 0),
('33333333-3333-3333-3333-333333333333', 1800, 800, 200),
('44444444-4444-4444-4444-444444444444', 4500, 3500, 0);

-- Add KYC completion bonus transactions
INSERT INTO public.wallet_transactions (user_id, amount, transaction_type, description) VALUES
('11111111-1111-1111-1111-111111111111', 1000, 'credit', 'KYC Verification Bonus'),
('22222222-2222-2222-2222-222222222222', 1000, 'credit', 'KYC Verification Bonus'),
('33333333-3333-3333-3333-333333333333', 1000, 'credit', 'KYC Verification Bonus'),
('44444444-4444-4444-4444-444444444444', 1000, 'credit', 'KYC Verification Bonus');

-- Create sample rides
INSERT INTO public.rides (driver_id, origin, destination, departure_time, available_seats, distance_km, total_points, status) VALUES
('11111111-1111-1111-1111-111111111111', 'Mumbai Central Station', 'Mumbai Airport (BOM)', '2024-01-15 08:00:00+05:30', 3, 25.5, 1275, 'active'),
('11111111-1111-1111-1111-111111111111', 'Bandra West', 'Powai', '2024-01-15 18:30:00+05:30', 2, 18.2, 910, 'active'),
('22222222-2222-2222-2222-222222222222', 'Ahmedabad Railway Station', 'Gandhinagar', '2024-01-16 07:00:00+05:30', 4, 32.0, 1600, 'active'),
('22222222-2222-2222-2222-222222222222', 'SG Highway', 'Sarkhej', '2024-01-16 19:00:00+05:30', 3, 15.8, 790, 'active'),
('33333333-3333-3333-3333-333333333333', 'New Delhi Railway Station', 'IGI Airport Terminal 3', '2024-01-17 06:30:00+05:30', 3, 22.4, 1120, 'active'),
('33333333-3333-3333-3333-333333333333', 'Connaught Place', 'Gurgaon Cyber City', '2024-01-17 09:15:00+05:30', 2, 28.7, 1435, 'active'),
('44444444-4444-4444-4444-444444444444', 'Bangalore City Railway Station', 'Electronic City', '2024-01-18 07:45:00+05:30', 4, 19.6, 980, 'active'),
('44444444-4444-4444-4444-444444444444', 'Koramangala', 'Whitefield', '2024-01-18 17:30:00+05:30', 3, 24.1, 1205, 'active');

-- Add some ride earnings to wallet transactions
INSERT INTO public.wallet_transactions (user_id, amount, transaction_type, description) VALUES
('11111111-1111-1111-1111-111111111111', 500, 'credit', 'Ride earnings - previous completed rides'),
('22222222-2222-2222-2222-222222222222', 1200, 'credit', 'Ride earnings - previous completed rides'),
('44444444-4444-4444-4444-444444444444', 2500, 'credit', 'Ride earnings - previous completed rides');

-- Add some booking transactions for test user 33333333 (Amit Kumar)
INSERT INTO public.wallet_transactions (user_id, amount, transaction_type, description) VALUES
('33333333-3333-3333-3333-333333333333', -200, 'debit', 'Ride booking payment');