import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Apple, 
  Dumbbell, 
  Clock, 
  Play, 
  Pause, 
  RotateCcw, 
  Utensils, 
  ChefHat,
  Timer,
  Target,
  Calendar,
  TrendingUp,
  CheckCircle2,
  Circle,
  Star
} from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useState, useEffect } from "react";

interface DayDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDay: any;
}

export function DayDetailModal({ 
  open, 
  onOpenChange, 
  selectedDay 
}: DayDetailModalProps) {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const getDayOfWeek = (date: Date) => {
    const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    return days[date.getDay()];
  };

  const getMealTimeMessage = () => {
    const hour = currentTime.getHours();
    
    if (hour >= 6 && hour < 10) {
      return {
        message: "Es hora del desayuno",
        emoji: "🌅",
        color: "from-orange-500 to-yellow-500",
        bgColor: "bg-orange-100",
        textColor: "text-orange-800"
      };
    } else if (hour >= 12 && hour < 15) {
      return {
        message: "Es hora del almuerzo", 
        emoji: "☀️",
        color: "from-emerald-500 to-teal-500",
        bgColor: "bg-emerald-100",
        textColor: "text-emerald-800"
      };
    } else if (hour >= 15 && hour < 18) {
      return {
        message: "Es hora de la merienda",
        emoji: "🍎",
        color: "from-blue-500 to-indigo-500", 
        bgColor: "bg-blue-100",
        textColor: "text-blue-800"
      };
    } else if (hour >= 18 && hour < 22) {
      return {
        message: "Es hora de la cena",
        emoji: "🌙",
        color: "from-purple-500 to-pink-500",
        bgColor: "bg-purple-100", 
        textColor: "text-purple-800"
      };
    } else {
      return {
        message: "Hora de descanso",
        emoji: "😴",
        color: "from-slate-500 to-gray-500",
        bgColor: "bg-slate-100",
        textColor: "text-slate-800"
      };
    }
  };

  const getMealTimingBadge = (mealType: string) => {
    const hour = currentTime.getHours();
    
    const timeRanges = {
      desayuno: { start: 6, end: 10, optimal: [7, 9] },
      almuerzo: { start: 12, end: 15, optimal: [12, 14] },
      merienda: { start: 15, end: 18, optimal: [16, 17] },
      cena: { start: 18, end: 22, optimal: [19, 21] }
    };

    const range = timeRanges[mealType as keyof typeof timeRanges];
    if (!range) return null;

    if (hour >= range.optimal[0] && hour <= range.optimal[1]) {
      return { text: "Momento ideal", color: "bg-emerald-500 text-white", icon: "⭐" };
    } else if (hour >= range.start && hour <= range.end) {
      return { text: "En curso", color: "bg-blue-500 text-white", icon: "🕐" };
    } else if (hour === range.start - 1) {
      return { text: "Próxima comida", color: "bg-yellow-500 text-white", icon: "⏰" };
    } else if (hour === range.end + 1) {
      return { text: "Última oportunidad", color: "bg-orange-500 text-white", icon: "⚡" };
    } else if (hour > range.end) {
      return { text: "Fuera de tiempo", color: "bg-red-500 text-white", icon: "❌" };
    } else {
      return { text: "Muy temprano", color: "bg-gray-500 text-white", icon: "⏳" };
    }
  };

  const getMealIcon = (mealType: string) => {
    const icons = {
      desayuno: "🥞",
      almuerzo: "🍽️", 
      merienda: "🍎",
      cena: "🍲"
    };
    return icons[mealType as keyof typeof icons] || "🍽️";
  };

  const getMealName = (meal: any, index: number) => {
    const types = ['desayuno', 'almuerzo', 'merienda', 'cena'];
    
    if (meal.tipo && types.includes(meal.tipo.toLowerCase())) {
      return meal.tipo.charAt(0).toUpperCase() + meal.tipo.slice(1);
    }
    
    if (meal.nombre) {
      const nombre = meal.nombre.toLowerCase();
      if (nombre.includes('desayuno') || nombre.includes('breakfast')) return 'Desayuno';
      if (nombre.includes('almuerzo') || nombre.includes('lunch')) return 'Almuerzo';
      if (nombre.includes('merienda') || nombre.includes('snack')) return 'Merienda';
      if (nombre.includes('cena') || nombre.includes('dinner')) return 'Cena';
    }
    
    return types[index] ? types[index].charAt(0).toUpperCase() + types[index].slice(1) : 'Comida';
  };

  if (!selectedDay) return null;

  // Mock data for meals (ordenado según requerimiento: Desayuno, Almuerzo, Merienda, Cena)
  const mealsForDay = selectedDay.hasDiet ? [
    {
      id: 1,
      nombre: "Avena con Frutas",
      tipo: "desayuno",
      calorias: 320,
      proteinas: 12,
      carbohidratos: 58,
      grasas: 6,
      ingredientes: ["avena orgánica", "plátano maduro", "arándanos frescos", "miel de abeja", "almendras fileteadas", "leche de almendras"],
      instrucciones: "Cocinar la avena en leche de almendras a fuego medio. Agregar frutas y miel al final.",
      completada: false
    },
    {
      id: 2,
      nombre: "Ensalada de Pollo",
      tipo: "almuerzo", 
      calorias: 450,
      proteinas: 35,
      carbohidratos: 25,
      grasas: 22,
      ingredientes: ["pechuga de pollo", "lechuga romana", "tomate cherry", "aguacate", "aceite de oliva", "vinagre balsámico"],
      instrucciones: "Asar el pollo y cortarlo en tiras. Mezclar con vegetales frescos y aliñar.",
      completada: true
    },
    {
      id: 3,
      nombre: "Smoothie Verde",
      tipo: "merienda",
      calorias: 180,
      proteinas: 8,
      carbohidratos: 28,
      grasas: 4,
      ingredientes: ["espinacas frescas", "manzana verde", "apio", "jengibre", "agua de coco", "proteína en polvo"],
      instrucciones: "Licuar todos los ingredientes hasta obtener consistencia cremosa.",
      completada: false
    },
    {
      id: 4,
      nombre: "Salmón con Verduras",
      tipo: "cena",
      calorias: 520,
      proteinas: 42,
      carbohidratos: 15,
      grasas: 32,
      ingredientes: ["filete de salmón", "brócoli", "calabacín", "zanahoria", "aceite de oliva", "limón"],
      instrucciones: "Hornear el salmón con las verduras sazonadas con aceite de oliva y limón.",
      completada: false
    }
  ] : [];

  // Mock data for exercises
  const exercisesForDay = selectedDay.hasRoutine ? [
    {
      id: 1,
      nombre: "Press de Banca",
      categoria: "pecho",
      series: 4,
      repeticiones: "8-10",
      peso: "70kg",
      descanso: "90s",
      videoUrl: "/uploads/exercises/video1.mp4",
      imagenUrl: "/uploads/exercises/image1.jpg",
      instrucciones: "Acostarse en el banco, agarrar la barra con las manos separadas al ancho de los hombros.",
      completado: false
    },
    {
      id: 2,
      nombre: "Sentadillas",
      categoria: "piernas",
      series: 3,
      repeticiones: "12-15",
      peso: "50kg",
      descanso: "60s",
      videoUrl: "/uploads/exercises/video2.mp4",
      imagenUrl: "/uploads/exercises/image2.jpg",
      instrucciones: "Mantener la espalda recta, bajar hasta que los muslos estén paralelos al suelo.",
      completado: true
    },
    {
      id: 3,
      nombre: "Remo con Barra",
      categoria: "espalda",
      series: 4,
      repeticiones: "10-12",
      peso: "60kg",
      descanso: "75s",
      videoUrl: "/uploads/exercises/video3.mp4",
      imagenUrl: "/uploads/exercises/image3.jpg",
      instrucciones: "Inclinar el torso hacia adelante, tirar de la barra hacia el abdomen.",
      completado: false
    }
  ] : [];

  const totalCalories = mealsForDay.reduce((sum, meal) => sum + meal.calorias, 0);
  const targetCalories = 1900;
  const calorieProgress = Math.round((totalCalories / targetCalories) * 100);

  const renderNutritionTab = () => (
    <div className="space-y-0 p-0">
      {selectedDay.hasDiet && mealsForDay.length > 0 ? (
        <div className="space-y-0">
          {/* Professional Real-Time Clock Header with Meal Context */}
          {(() => {
            const mealTime = getMealTimeMessage();
            return (
              <div className={`relative overflow-hidden bg-gradient-to-r ${mealTime.color} px-6 py-4 text-white`}>
                <div className="absolute inset-0 bg-black/10"></div>
                
                {/* Animated Background Elements */}
                <div className="absolute top-2 left-4 w-1 h-1 bg-white/30 rounded-full animate-pulse"></div>
                <div className="absolute bottom-3 right-6 w-2 h-2 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-4 right-12 w-1 h-1 bg-white/40 rounded-full animate-ping"></div>
                
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center transform transition-transform duration-300 hover:scale-110">
                        <Clock className="w-6 h-6 text-white animate-pulse" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-white/30 rounded-full flex items-center justify-center">
                        <span className="text-xs animate-bounce">{mealTime.emoji}</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-col">
                      <div className="text-lg font-bold text-white mb-1 tracking-wide">
                        {currentTime.toLocaleTimeString('es-MX', { 
                          hour: '2-digit', 
                          minute: '2-digit',
                          hour12: true 
                        })}
                      </div>
                      <div className="text-sm text-white/90 font-medium">
                        {mealTime.message}
                      </div>
                    </div>
                  </div>
                  
                  <div className={`${mealTime.bgColor} rounded-full px-3 py-1 transform transition-all duration-300 hover:scale-105`}>
                    <span className={`text-xs font-semibold ${mealTime.textColor}`}>
                      AHORA
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Enhanced Nutrition Summary */}
          <div className="bg-gradient-to-br from-purple-50 to-teal-50 px-6 py-8">
            <div className="text-center mb-6">
              <div className="relative inline-block">
                <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg transform transition-transform duration-300 hover:scale-110">
                  <Apple className="w-10 h-10 text-white" />
                  <div className="absolute -top-1 -right-1 w-6 h-6 bg-orange-600 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-white">{calorieProgress}%</span>
                  </div>
                </div>
              </div>
              
              <h3 className="text-xl font-bold text-gray-900 mb-2">Plan Nutricional</h3>
              <div className="flex items-center justify-center gap-2 mb-4">
                <span className="text-2xl font-bold text-purple-600">{totalCalories}/{targetCalories}</span>
                <span className="text-sm text-gray-600">calorías</span>
              </div>
              
              {/* Progress Bar */}
              <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                <div 
                  className="bg-gradient-to-r from-purple-500 to-teal-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(calorieProgress, 100)}%` }}
                ></div>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <div className="text-center">
                  <div className="text-2xl font-bold text-emerald-600">
                    {mealsForDay.reduce((sum, meal) => sum + meal.proteinas, 0)}g
                  </div>
                  <div className="text-sm text-gray-600">Proteínas</div>
                </div>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {mealsForDay.filter(meal => meal.completada).length}/{mealsForDay.length}
                  </div>
                  <div className="text-sm text-gray-600">Completadas</div>
                </div>
              </div>
            </div>
          </div>

          {/* Meals Section */}
          <div className="bg-gray-50 px-4 py-6 space-y-4">
            {mealsForDay.map((meal, index) => {
              const mealName = getMealName(meal, index);
              const timingBadge = getMealTimingBadge(meal.tipo);
              
              return (
                <div key={meal.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="text-2xl">{getMealIcon(meal.tipo)}</div>
                      <div>
                        <h4 className="font-bold text-gray-900 text-lg">{meal.nombre}</h4>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-purple-600">{mealName}</span>
                          {timingBadge && (
                            <span className={`text-xs px-2 py-1 rounded-full ${timingBadge.color}`}>
                              {timingBadge.icon} {timingBadge.text}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {meal.completada ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                      ) : (
                        <Circle className="w-6 h-6 text-gray-300" />
                      )}
                    </div>
                  </div>

                  {/* Macronutrients */}
                  <div className="grid grid-cols-4 gap-4 mb-4">
                    <div className="text-center">
                      <div className="text-lg font-bold text-orange-600">{meal.calorias}</div>
                      <div className="text-xs text-gray-600">Calorías</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-emerald-600">{meal.proteinas}g</div>
                      <div className="text-xs text-gray-600">Proteínas</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-blue-600">{meal.carbohidratos}g</div>
                      <div className="text-xs text-gray-600">Carbohidratos</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-purple-600">{meal.grasas}g</div>
                      <div className="text-xs text-gray-600">Grasas</div>
                    </div>
                  </div>

                  {/* Ingredients Section */}
                  {meal.ingredientes && meal.ingredientes.length > 0 && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Utensils className="w-4 h-4 text-emerald-600" />
                        <span className="text-sm font-medium text-emerald-600">Ingredientes</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {Array.isArray(meal.ingredientes) ? (
                          meal.ingredientes.map((ingredient, idx) => (
                            <span 
                              key={idx}
                              className="inline-block bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-sm border border-emerald-200"
                            >
                              {ingredient}
                            </span>
                          ))
                        ) : (
                          <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-lg border border-emerald-200">
                            {meal.ingredientes}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Instructions Section */}
                  {meal.instrucciones && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-3">
                        <ChefHat className="w-4 h-4 text-purple-600" />
                        <span className="text-sm font-medium text-purple-600">Preparación</span>
                      </div>
                      <p className="text-sm text-purple-700 bg-purple-50 p-3 rounded-lg border border-purple-200">
                        {meal.instrucciones}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-0">
          {/* Professional Real-Time Clock Header with Meal Context */}
          {(() => {
            const mealTime = getMealTimeMessage();
            return (
              <div className={`relative overflow-hidden bg-gradient-to-r ${mealTime.color} px-6 py-4 text-white`}>
                <div className="absolute inset-0 bg-black/10"></div>
                
                {/* Animated Background Elements */}
                <div className="absolute top-2 left-4 w-1 h-1 bg-white/30 rounded-full animate-pulse"></div>
                <div className="absolute bottom-3 right-6 w-2 h-2 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-4 right-12 w-1 h-1 bg-white/40 rounded-full animate-ping"></div>
                
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center transform transition-transform duration-300 hover:scale-110">
                        <Clock className="w-6 h-6 text-white animate-pulse" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-white/30 rounded-full flex items-center justify-center">
                        <span className="text-xs animate-bounce">{mealTime.emoji}</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-col">
                      <div className="text-lg font-bold text-white mb-1 tracking-wide">
                        {currentTime.toLocaleTimeString('es-MX', { 
                          hour: '2-digit', 
                          minute: '2-digit',
                          hour12: true 
                        })}
                      </div>
                      <div className="text-sm text-white/90 font-medium">
                        {mealTime.message}
                      </div>
                    </div>
                  </div>
                  
                  <div className={`${mealTime.bgColor} rounded-full px-3 py-1 transform transition-all duration-300 hover:scale-105`}>
                    <span className={`text-xs font-semibold ${mealTime.textColor}`}>
                      AHORA
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Enhanced No Diet Message */}
          <div className="bg-gray-50 px-4 py-8">
            <div className="bg-white rounded-3xl p-8 shadow-lg border border-gray-100 text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                <Apple className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Sin plan nutricional</h3>
              <p className="text-gray-600 text-base mb-6 leading-relaxed">
                No tienes un plan nutricional asignado para este día
              </p>
              <div className="bg-gray-50 rounded-2xl p-4">
                <p className="text-sm text-gray-600">
                  Contacta con tu entrenador para obtener tu plan personalizado
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderRoutineTab = () => (
    <div className="space-y-0 p-0">
      {selectedDay.hasRoutine && exercisesForDay.length > 0 ? (
        <div className="space-y-0">
          {/* Professional Dark Header */}
          <div className="relative overflow-hidden bg-slate-800 px-6 py-6 text-white">
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-2 text-white">
                {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
              </h2>
              
              {/* Status Cards */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-emerald-500 bg-opacity-20 border border-emerald-500 border-opacity-30 rounded-2xl p-3">
                  <div className="flex items-center justify-center gap-2">
                    <Dumbbell className="w-4 h-4 text-emerald-300" />
                    <span className="text-sm font-medium text-emerald-300">Con Rutina</span>
                  </div>
                </div>
                <div className="bg-blue-500 bg-opacity-20 border border-blue-500 border-opacity-30 rounded-2xl p-3">
                  <div className="flex items-center justify-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-300" />
                    <span className="text-sm font-medium text-blue-300">{getDayOfWeek(selectedDay.date)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Summary Statistics */}
          <div className="bg-gradient-to-br from-purple-50 to-emerald-50 px-6 py-8">
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Dumbbell className="w-6 h-6 text-white" />
                </div>
                <div className="text-2xl font-bold text-purple-600">{exercisesForDay.length}</div>
                <div className="text-xs text-gray-600">Ejercicios</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Target className="w-6 h-6 text-white" />
                </div>
                <div className="text-2xl font-bold text-emerald-600">
                  {exercisesForDay.reduce((sum, ex) => sum + ex.series, 0)}
                </div>
                <div className="text-xs text-gray-600">Series</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-2">
                  <RotateCcw className="w-6 h-6 text-white" />
                </div>
                <div className="text-2xl font-bold text-blue-600">
                  {exercisesForDay.reduce((sum, ex) => sum + parseInt(ex.repeticiones.split('-')[1] || ex.repeticiones), 0)}
                </div>
                <div className="text-xs text-gray-600">Repeticiones</div>
              </div>
            </div>
            
            {/* Motivational Gradient Section */}
            <div className="bg-gradient-to-r from-purple-500 to-emerald-500 rounded-2xl p-6 text-white text-center">
              <h3 className="text-lg font-bold mb-2">¡Es hora de entrenar!</h3>
              <p className="text-purple-100 text-sm">
                Cada repetición te acerca más a tu objetivo. ¡Tú puedes lograrlo!
              </p>
            </div>
          </div>

          {/* Enhanced Exercise Cards */}
          <div className="bg-gray-50 px-4 py-6 space-y-4">
            {exercisesForDay.map((exercise, index) => (
              <div key={exercise.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {/* Exercise Header */}
                <div className="bg-gradient-to-r from-slate-600 to-slate-700 px-6 py-4 text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold">{index + 1}</span>
                      </div>
                      <div>
                        <h4 className="font-bold text-lg">{exercise.nombre}</h4>
                        <span className="text-slate-300 text-sm capitalize">{exercise.categoria}</span>
                      </div>
                    </div>
                    
                    {exercise.completado ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                    ) : (
                      <Circle className="w-6 h-6 text-slate-300" />
                    )}
                  </div>
                </div>

                <div className="p-6">
                  {/* Exercise Configuration */}
                  <div className="grid grid-cols-4 gap-4 mb-6">
                    <div className="text-center p-3 bg-purple-50 rounded-xl border border-purple-200">
                      <div className="text-lg font-bold text-purple-600">{exercise.series}</div>
                      <div className="text-xs text-purple-600">Series</div>
                    </div>
                    <div className="text-center p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                      <div className="text-lg font-bold text-emerald-600">{exercise.repeticiones}</div>
                      <div className="text-xs text-emerald-600">Reps</div>
                    </div>
                    <div className="text-center p-3 bg-blue-50 rounded-xl border border-blue-200">
                      <div className="text-lg font-bold text-blue-600">{exercise.peso}</div>
                      <div className="text-xs text-blue-600">Peso</div>
                    </div>
                    <div className="text-center p-3 bg-orange-50 rounded-xl border border-orange-200">
                      <div className="text-lg font-bold text-orange-600">{exercise.descanso}</div>
                      <div className="text-xs text-orange-600">Descanso</div>
                    </div>
                  </div>

                  {/* Media Display */}
                  {(exercise.videoUrl || exercise.imagenUrl) && (
                    <div className="mb-4">
                      <div className="bg-gray-100 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Play className="w-4 h-4 text-blue-600" />
                          <span className="text-sm font-medium text-blue-600">Video de demostración</span>
                        </div>
                        <div className="bg-gray-200 rounded-lg h-32 flex items-center justify-center">
                          <span className="text-gray-500 text-sm">Video no disponible</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Trainer Notes */}
                  {exercise.instrucciones && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Star className="w-4 h-4 text-amber-600" />
                        <span className="text-sm font-medium text-amber-600">Notas del entrenador</span>
                      </div>
                      <p className="text-sm text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200">
                        {exercise.instrucciones}
                      </p>
                    </div>
                  )}

                  {/* Exercise Actions */}
                  <div className="flex gap-3">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                    >
                      <Timer className="w-4 h-4 mr-2" />
                      Cronómetro
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 border-blue-200 text-blue-600 hover:bg-blue-50"
                    >
                      <TrendingUp className="w-4 h-4 mr-2" />
                      Registrar
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Workout Completion Footer */}
          <div className="bg-gradient-to-r from-purple-500 to-emerald-500 px-6 py-6">
            <div className="text-center">
              <div className="flex justify-center gap-6 mb-4">
                <div className="text-center">
                  <div className="text-lg font-bold text-white">
                    {exercisesForDay.filter(ex => ex.completado).length}
                  </div>
                  <div className="text-xs text-purple-200">Completados</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-white">
                    {exercisesForDay.filter(ex => !ex.completado).length}
                  </div>
                  <div className="text-xs text-purple-200">Restantes</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-white">00:00</div>
                  <div className="text-xs text-purple-200">Tiempo</div>
                </div>
              </div>
              
              {/* Progress Bar */}
              <div className="w-full bg-white/20 rounded-full h-2 mb-4">
                <div 
                  className="bg-white h-2 rounded-full transition-all duration-500"
                  style={{ 
                    width: `${(exercisesForDay.filter(ex => ex.completado).length / exercisesForDay.length) * 100}%` 
                  }}
                ></div>
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                >
                  <Timer className="w-4 h-4 mr-2" />
                  Timer
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                >
                  <Pause className="w-4 h-4 mr-2" />
                  Pausar
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Stats
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* No Routine - Rest Day State */
        <div className="space-y-0 p-0">
          {/* Professional Dark Header with Status Badges */}
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 px-6 py-8 text-white">
            <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent"></div>
            <div className="relative text-center">
              <h2 className="text-lg font-bold mb-4 text-white">
                {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
              </h2>
              
              {/* Status Badges for No Assignments */}
              <div className="flex justify-center gap-3 mb-4">
                <div className="bg-slate-700/60 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                  <Dumbbell className="w-4 h-4 text-slate-300" />
                  <span className="text-sm font-medium text-slate-300">Sin Rutina</span>
                </div>
                <div className="bg-slate-700/60 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-300" />
                  <span className="text-sm font-medium text-slate-300">{getDayOfWeek(selectedDay.date)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Rest Day Message */}
          <div className="bg-gray-50 px-4 py-8">
            <div className="bg-white rounded-3xl p-8 shadow-lg border border-gray-100 text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                <Dumbbell className="w-12 h-12 text-blue-500" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Día de descanso</h3>
              <p className="text-gray-600 text-base mb-6 leading-relaxed">
                Hoy es tu día para recuperarte y permitir que tus músculos se fortalezcan
              </p>
              <div className="bg-blue-50 rounded-2xl p-4">
                <p className="text-sm text-blue-700 mb-2 font-medium">💡 Consejos para tu día de descanso:</p>
                <ul className="text-xs text-blue-600 space-y-1 text-left">
                  <li>• Mantente hidratado</li>
                  <li>• Haz estiramientos suaves</li>
                  <li>• Descansa bien</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-full h-[90vh] p-0 gap-0 bg-white overflow-hidden">
        <div className="flex flex-col h-full">
          <Tabs defaultValue="nutrition" className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-2 rounded-none bg-white border-b">
              <TabsTrigger value="nutrition" className="text-sm">Nutrición</TabsTrigger>
              <TabsTrigger value="routine" className="text-sm">Rutina</TabsTrigger>
            </TabsList>
            
            <div className="flex-1 overflow-hidden">
              <TabsContent value="nutrition" className="h-full m-0 p-0 data-[state=active]:flex data-[state=active]:flex-col">
                <div className="flex-1 overflow-y-auto overscroll-contain" style={{ WebkitOverflowScrolling: 'touch' }}>
                  {renderNutritionTab()}
                </div>
              </TabsContent>
              
              <TabsContent value="routine" className="h-full m-0 p-0 data-[state=active]:flex data-[state=active]:flex-col">
                <div className="flex-1 overflow-y-auto overscroll-contain pb-16" style={{ WebkitOverflowScrolling: 'touch' }}>
                  {renderRoutineTab()}
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}