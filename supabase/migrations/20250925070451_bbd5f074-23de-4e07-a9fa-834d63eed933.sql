-- Create table to track monthly achievements and milestones
CREATE TABLE public.monthly_achievements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  month_year TEXT NOT NULL, -- Format: 'YYYY-MM'
  total_points_earned INTEGER NOT NULL DEFAULT 0,
  milestone_10k_achieved BOOLEAN NOT NULL DEFAULT FALSE,
  milestone_15k_achieved BOOLEAN NOT NULL DEFAULT FALSE,  
  milestone_20k_achieved BOOLEAN NOT NULL DEFAULT FALSE,
  milestone_10k_bonus_awarded BOOLEAN NOT NULL DEFAULT FALSE,
  milestone_15k_bonus_awarded BOOLEAN NOT NULL DEFAULT FALSE,
  milestone_20k_bonus_awarded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, month_year)
);

-- Enable Row Level Security
ALTER TABLE public.monthly_achievements ENABLE ROW LEVEL SECURITY;

-- Create policies for monthly achievements
CREATE POLICY "Users can view their own achievements" 
ON public.monthly_achievements 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own achievements" 
ON public.monthly_achievements 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own achievements" 
ON public.monthly_achievements 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all achievements" 
ON public.monthly_achievements 
FOR SELECT 
USING (is_admin(auth.uid()));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_monthly_achievements_updated_at
BEFORE UPDATE ON public.monthly_achievements
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to check and award monthly milestones
CREATE OR REPLACE FUNCTION public.check_and_award_monthly_milestones()
RETURNS TRIGGER AS $$
DECLARE
  current_month TEXT;
  monthly_earned INTEGER;
  achievement_record RECORD;
  bonus_amount INTEGER := 0;
  bonus_description TEXT := '';
BEGIN
  -- Only process credit transactions (points earned)
  IF NEW.transaction_type != 'credit' THEN
    RETURN NEW;
  END IF;
  
  -- Get current month in YYYY-MM format
  current_month := to_char(NEW.created_at, 'YYYY-MM');
  
  -- Calculate total points earned this month
  SELECT COALESCE(SUM(amount), 0) INTO monthly_earned
  FROM public.wallet_transactions
  WHERE user_id = NEW.user_id 
    AND transaction_type = 'credit'
    AND to_char(created_at, 'YYYY-MM') = current_month;
  
  -- Get or create monthly achievement record
  INSERT INTO public.monthly_achievements (user_id, month_year, total_points_earned)
  VALUES (NEW.user_id, current_month, monthly_earned)
  ON CONFLICT (user_id, month_year) 
  DO UPDATE SET 
    total_points_earned = monthly_earned,
    updated_at = now()
  RETURNING * INTO achievement_record;
  
  -- Check for milestone achievements and award bonuses
  -- 20k milestone (highest first)
  IF monthly_earned >= 20000 AND NOT achievement_record.milestone_20k_achieved THEN
    UPDATE public.monthly_achievements 
    SET milestone_20k_achieved = TRUE,
        milestone_15k_achieved = TRUE,
        milestone_10k_achieved = TRUE
    WHERE user_id = NEW.user_id AND month_year = current_month;
    
    -- Award all bonuses if not already awarded
    bonus_amount := 0;
    bonus_description := 'Monthly milestone bonuses (10k+15k+20k): ';
    
    IF NOT achievement_record.milestone_10k_bonus_awarded THEN
      bonus_amount := bonus_amount + 1000;
      bonus_description := bonus_description || '1000';
    END IF;
    
    IF NOT achievement_record.milestone_15k_bonus_awarded THEN
      bonus_amount := bonus_amount + 1500;
      bonus_description := bonus_description || '+1500';
    END IF;
    
    IF NOT achievement_record.milestone_20k_bonus_awarded THEN
      bonus_amount := bonus_amount + 2000;
      bonus_description := bonus_description || '+2000';
    END IF;
    
    bonus_description := bonus_description || ' points';
    
  -- 15k milestone
  ELSIF monthly_earned >= 15000 AND NOT achievement_record.milestone_15k_achieved THEN
    UPDATE public.monthly_achievements 
    SET milestone_15k_achieved = TRUE,
        milestone_10k_achieved = TRUE
    WHERE user_id = NEW.user_id AND month_year = current_month;
    
    bonus_amount := 0;
    bonus_description := 'Monthly milestone bonuses (10k+15k): ';
    
    IF NOT achievement_record.milestone_10k_bonus_awarded THEN
      bonus_amount := bonus_amount + 1000;
      bonus_description := bonus_description || '1000';
    END IF;
    
    IF NOT achievement_record.milestone_15k_bonus_awarded THEN
      bonus_amount := bonus_amount + 1500;
      bonus_description := bonus_description || '+1500';
    END IF;
    
    bonus_description := bonus_description || ' points';
    
  -- 10k milestone
  ELSIF monthly_earned >= 10000 AND NOT achievement_record.milestone_10k_achieved THEN
    UPDATE public.monthly_achievements 
    SET milestone_10k_achieved = TRUE
    WHERE user_id = NEW.user_id AND month_year = current_month;
    
    IF NOT achievement_record.milestone_10k_bonus_awarded THEN
      bonus_amount := 1000;
      bonus_description := 'Monthly milestone bonus (10k): 1000 points';
    END IF;
  END IF;
  
  -- Award bonus points if any milestone was reached
  IF bonus_amount > 0 THEN
    -- Update wallet balance and total_earned
    UPDATE public.wallet 
    SET balance = balance + bonus_amount,
        total_earned = total_earned + bonus_amount
    WHERE user_id = NEW.user_id;
    
    -- Record bonus transaction
    INSERT INTO public.wallet_transactions (user_id, amount, transaction_type, description)
    VALUES (NEW.user_id, bonus_amount, 'credit', bonus_description);
    
    -- Mark bonuses as awarded
    UPDATE public.monthly_achievements 
    SET milestone_10k_bonus_awarded = CASE WHEN monthly_earned >= 10000 THEN TRUE ELSE milestone_10k_bonus_awarded END,
        milestone_15k_bonus_awarded = CASE WHEN monthly_earned >= 15000 THEN TRUE ELSE milestone_15k_bonus_awarded END,
        milestone_20k_bonus_awarded = CASE WHEN monthly_earned >= 20000 THEN TRUE ELSE milestone_20k_bonus_awarded END
    WHERE user_id = NEW.user_id AND month_year = current_month;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger to check milestones after each transaction
CREATE TRIGGER check_monthly_milestones_trigger
AFTER INSERT ON public.wallet_transactions
FOR EACH ROW
EXECUTE FUNCTION public.check_and_award_monthly_milestones();