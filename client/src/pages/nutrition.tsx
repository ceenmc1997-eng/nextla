import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { format, addDays, startOfWeek, getDay } from "date-fns";
import { es } from "date-fns/locale";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Apple, 
  Target, 
  Calendar, 
  CheckCircle, 
  Clock, 
  Utensils,
  TrendingUp,
  Award,
  ChevronRight,
  AlertCircle,
  Heart,
  X,
  Play,
  Dumbbell,
  Eye,
  Info
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Comida {
  nombre: string;
  descripcion?: string;
  calorias: number;
  proteinas: number;
  carbohidratos: number;
  grasas: number;
  horario: string;
  dia?: string;
}

interface Dieta {
  id: number;
  nombre: string;
  descripcion?: string;
  objetivoCaloriasdiarias: number;
  comidas: Comida[];
  creadoPor?: number;
  createdAt?: string;
  duracionDias?: number;
  notasAdicionales?: string;
}

interface DietaAsignada {
  id: number;
  usuarioId: number;
  dietaId: number;
  entrenadorId: number;
  fechaInicio: string;
  fechaFin?: string;
  activa: boolean;
  dieta: Dieta;
}

interface DietaCompletada {
  id: number;
  usuarioId: number;
  dietaAsignadaId: number;
  fecha: string;
  notas?: string;
}

interface Ejercicio {
  id: number;
  nombre: string;
  descripcion?: string;
  instrucciones?: string;
  categoria?: string;
  grupoMuscular?: string;
  multimedia?: string;
  equipoNecesario?: string;
  nivelDificultad?: string;
  tipoEjercicio?: string;
  creadoPor?: number;
}

interface DayDetails {
  date: Date;
  dayNumber: number;
  dayName: string;
  comidas: Comida[];
  ejercicios: Ejercicio[];
  totalCalorias: number;
  totalProteinas: number;
  totalCarbohidratos: number;
  totalGrasas: number;
  isWeekend: boolean;
}

export default function NutritionPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [currentPath] = useLocation();
  const [selectedDayDetails, setSelectedDayDetails] = useState<DayDetails | null>(null);
  const [showDayModal, setShowDayModal] = useState(false);
  const [previewExercise, setPreviewExercise] = useState<Ejercicio | null>(null);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: dietas = [], isLoading: dietasLoading } = useQuery({
    queryKey: ["/api/dietas/usuario", user.id],
    queryFn: async () => {
      const response = await fetch(`/api/dietas/usuario/${user.id}`, {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al cargar dietas");
      return response.json();
    },
    refetchInterval: 10000
  });

  const { data: rutinas = [] } = useQuery({
    queryKey: ["/api/rutinas/usuario", user.id],
    queryFn: async () => {
      const response = await fetch("/api/rutinas/usuario", {
        credentials: "include"
      });
      if (!response.ok) return [];
      return response.json();
    }
  });

  const { data: dietasCompletadas = [] } = useQuery({
    queryKey: ["/api/dietas/completadas", user.id],
    queryFn: async () => {
      const response = await fetch("/api/dietas/completadas", {
        credentials: "include"
      });
      if (!response.ok) return [];
      return response.json();
    }
  });

  // Mutation para completar dieta
  const completarDietaMutation = useMutation({
    mutationFn: async (data: { dietaAsignadaId: number; notas?: string }) => {
      const response = await fetch("/api/dietas/completar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          usuarioId: user.id,
          dietaAsignadaId: data.dietaAsignadaId,
          fecha: new Date().toISOString(),
          notas: data.notas || `Dieta completada el ${new Date().toLocaleDateString('es-ES')}`
        })
      });
      if (!response.ok) throw new Error("Error al completar dieta");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/completadas"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/usuario"] });
      toast({ 
        title: "¡Dieta completada!", 
        description: "Tu progreso nutricional ha sido registrado." 
      });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Error", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  const marcarDietaCompletada = (dietaAsignada: DietaAsignada) => {
    completarDietaMutation.mutate({
      dietaAsignadaId: dietaAsignada.id,
      notas: `Plan ${dietaAsignada.dieta.nombre} completado exitosamente`
    });
  };

  // Función para generar calendario del día seleccionado
  const getDayDetails = (dietaAsignada: DietaAsignada, dayNumber: number): DayDetails | null => {
    if (!dietaAsignada.fechaInicio) return null;
    
    const startDate = new Date(dietaAsignada.fechaInicio);
    const selectedDate = addDays(startDate, dayNumber - 1);
    
    // Obtener día de la semana (1 = Lunes, 7 = Domingo)
    const dayOfWeek = getDay(selectedDate) === 0 ? 7 : getDay(selectedDate);
    
    // Filtrar comidas del día
    const comidasDelDia = (dietaAsignada.dieta.comidas || []).filter((comida: Comida) => {
      const comidaDia = parseInt(comida.dia || '1');
      return comidaDia === dayOfWeek;
    });

    // Obtener ejercicios del día si hay rutina activa
    let ejerciciosDelDia: Ejercicio[] = [];
    const rutinaActiva = rutinas.find((r: any) => r.rutina_asignada?.activa);
    if (rutinaActiva && rutinaActiva.ejercicios) {
      ejerciciosDelDia = rutinaActiva.ejercicios.filter((ej: any) => {
        return ej.dia === dayOfWeek;
      });
    }

    // Calcular totales nutricionales
    const totalCalorias = comidasDelDia.reduce((sum: number, comida: Comida) => sum + comida.calorias, 0);
    const totalProteinas = comidasDelDia.reduce((sum: number, comida: Comida) => sum + comida.proteinas, 0);
    const totalCarbohidratos = comidasDelDia.reduce((sum: number, comida: Comida) => sum + comida.carbohidratos, 0);
    const totalGrasas = comidasDelDia.reduce((sum: number, comida: Comida) => sum + comida.grasas, 0);

    const dayNames = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    
    return {
      date: selectedDate,
      dayNumber,
      dayName: dayNames[dayOfWeek],
      comidas: comidasDelDia,
      ejercicios: ejerciciosDelDia,
      totalCalorias,
      totalProteinas,
      totalCarbohidratos,
      totalGrasas,
      isWeekend: dayOfWeek >= 6
    };
  };

  // Función para generar días del calendario
  const generateCalendarDays = (dietaAsignada: DietaAsignada) => {
    if (!dietaAsignada.fechaInicio || !dietaAsignada.fechaFin) return [];
    
    const startDate = new Date(dietaAsignada.fechaInicio);
    const endDate = new Date(dietaAsignada.fechaFin);
    const today = new Date();
    
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1;
    const days = [];
    
    for (let i = 1; i <= totalDays; i++) {
      const currentDate = addDays(startDate, i - 1);
      const dayOfWeek = getDay(currentDate) === 0 ? 7 : getDay(currentDate);
      
      // Verificar si hay comidas o ejercicios para este día
      const hasDiet = (dietaAsignada.dieta.comidas || []).some((comida: Comida) => {
        const comidaDia = parseInt(comida.dia || '1');
        return comidaDia === dayOfWeek;
      });
      
      const rutinaActiva = rutinas.find((r: any) => r.rutina_asignada?.activa);
      const hasWorkout = rutinaActiva && rutinaActiva.ejercicios?.some((ej: any) => ej.dia === dayOfWeek);
      
      const isPast = currentDate < today;
      const isToday = currentDate.toDateString() === today.toDateString();
      
      days.push({
        dayNumber: i,
        date: currentDate,
        dayOfWeek,
        hasDiet,
        hasWorkout,
        isPast,
        isToday,
        isClickable: hasDiet || hasWorkout
      });
    }
    
    return days;
  };

  const handleDayClick = (dietaAsignada: DietaAsignada, dayNumber: number) => {
    const dayDetails = getDayDetails(dietaAsignada, dayNumber);
    if (dayDetails && (dayDetails.comidas.length > 0 || dayDetails.ejercicios.length > 0)) {
      setSelectedDayDetails(dayDetails);
      setShowDayModal(true);
    }
  };

  // Calcular estadísticas nutricionales
  const getEstadisticasNutricionales = () => {
    const dietasActivas = dietas.filter((d: DietaAsignada) => d.activa === true);
    const totalComidas = dietasActivas.reduce((total: number, d: DietaAsignada) => {
      return total + (d.dieta.comidas?.length || 0);
    }, 0);

    const caloriasPromedio = dietasActivas.reduce((total: number, d: DietaAsignada) => {
      return total + (d.dieta.objetivoCaloriasdiarias || 0);
    }, 0) / (dietasActivas.length || 1);

    return {
      dietasActivas: dietasActivas.length,
      totalComidas,
      caloriasPromedio: Math.round(caloriasPromedio),
      dietasCompletadasHoy: dietasCompletadas.filter((dc: DietaCompletada) => {
        const hoy = new Date();
        const fechaCompletada = new Date(dc.fecha);
        return fechaCompletada.toDateString() === hoy.toDateString();
      }).length
    };
  };

  const estadisticas = getEstadisticasNutricionales();

  if (dietasLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 pb-20">
        <MobileHeader user={user} />
        <main className="px-4 py-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
              <p className="text-slate-600">Cargando tus planes nutricionales...</p>
            </div>
          </div>
        </main>
        <BottomNavigation currentPath={currentPath} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      <MobileHeader user={user} />

      {/* Professional Gym-Style Header */}
      <div className="bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative px-4 py-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold mb-2 tracking-wide">LUNES, 23 DE JUNIO, 2025</h1>
            <p className="text-slate-300 text-sm font-medium">Plan completo del día</p>
          </div>
          
          {/* Status badges matching reference */}
          <div className="flex justify-center gap-3 mb-6">
            <div className="flex items-center gap-2 bg-green-500/20 border border-green-400/30 rounded-full px-4 py-2 backdrop-blur-sm">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-green-300 text-sm font-medium">Dieta disponible</span>
            </div>
            <div className="flex items-center gap-2 bg-purple-500/20 border border-purple-400/30 rounded-full px-4 py-2 backdrop-blur-sm">
              <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></div>
              <span className="text-purple-300 text-sm font-medium">Rutina disponible</span>
            </div>
          </div>
        </div>
      </div>

      <main className="px-4 py-6 -mt-4">

        {/* Professional Gym-Style Cards */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Plan Nutricional Card - Green */}
          <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <div className="flex items-center justify-center w-12 h-12 bg-white/20 rounded-xl mb-4 mx-auto">
              <Apple className="w-6 h-6 text-white" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold mb-1">Plan Nutricional</h3>
              <p className="text-sm text-green-100 mb-2">{estadisticas.totalComidas} comidas</p>
            </div>
          </div>

          {/* Rutina de Ejercicio Card - Purple */}
          <div className="bg-gradient-to-br from-purple-500 to-purple-700 rounded-2xl p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <div className="flex items-center justify-center w-12 h-12 bg-white/20 rounded-xl mb-4 mx-auto">
              <Dumbbell className="w-6 h-6 text-white" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold mb-1">Rutina de Ejercicio</h3>
              <p className="text-sm text-purple-100 mb-2">0 ejercicios</p>
            </div>
          </div>
        </div>

        {/* Large Main Plan Card */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden mb-6 border border-gray-100">
          <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full mx-auto mt-8 mb-4 relative">
            <Apple className="w-8 h-8 text-white" />
            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
              <Heart className="w-3 h-3 text-white" />
            </div>
          </div>
          
          <div className="px-6 pb-8 text-center">
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {dietas.find((d: DietaAsignada) => d.activa)?.dieta.nombre || 'Plan Nutritivo Balanceado Actualizado'}
            </h2>
            <p className="text-gray-600 text-sm mb-6">
              Plan para lunes, 23 de junio
            </p>
            
            {/* Calories and Meals Stats */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-green-50 rounded-2xl p-4 border border-green-100">
                <div className="flex items-center justify-center w-10 h-10 bg-green-500 rounded-xl mb-2 mx-auto">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div className="text-lg font-bold text-green-700 mb-1">CALORÍAS</div>
                <div className="text-2xl font-bold text-green-800">{estadisticas.caloriasPromedio}</div>
              </div>
              
              <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100">
                <div className="flex items-center justify-center w-10 h-10 bg-blue-500 rounded-xl mb-2 mx-auto">
                  <Utensils className="w-5 h-5 text-white" />
                </div>
                <div className="text-lg font-bold text-blue-700 mb-1">COMIDAS</div>
                <div className="text-2xl font-bold text-blue-800">{estadisticas.totalComidas}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Comidas Programadas Section */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden mb-6 border border-gray-100">
          <div className="px-6 py-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center justify-center w-8 h-8 bg-blue-500 rounded-xl">
                <Utensils className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Comidas Programadas</h3>
            </div>
            
            {/* Meal Cards */}
            <div className="space-y-4">
              {/* Breakfast */}
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-5 border border-green-100 hover:shadow-lg transition-all duration-300">
                <div className="flex items-start gap-4">
                  <div className="flex items-center justify-center w-12 h-12 bg-green-500 rounded-xl flex-shrink-0">
                    <span className="text-xl">🍳</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-gray-900 mb-2">Avena Premium con Superfoods</h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-orange-600">🔥</span>
                        <span className="font-semibold text-orange-700">450 cal</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-red-600">🥩</span>
                        <span className="font-semibold text-red-700">15g proteína</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-blue-600">🌾</span>
                        <span className="font-semibold text-blue-700">68g carbos</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-yellow-600">🥑</span>
                        <span className="font-semibold text-yellow-700">10g grasas</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lunch */}
              <div className="bg-gradient-to-r from-blue-50 to-sky-50 rounded-2xl p-5 border border-blue-100 hover:shadow-lg transition-all duration-300">
                <div className="flex items-start gap-4">
                  <div className="flex items-center justify-center w-12 h-12 bg-blue-500 rounded-xl flex-shrink-0">
                    <span className="text-xl">🍗</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-gray-900 mb-2">Proteína Magra con Vegetales</h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-orange-600">🔥</span>
                        <span className="font-semibold text-orange-700">520 cal</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-red-600">🥩</span>
                        <span className="font-semibold text-red-700">45g proteína</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-blue-600">🌾</span>
                        <span className="font-semibold text-blue-700">25g carbos</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-yellow-600">🥑</span>
                        <span className="font-semibold text-yellow-700">18g grasas</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Snack */}
              <div className="bg-gradient-to-r from-purple-50 to-violet-50 rounded-2xl p-5 border border-purple-100 hover:shadow-lg transition-all duration-300">
                <div className="flex items-start gap-4">
                  <div className="flex items-center justify-center w-12 h-12 bg-purple-500 rounded-xl flex-shrink-0">
                    <span className="text-xl">🥜</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-gray-900 mb-2">Snack Energético</h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-orange-600">🔥</span>
                        <span className="font-semibold text-orange-700">280 cal</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-red-600">🥩</span>
                        <span className="font-semibold text-red-700">12g proteína</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-blue-600">🌾</span>
                        <span className="font-semibold text-blue-700">15g carbos</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-yellow-600">🥑</span>
                        <span className="font-semibold text-yellow-700">20g grasas</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dinner */}
              <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl p-5 border border-orange-100 hover:shadow-lg transition-all duration-300">
                <div className="flex items-start gap-4">
                  <div className="flex items-center justify-center w-12 h-12 bg-orange-500 rounded-xl flex-shrink-0">
                    <span className="text-xl">🍽️</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-gray-900 mb-2">Cena Balanceada</h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-orange-600">🔥</span>
                        <span className="font-semibold text-orange-700">450 cal</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-red-600">🥩</span>
                        <span className="font-semibold text-red-700">30g proteína</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-blue-600">🌾</span>
                        <span className="font-semibold text-blue-700">35g carbos</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-yellow-600">🥑</span>
                        <span className="font-semibold text-yellow-700">15g grasas</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Professional Calendar Section */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden mb-6 border border-gray-100">
          <div className="px-6 py-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center justify-center w-8 h-8 bg-purple-500 rounded-xl">
                <Calendar className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Calendario Semanal</h3>
            </div>
            
            {/* Week Calendar Grid */}
            <div className="grid grid-cols-7 gap-2 mb-4">
              {['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].map((day, index) => (
                <div key={day} className="text-center">
                  <div className="text-xs font-semibold text-gray-600 mb-2">{day}</div>
                  <div className={`
                    aspect-square rounded-2xl p-2 text-sm font-medium transition-all duration-200 cursor-pointer
                    ${index === 0 ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}
                    ${index === 0 ? 'ring-2 ring-green-400 ring-offset-2' : ''}
                  `}>
                    <div className="text-center">
                      <div className="font-bold">{19 + index}</div>
                      {index === 0 && (
                        <div className="text-xs mt-1">
                          <div className="w-2 h-2 bg-white rounded-full mx-auto"></div>
                        </div>
                      )}
                      {(index === 2 || index === 4) && (
                        <div className="text-xs mt-1">
                          <div className="w-2 h-2 bg-purple-500 rounded-full mx-auto"></div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Legend */}
            <div className="flex justify-center gap-6 p-3 bg-gray-50 rounded-2xl">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-xs text-gray-600 font-medium">Dieta + Ejercicio</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                <span className="text-xs text-gray-600 font-medium">Solo Ejercicio</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-gray-300 rounded-full"></div>
                <span className="text-xs text-gray-600 font-medium">Descanso</span>
              </div>
            </div>
          </div>
        </div>

        {/* Professional Workout Section */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden mb-6 border border-gray-100">
          <div className="px-6 py-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center justify-center w-8 h-8 bg-purple-500 rounded-xl">
                <Dumbbell className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Ejercicios del Día</h3>
            </div>
            
            {/* Exercise Cards */}
            <div className="space-y-4">
              {/* Chest Exercise */}
              <div className="bg-gradient-to-r from-purple-50 to-violet-50 rounded-2xl p-5 border border-purple-100 hover:shadow-lg transition-all duration-300">
                <div className="flex items-start gap-4">
                  <div className="flex items-center justify-center w-12 h-12 bg-purple-500 rounded-xl flex-shrink-0">
                    <span className="text-xl">💪</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-gray-900 mb-2">Press de Pecho</h4>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-purple-600">📊</span>
                        <span className="font-semibold text-purple-700">4 series</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-blue-600">🔢</span>
                        <span className="font-semibold text-blue-700">12 reps</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-orange-600">⏱️</span>
                        <span className="font-semibold text-orange-700">60s</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Shoulders Exercise */}
              <div className="bg-gradient-to-r from-blue-50 to-sky-50 rounded-2xl p-5 border border-blue-100 hover:shadow-lg transition-all duration-300">
                <div className="flex items-start gap-4">
                  <div className="flex items-center justify-center w-12 h-12 bg-blue-500 rounded-xl flex-shrink-0">
                    <span className="text-xl">🏋️</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-gray-900 mb-2">Press de Hombros</h4>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-purple-600">📊</span>
                        <span className="font-semibold text-purple-700">3 series</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-blue-600">🔢</span>
                        <span className="font-semibold text-blue-700">10 reps</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-orange-600">⏱️</span>
                        <span className="font-semibold text-orange-700">45s</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <BottomNavigation currentPath={currentPath} />

      {/* Modal del día seleccionado - Diseño profesional */}
      <Dialog open={showDayModal} onOpenChange={setShowDayModal}>
        <DialogContent className="max-w-md max-h-[95vh] overflow-hidden p-0 bg-white rounded-2xl">
          {selectedDayDetails && (
            <>
              {/* Header oscuro con fecha y status */}
              <div className="bg-slate-800 p-6 text-white relative">
                <button 
                  onClick={() => setShowDayModal(false)}
                  className="absolute top-4 left-4 w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center hover:bg-white/30 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                
                <div className="text-center mb-4">
                  <h2 className="text-lg font-semibold">
                    {format(selectedDayDetails.date, 'EEEE, dd \'de\' MMMM, yyyy', { locale: es })}
                  </h2>
                  <p className="text-white/70 text-sm mt-1">Plan completo del día</p>
                </div>

                {/* Badges de disponibilidad */}
                <div className="flex gap-2 justify-center">
                  {selectedDayDetails.comidas.length > 0 && (
                    <div className="flex items-center gap-2 bg-green-600 px-3 py-1.5 rounded-full text-sm">
                      <Clock className="w-4 h-4" />
                      <span>Dieta disponible</span>
                    </div>
                  )}
                  {selectedDayDetails.ejercicios.length > 0 && (
                    <div className="flex items-center gap-2 bg-purple-600 px-3 py-1.5 rounded-full text-sm">
                      <Dumbbell className="w-4 h-4" />
                      <span>Rutina disponible</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Contenido principal */}
              <div className="flex-1 overflow-y-auto">
                {/* Cards de resumen */}
                <div className="p-4 grid grid-cols-2 gap-3">
                  {selectedDayDetails.comidas.length > 0 && (
                    <div className="bg-green-50 rounded-2xl p-4 border border-green-100">
                      <div className="flex items-center justify-center w-10 h-10 bg-green-500 rounded-xl mx-auto mb-2">
                        <Apple className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-center">
                        <h3 className="font-bold text-slate-900">Plan Nutricional</h3>
                        <p className="text-sm text-green-600">{selectedDayDetails.comidas.length} comidas</p>
                      </div>
                    </div>
                  )}
                  
                  {selectedDayDetails.ejercicios.length > 0 && (
                    <div className="bg-purple-50 rounded-2xl p-4 border border-purple-100">
                      <div className="flex items-center justify-center w-10 h-10 bg-purple-500 rounded-xl mx-auto mb-2">
                        <Dumbbell className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-center">
                        <h3 className="font-bold text-slate-900">Rutina de Ejercicio</h3>
                        <p className="text-sm text-purple-600">{selectedDayDetails.ejercicios.length} ejercicios</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Plan nutricional detallado */}
                {selectedDayDetails.comidas.length > 0 && (
                  <div className="px-4 pb-4">
                    {/* Header del plan con icono verde */}
                    <div className="flex items-center justify-center mb-4">
                      <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center relative">
                        <Apple className="w-8 h-8 text-white" />
                        <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
                          <Heart className="w-3 h-3 text-white" />
                        </div>
                      </div>
                    </div>

                    <div className="text-center mb-6">
                      <h2 className="text-xl font-bold text-slate-900">Plan Nutritivo Balanceado Actualizado</h2>
                      <p className="text-slate-600 text-sm">
                        Plan para {format(selectedDayDetails.date, 'EEEE, dd \'de\' MMMM', { locale: es })}
                      </p>
                    </div>

                    {/* Stats cards */}
                    <div className="grid grid-cols-2 gap-3 mb-6">
                      <div className="bg-green-50 rounded-xl p-3 border border-green-100">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-6 h-6 bg-green-500 rounded-lg flex items-center justify-center">
                            <Target className="w-3 h-3 text-white" />
                          </div>
                          <span className="text-xs font-medium text-green-700">CALORÍAS</span>
                        </div>
                        <div className="text-2xl font-bold text-slate-900">{selectedDayDetails.totalCalorias}</div>
                      </div>
                      
                      <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-6 h-6 bg-blue-500 rounded-lg flex items-center justify-center">
                            <Utensils className="w-3 h-3 text-white" />
                          </div>
                          <span className="text-xs font-medium text-blue-700">COMIDAS</span>
                        </div>
                        <div className="text-2xl font-bold text-slate-900">{selectedDayDetails.comidas.length}</div>
                      </div>
                    </div>

                    {/* Lista de comidas */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-3">
                        <Utensils className="w-5 h-5 text-slate-700" />
                        <h3 className="font-bold text-slate-900">Comidas Programadas</h3>
                      </div>

                      {selectedDayDetails.comidas.map((comida: Comida, index: number) => (
                        <div key={index} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                          <div className="flex items-start gap-3">
                            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center text-xl">
                              🍽️
                            </div>
                            <div className="flex-1">
                              <h4 className="font-bold text-slate-900 mb-1">{comida.nombre}</h4>
                              <div className="flex items-center gap-4 text-sm mb-3">
                                <span className="flex items-center gap-1">
                                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                                  <span className="font-semibold text-slate-700">{comida.calorias} cal</span>
                                </span>
                                <span className="flex items-center gap-1">
                                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                  <span className="text-slate-600">{comida.proteinas}g proteína</span>
                                </span>
                              </div>
                              <div className="flex items-center gap-4 text-sm">
                                <span className="flex items-center gap-1">
                                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                  <span className="text-slate-600">{comida.carbohidratos}g carbos</span>
                                </span>
                                <span className="flex items-center gap-1">
                                  <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                                  <span className="text-slate-600">{comida.grasas}g grasas</span>
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Plan de ejercicios si existe */}
                {selectedDayDetails.ejercicios.length > 0 && (
                  <div className="px-4 pb-6 border-t border-slate-100 mt-6 pt-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Dumbbell className="w-5 h-5 text-purple-600" />
                      <h3 className="font-bold text-slate-900">Rutina de Ejercicios</h3>
                    </div>
                    
                    <div className="space-y-3">
                      {selectedDayDetails.ejercicios.map((ejercicio: Ejercicio, index: number) => (
                        <div key={index} className="bg-purple-50 rounded-xl p-3 border border-purple-100">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-semibold text-slate-900">{ejercicio.nombre}</h4>
                              <p className="text-sm text-slate-600">{ejercicio.categoria}</p>
                            </div>
                            <Button size="sm" variant="ghost" className="text-purple-600">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
