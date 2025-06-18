import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useTimezone } from '@/hooks/useTimezone';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, MapPin, Utensils, CheckCircle2 } from 'lucide-react';

interface AutomaticDietProgressProps {
  dietaAsignadaId: number;
  dietaNombre: string;
}

interface MealSchedule {
  desayuno: number;
  almuerzo: number;
  merienda: number;
  cena: number;
}

export function AutomaticDietProgress({ dietaAsignadaId, dietaNombre }: AutomaticDietProgressProps) {
  const { timezoneData } = useTimezone();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  // Fetch automatic progress data
  const { data: progressData, isLoading } = useQuery({
    queryKey: ['/api/dietas', dietaAsignadaId, 'progreso-automatico'],
    queryFn: async () => {
      const response = await fetch(`/api/dietas/${dietaAsignadaId}/progreso-automatico`);
      if (!response.ok) throw new Error('Failed to fetch progress');
      return response.json();
    },
    refetchInterval: 300000, // Refresh every 5 minutes
    enabled: !!dietaAsignadaId
  });

  const getMealSchedule = (): MealSchedule => {
    return {
      desayuno: 8,   // 8:00 AM
      almuerzo: 14,  // 2:00 PM
      merienda: 17,  // 5:00 PM
      cena: 20       // 8:00 PM
    };
  };

  const getCurrentMealStatus = () => {
    const schedule = getMealSchedule();
    const currentHour = currentTime.getHours();
    const currentMinutes = currentTime.getMinutes();
    const currentTimeInMinutes = currentHour * 60 + currentMinutes;

    const meals = [
      { name: 'desayuno', displayName: 'Desayuno', hour: schedule.desayuno, icon: '🌅' },
      { name: 'almuerzo', displayName: 'Almuerzo', hour: schedule.almuerzo, icon: '☀️' },
      { name: 'merienda', displayName: 'Merienda', hour: schedule.merienda, icon: '🌆' },
      { name: 'cena', displayName: 'Cena', hour: schedule.cena, icon: '🌙' }
    ];

    let currentMeal = null;
    let nextMeal = null;
    let completedMeals = 0;
    let expectedCompletedMeals = 0;

    for (let i = 0; i < meals.length; i++) {
      const meal = meals[i];
      const mealTimeInMinutes = meal.hour * 60;

      if (currentTimeInMinutes >= mealTimeInMinutes) {
        expectedCompletedMeals++;
        if (currentTimeInMinutes < mealTimeInMinutes + 120) { // Within 2 hours of meal time
          currentMeal = meal;
        }
      } else if (!nextMeal) {
        nextMeal = meal;
      }
    }

    return {
      currentMeal,
      nextMeal,
      expectedCompletedMeals,
      totalMeals: meals.length,
      meals
    };
  };

  const formatTimeUntilMeal = (mealHour: number) => {
    const now = new Date();
    const mealTime = new Date();
    mealTime.setHours(mealHour, 0, 0, 0);
    
    if (mealTime < now) {
      mealTime.setDate(mealTime.getDate() + 1); // Next day
    }
    
    const diff = mealTime.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `en ${hours}h ${minutes}m`;
    } else {
      return `en ${minutes}m`;
    }
  };

  const mealStatus = getCurrentMealStatus();
  const progress = progressData?.progress || 0;

  if (isLoading) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-8 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Utensils className="h-5 w-5 text-green-600" />
          Progreso Automático de Dieta
        </CardTitle>
        <div className="flex items-center gap-4 text-sm text-gray-600">
          {timezoneData && (
            <>
              <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {timezoneData.country}
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {currentTime.toLocaleTimeString('es-ES', { 
                  hour: '2-digit', 
                  minute: '2-digit',
                  timeZone: timezoneData.timezone 
                })}
              </div>
            </>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Progreso del Día</span>
            <span className="text-sm text-gray-600">{progress}%</span>
          </div>
          <Progress value={progress} className="h-3" />
          <p className="text-xs text-gray-500">
            {mealStatus.expectedCompletedMeals} de {mealStatus.totalMeals} comidas esperadas completadas
          </p>
        </div>

        {/* Current Meal Status */}
        {mealStatus.currentMeal && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <span className="text-lg">{mealStatus.currentMeal.icon}</span>
              <div>
                <p className="font-medium text-green-800">
                  Hora de {mealStatus.currentMeal.displayName}
                </p>
                <p className="text-sm text-green-600">
                  Programado para las {mealStatus.currentMeal.hour}:00
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Next Meal */}
        {mealStatus.nextMeal && !mealStatus.currentMeal && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <span className="text-lg">{mealStatus.nextMeal.icon}</span>
              <div>
                <p className="font-medium text-blue-800">
                  Próxima comida: {mealStatus.nextMeal.displayName}
                </p>
                <p className="text-sm text-blue-600">
                  {formatTimeUntilMeal(mealStatus.nextMeal.hour)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Meal Schedule */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">Horario de Comidas</h4>
          <div className="grid grid-cols-2 gap-2">
            {mealStatus.meals.map((meal) => {
              const isPast = currentTime.getHours() >= meal.hour + 1;
              const isCurrent = currentTime.getHours() >= meal.hour && currentTime.getHours() < meal.hour + 2;
              
              return (
                <div 
                  key={meal.name}
                  className={`flex items-center gap-2 p-2 rounded-lg text-sm ${
                    isCurrent 
                      ? 'bg-green-100 border border-green-300' 
                      : isPast 
                        ? 'bg-gray-100 text-gray-600'
                        : 'bg-gray-50'
                  }`}
                >
                  <span>{meal.icon}</span>
                  <div className="flex-1">
                    <p className="font-medium">{meal.displayName}</p>
                    <p className="text-xs">{meal.hour}:00</p>
                  </div>
                  {isPast && (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Diet Info */}
        <div className="pt-2 border-t">
          <Badge variant="outline" className="text-xs">
            Plan: {dietaNombre}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}