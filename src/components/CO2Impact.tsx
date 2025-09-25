import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Leaf, TreePine, Globe, Award } from 'lucide-react';

interface CO2ImpactProps {
  compact?: boolean;
  showTitle?: boolean;
}

interface Profile {
  total_co2_saved_kg: number;
}

export default function CO2Impact({ compact = false, showTitle = true }: CO2ImpactProps) {
  const { user } = useAuth();
  const [co2Saved, setCo2Saved] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchCO2Data();
    }
  }, [user]);

  const fetchCO2Data = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('total_co2_saved_kg')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      setCo2Saved(data.total_co2_saved_kg || 0);
    } catch (error) {
      console.error('Error fetching CO2 data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate environmental equivalents
  const treesEquivalent = Math.floor(co2Saved / 22); // 1 tree absorbs ~22kg CO2/year
  const carKmEquivalent = Math.floor(co2Saved / 0.12); // ~120g CO2 per km

  const getImpactLevel = (kg: number) => {
    if (kg >= 100) return { level: 'Expert', color: 'text-green-800', bgColor: 'bg-green-100', icon: Award };
    if (kg >= 50) return { level: 'Advanced', color: 'text-blue-800', bgColor: 'bg-blue-100', icon: TreePine };
    if (kg >= 20) return { level: 'Intermediate', color: 'text-purple-800', bgColor: 'bg-purple-100', icon: Globe };
    return { level: 'Beginner', color: 'text-orange-800', bgColor: 'bg-orange-100', icon: Leaf };
  };

  const impactLevel = getImpactLevel(co2Saved);
  const ImpactIcon = impactLevel.icon;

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
      <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Leaf className="w-6 h-6 text-green-600 mr-3" />
              <div>
                <h3 className="font-semibold text-green-800">CO₂ Impact</h3>
                <p className="text-sm text-green-700">
                  {co2Saved.toFixed(1)}kg saved
                </p>
              </div>
            </div>
            <Badge className={`${impactLevel.bgColor} ${impactLevel.color} border-0`}>
              <ImpactIcon className="w-3 h-3 mr-1" />
              {impactLevel.level}
            </Badge>
          </div>
          
          {co2Saved > 0 && (
            <div className="mt-4 text-sm text-green-700">
              ≈ {treesEquivalent} trees saved for a year
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
      {showTitle && (
        <CardHeader>
          <CardTitle className="flex items-center text-green-800">
            <Leaf className="w-5 h-5 mr-2" />
            Environmental Impact
          </CardTitle>
          <CardDescription className="text-green-700">
            Your positive contribution to the environment through carpooling
          </CardDescription>
        </CardHeader>
      )}
      <CardContent>
        <div className="space-y-6">
          {/* Total CO2 Saved */}
          <div className="text-center">
            <div className="text-4xl font-bold text-green-700 mb-2">
              {co2Saved.toFixed(1)}kg
            </div>
            <p className="text-green-600">CO₂ emissions saved</p>
            <Badge className={`mt-2 ${impactLevel.bgColor} ${impactLevel.color} border-0`}>
              <ImpactIcon className="w-3 h-3 mr-1" />
              {impactLevel.level} Eco-Warrior
            </Badge>
          </div>

          {/* Environmental Equivalents */}
          {co2Saved > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/60 rounded-lg p-4 text-center">
                <TreePine className="w-8 h-8 text-green-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-green-800">{treesEquivalent}</div>
                <div className="text-sm text-green-600">
                  Trees saved for a year
                </div>
              </div>
              
              <div className="bg-white/60 rounded-lg p-4 text-center">
                <Globe className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-blue-800">{carKmEquivalent}km</div>
                <div className="text-sm text-blue-600">
                  Car emissions avoided
                </div>
              </div>
            </div>
          )}

          {/* Impact Explanation */}
          <div className="bg-white/60 rounded-lg p-4">
            <h4 className="font-semibold text-green-800 mb-2">How We Calculate Impact</h4>
            <div className="text-sm text-green-700 space-y-1">
              <p>• Each carpooled ride saves ~50% of CO₂ emissions</p>
              <p>• Average car emits 120g CO₂ per kilometer</p>
              <p>• Your choices make a real difference to our planet! 🌱</p>
            </div>
          </div>

          {/* Achievement Milestones */}
          {co2Saved > 0 && (
            <div className="space-y-2">
              <h4 className="font-semibold text-green-800">Impact Milestones</h4>
              <div className="space-y-2">
                {[
                  { threshold: 20, label: 'Eco Conscious', achieved: co2Saved >= 20 },
                  { threshold: 50, label: 'Green Champion', achieved: co2Saved >= 50 },
                  { threshold: 100, label: 'Climate Hero', achieved: co2Saved >= 100 },
                  { threshold: 200, label: 'Planet Protector', achieved: co2Saved >= 200 }
                ].map((milestone, index) => (
                  <div key={index} className="flex items-center justify-between text-sm">
                    <span className={milestone.achieved ? 'text-green-700 font-medium' : 'text-green-500'}>
                      {milestone.label} ({milestone.threshold}kg)
                    </span>
                    {milestone.achieved ? (
                      <Badge className="bg-green-200 text-green-800 border-0">✓</Badge>
                    ) : (
                      <span className="text-green-500">{(milestone.threshold - co2Saved).toFixed(1)}kg to go</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}