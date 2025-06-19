import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import BottomNavigation from "@/components/bottom-navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Clock, 
  Users, 
  ArrowRight,
  ChevronRight,
  MoreHorizontal,
  User,
  Activity,
  Dumbbell,
  Target
} from "lucide-react";

export default function Dashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (!user.registroCompleto) {
    setLocation("/complete-registration");
    return null;
  }

  if (user.rol === "entrenador") {
    setLocation("/trainer");
    return null;
  }

  // Queries para obtener datos reales del usuario
  const { data: progreso = [] } = useQuery({
    queryKey: [`/api/progreso/${user.id}`],
    enabled: !!user.id,
    refetchInterval: 5000
  });

  const { data: dietas = [] } = useQuery({
    queryKey: ["/api/dietas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 5000
  });

  const { data: rutinas = [] } = useQuery({
    queryKey: ["/api/rutinas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 5000
  });

  // Calcular métricas reales
  const calcularMetricas = () => {
    const rutinasActivas = Array.isArray(rutinas) ? rutinas.filter((r: any) => r.rutina_asignada?.activa === true) : [];
    const dietasActivas = Array.isArray(dietas) ? dietas.filter((d: any) => d.activa === true) : [];
    
    // Obtener rutina activa actual
    const rutinaActual = rutinasActivas[0];
    
    // Calcular progreso basado en datos reales
    let progresoEntrenamiento = 0;
    const progresoArray = Array.isArray(progreso) ? progreso : [];
    if (rutinaActual && progresoArray.length > 0) {
      const hoy = new Date();
      const inicioSemana = new Date(hoy);
      inicioSemana.setDate(hoy.getDate() - hoy.getDay());
      
      const registrosSemana = progresoArray.filter((p: any) => {
        const fechaProgreso = new Date(p.fecha);
        return fechaProgreso >= inicioSemana;
      });
      
      progresoEntrenamiento = Math.min(100, (registrosSemana.length / (user.entrenamientosPorSemana || 4)) * 100);
    }

    // Calcular calorías quemadas (basado en registros de progreso reales)
    const caloriasQuemadas = progresoArray.length * 345; // Promedio por sesión

    return {
      rutinaActual,
      progresoEntrenamiento: Math.round(progresoEntrenamiento),
      caloriasQuemadas,
      tiempoTotal: progresoArray.length * 2, // 2 horas promedio por sesión
      dietasActivas: dietasActivas.length,
      rutinasActivas: rutinasActivas.length
    };
  };

  const metricas = calcularMetricas();

  // Obtener ejercicios recientes reales
  const obtenerActividadReciente = () => {
    const actividades = [];
    
    if (metricas.rutinaActual?.ejercicios && metricas.rutinaActual.ejercicios.length > 0) {
      const ejercicios = metricas.rutinaActual.ejercicios.slice(0, 3);
      
      ejercicios.forEach((ejercicio: any, index: number) => {
        actividades.push({
          nombre: ejercicio.nombre,
          categoria: ejercicio.categoria || "General",
          repeticiones: ejercicio.repeticiones || "15",
          series: ejercicio.series || "4",
          color: index === 0 ? "bg-blue-500" : index === 1 ? "bg-green-500" : "bg-orange-500"
        });
      });
    }

    // Si no hay ejercicios, usar actividades por defecto basadas en objetivo del usuario
    if (actividades.length === 0) {
      if (user.objetivo === "perder_peso") {
        actividades.push(
          { nombre: "Cardio", categoria: "Aeróbico", repeticiones: "30", series: "min", color: "bg-blue-500" },
          { nombre: "Burpees", categoria: "Cuerpo completo", repeticiones: "15", series: "4", color: "bg-green-500" },
          { nombre: "Plancha", categoria: "Core", repeticiones: "60", series: "seg", color: "bg-orange-500" }
        );
      } else {
        actividades.push(
          { nombre: "Push-Ups", categoria: "Pecho, Tríceps", repeticiones: "15", series: "4", color: "bg-blue-500" },
          { nombre: "Sentadillas", categoria: "Piernas", repeticiones: "25", series: "4", color: "bg-green-500" },
          { nombre: "Flexiones", categoria: "Brazos", repeticiones: "15", series: "4", color: "bg-orange-500" }
        );
      }
    }

    return actividades;
  };

  const actividadReciente = obtenerActividadReciente();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white px-4 pt-12 pb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm text-gray-600">
            {currentTime.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <div className="flex items-center space-x-1">
            <div className="flex space-x-1">
              <div className="w-1 h-3 bg-black rounded-full"></div>
              <div className="w-1 h-3 bg-black rounded-full"></div>
              <div className="w-1 h-3 bg-black rounded-full"></div>
              <div className="w-1 h-3 bg-gray-300 rounded-full"></div>
            </div>
            <div className="w-6 h-3 bg-black rounded-sm ml-1"></div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-1">
              <span className="text-sm text-gray-500">Welcome back</span>
              <span className="text-lg">👋</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              {user.nombre.split(' ')[0]} {user.nombre.split(' ')[1] || ''}
            </h1>
          </div>
          <Avatar className="w-12 h-12">
            <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-500 text-white font-semibold">
              {user.nombre.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>

      <div className="px-4 space-y-6">
        {/* Progress Card */}
        <div className="bg-white rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Progress</h2>
            <MoreHorizontal className="w-5 h-5 text-gray-400" />
          </div>

          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-3">
                <Badge variant="secondary" className="bg-green-100 text-green-700 border-none">
                  {user.objetivo === "perder_peso" ? "Cardio" : user.objetivo === "ganar_musculo" ? "Strength" : "Fitness"}
                </Badge>
              </div>
              
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                {metricas.rutinaActual?.rutina?.nombre || "Lower Body"}
              </h3>

              <div className="flex items-center space-x-4 text-sm text-gray-600 mb-4">
                <div className="flex items-center space-x-1">
                  <Clock className="w-4 h-4" />
                  <span>{metricas.tiempoTotal} hours</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Users className="w-4 h-4" />
                  <span>{user.experiencia === "principiante" ? "Beginner" : user.experiencia === "intermedio" ? "Intermediate" : "Advanced"}</span>
                </div>
              </div>

              <Button 
                className="bg-gray-900 hover:bg-gray-800 text-white rounded-full px-6 py-2 flex items-center space-x-2"
                onClick={() => setLocation("/user/assignments")}
              >
                <span>Continue the workout</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="ml-6">
              <div className="relative w-20 h-20">
                <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#e5e7eb"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#22c55e"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={`${2 * Math.PI * 40}`}
                    strokeDashoffset={`${2 * Math.PI * 40 * (1 - metricas.progresoEntrenamiento / 100)}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold text-gray-900">{metricas.progresoEntrenamiento}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
            <button className="text-sm text-blue-600 font-medium flex items-center space-x-1">
              <span>See Details</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-bold">
                <div className="text-center">
                  <div className="text-xs">{metricas.caloriasQuemadas.toLocaleString()}</div>
                  <div className="text-xs opacity-80">Calories</div>
                </div>
              </div>
              <div className="flex-1 space-y-3">
                {actividadReciente.map((actividad, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-1 h-8 ${actividad.color} rounded-full`}></div>
                      <div>
                        <div className="font-medium text-gray-900">{actividad.nombre}</div>
                        <div className="text-sm text-gray-500">{actividad.categoria}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-gray-900">{actividad.repeticiones}×{actividad.series}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recommendation */}
        <div className="bg-white rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recommendation</h2>
            <button className="text-sm text-blue-600 font-medium flex items-center space-x-1">
              <span>See More</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-full overflow-hidden">
              <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">Push - Ups</h3>
              <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                <div className="flex items-center space-x-1">
                  <Clock className="w-4 h-4" />
                  <span>20 minutes</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Target className="w-4 h-4" />
                  <span>Intermediate</span>
                </div>
              </div>
            </div>
            <Badge variant="secondary" className="bg-green-100 text-green-700 border-none">
              Cardio
            </Badge>
          </div>
        </div>
      </div>

      <div className="pb-24"></div>
      <BottomNavigation currentPath="/" />
    </div>
  );
}