-- Fix security warning: Update functions to have immutable search_path
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = 'public'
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

CREATE OR REPLACE FUNCTION public.award_kyc_completion_bonus()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = 'public'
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