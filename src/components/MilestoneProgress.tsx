import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Trophy, Target, Star, Zap } from 'lucide-react';

interface MonthlyAchievement {
  id: string;
  month_year: string;
  total_points_earned: number;
  milestone_10k_achieved: boolean;
  milestone_15k_achieved: boolean;
  milestone_20k_achieved: boolean;
}

interface MilestoneProgressProps {
  compact?: boolean;
  showTitle?: boolean;
}

export default function MilestoneProgress({ compact = false, showTitle = true }: MilestoneProgressProps) {
  const { user } = useAuth();
  const [currentMonthAchievement, setCurrentMonthAchievement] = useState<MonthlyAchievement | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchCurrentMonthAchievement();
    }
  }, [user]);

  const fetchCurrentMonthAchievement = async () => {
    if (!user) return;

    try {
      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format

      const { data, error } = await supabase
        .from('monthly_achievements')
        .select('*')
        .eq('user_id', user.id)
        .eq('month_year', currentMonth)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 means no rows found
        throw error;
      }

      setCurrentMonthAchievement(data);
    } catch (error) {
      console.error('Error fetching monthly achievements:', error);
    } finally {
      setLoading(false);
    }
  };

  const milestones = [
    { 
      target: 10000, 
      bonus: 1000, 
      achieved: currentMonthAchievement?.milestone_10k_achieved || false,
      icon: Target,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    { 
      target: 15000, 
      bonus: 1500, 
      achieved: currentMonthAchievement?.milestone_15k_achieved || false,
      icon: Star,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    },
    { 
      target: 20000, 
      bonus: 2000, 
      achieved: currentMonthAchievement?.milestone_20k_achieved || false,
      icon: Trophy,
      color: 'text-amber-600',
      bgColor: 'bg-amber-100'
    }
  ];

  const currentPoints = currentMonthAchievement?.total_points_earned || 0;
  const nextMilestone = milestones.find(m => !m.achieved);
  const progressPercentage = nextMilestone 
    ? Math.min((currentPoints / nextMilestone.target) * 100, 100)
    : 100;

  if (loading) {
    return (
      <Card className={compact ? "p-4" : ""}>
        <CardContent className={compact ? "p-0" : ""}>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-muted rounded w-3/4"></div>
            <div className="h-2 bg-muted rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return (
      <Card className="bg-gradient-to-r from-primary/5 to-secondary/5 border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <Zap className="w-6 h-6 text-primary mr-2" />
              <div>
                <h3 className="font-semibold">Monthly Progress</h3>
                <p className="text-sm text-muted-foreground">
                  {currentPoints.toLocaleString()} points this month
                </p>
              </div>
            </div>
            <div className="flex space-x-1">
              {milestones.map((milestone, index) => {
                const Icon = milestone.icon;
                return (
                  <div
                    key={index}
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      milestone.achieved 
                        ? `${milestone.bgColor} ${milestone.color}` 
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                );
              })}
            </div>
          </div>
          
          {nextMilestone && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Next: {nextMilestone.target.toLocaleString()} pts</span>
                <span>+{nextMilestone.bonus} bonus</span>
              </div>
              <Progress value={progressPercentage} className="h-2" />
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      {showTitle && (
        <CardHeader>
          <CardTitle className="flex items-center">
            <Trophy className="w-5 h-5 mr-2 text-amber-600" />
            Monthly Milestones
          </CardTitle>
          <CardDescription>
            Earn bonus points by reaching monthly targets
          </CardDescription>
        </CardHeader>
      )}
      <CardContent>
        <div className="space-y-6">
          {/* Current Progress */}
          <div className="text-center">
            <div className="text-3xl font-bold text-primary mb-2">
              {currentPoints.toLocaleString()}
            </div>
            <p className="text-muted-foreground">Points earned this month</p>
          </div>

          {/* Progress to Next Milestone */}
          {nextMilestone && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">
                  Progress to {nextMilestone.target.toLocaleString()} points
                </span>
                <Badge variant="secondary">
                  +{nextMilestone.bonus} bonus
                </Badge>
              </div>
              <Progress value={progressPercentage} className="h-3" />
              <p className="text-xs text-muted-foreground text-center">
                {(nextMilestone.target - currentPoints).toLocaleString()} points to go
              </p>
            </div>
          )}

          {/* Milestone Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {milestones.map((milestone, index) => {
              const Icon = milestone.icon;
              return (
                <div
                  key={index}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    milestone.achieved
                      ? `${milestone.bgColor} border-current ${milestone.color}`
                      : 'border-dashed border-muted-foreground/20 bg-muted/30'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Icon className={`w-6 h-6 ${milestone.achieved ? milestone.color : 'text-muted-foreground'}`} />
                    {milestone.achieved && (
                      <Badge className={`${milestone.bgColor} ${milestone.color} border-0`}>
                        Achieved!
                      </Badge>
                    )}
                  </div>
                  <div className="text-lg font-semibold mb-1">
                    {milestone.target.toLocaleString()} pts
                  </div>
                  <div className="text-sm text-muted-foreground">
                    +{milestone.bonus} bonus points
                  </div>
                </div>
              );
            })}
          </div>

          {/* All Milestones Achieved */}
          {milestones.every(m => m.achieved) && (
            <div className="text-center p-6 bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg border border-amber-200">
              <Trophy className="w-12 h-12 text-amber-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-amber-800 mb-2">
                🎉 All Milestones Complete!
              </h3>
              <p className="text-amber-700">
                Amazing! You've achieved all monthly milestones. Keep up the great work!
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}