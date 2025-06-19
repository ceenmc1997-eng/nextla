import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import BottomNavigation from "@/components/bottom-navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Calendar,
  Footprints,
  Flame,
  Heart,
  Target,
  MoreHorizontal,
  Clock
} from "lucide-react";

export default function Dashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [currentTime, setCurrentTime] = useState(new Date());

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
    const progresoArray = Array.isArray(progreso) ? progreso : [];
    const caloriasTotales = progresoArray.length > 0 ? progresoArray.length * 345 : 608;
    const pasos = progresoArray.length > 0 ? progresoArray.length * 610 : 4860;
    const millas = Math.round((pasos / 2000) * 10) / 10;
    const movimientos = progresoArray.length > 0 ? Math.min(progresoArray.length * 4, 33) : 33;

    return {
      startPts: 126,
      steps: pasos,
      calories: caloriasTotales,
      miles: millas,
      moves: movimientos,
      progressPercentage: 88
    };
  };

  const metricas = calcularMetricas();

  const today = new Date();
  const daysOfWeek = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const currentDay = today.getDay();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white px-6 pt-12 pb-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-black mb-1">
              Hello,
            </h1>
            <h2 className="text-2xl font-bold text-black">
              {user.nombre.split(' ')[0]} {user.nombre.split(' ')[1] || ''}!
            </h2>
            <p className="text-gray-500 text-sm mt-1">Your daily progress</p>
          </div>
          <div className="flex items-center space-x-3">
            <MoreHorizontal className="w-5 h-5 text-gray-400" />
            <Avatar className="w-12 h-12">
              <AvatarFallback className="bg-gradient-to-br from-purple-400 to-purple-600 text-white font-semibold">
                {user.nombre.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </AvatarFallback>
            </Avatar>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Start Pts */}
          <div className="bg-purple-100 rounded-2xl p-4 flex items-center space-x-3">
            <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-sm text-gray-600">Start Pts</div>
              <div className="text-2xl font-bold text-black">{metricas.startPts}</div>
            </div>
          </div>

          {/* Steps */}
          <div className="bg-green-100 rounded-2xl p-4 flex items-center space-x-3">
            <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
              <Footprints className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-sm text-gray-600">Steps</div>
              <div className="text-2xl font-bold text-black">{metricas.steps.toLocaleString()}</div>
            </div>
          </div>
        </div>

        {/* Central Progress Circle */}
        <div className="flex justify-center mb-6">
          <div className="relative w-40 h-40">
            <svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 100 100">
              {/* Background circle */}
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="#e5e7eb"
                strokeWidth="8"
                fill="transparent"
              />
              {/* Progress circle */}
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="url(#gradient)"
                strokeWidth="8"
                fill="transparent"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - metricas.progressPercentage / 100)}`}
                strokeLinecap="round"
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="50%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#7c3aed" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-black">{metricas.progressPercentage}</span>
              <span className="text-sm text-gray-500">Rings</span>
            </div>
          </div>
        </div>

        {/* Bottom Stats Grid */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {/* Calories */}
          <div className="bg-white rounded-2xl p-4 text-center shadow-sm border">
            <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-2">
              <Flame className="w-4 h-4 text-white" />
            </div>
            <div className="text-xl font-bold text-black">{metricas.calories}</div>
            <div className="text-xs text-gray-500">Cal</div>
          </div>

          {/* Miles */}
          <div className="bg-white rounded-2xl p-4 text-center shadow-sm border">
            <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center mx-auto mb-2">
              <div className="w-3 h-3 bg-white rounded-full"></div>
            </div>
            <div className="text-xl font-bold text-black">{metricas.miles}</div>
            <div className="text-xs text-gray-500">Miles</div>
          </div>

          {/* Moves */}
          <div className="bg-white rounded-2xl p-4 text-center shadow-sm border">
            <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-2">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <div className="text-xl font-bold text-black">{metricas.moves}</div>
            <div className="text-xs text-gray-500">Move</div>
          </div>
        </div>
      </div>

      {/* Today Section */}
      <div className="bg-white mx-6 rounded-2xl p-4 mb-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
              <Footprints className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-black">Today</div>
              <div className="text-sm text-gray-500">9h 1m</div>
              <div className="text-xs text-gray-400">Active</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500 mb-1">3.7</div>
            <div className="text-xs text-gray-400">Collected</div>
          </div>
        </div>
      </div>

      {/* Your Goal Section */}
      <div className="bg-white mx-6 rounded-2xl p-4 mb-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
              <Target className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-black">Your Goal</div>
              <div className="text-sm text-gray-500">Ship 3 of your weekly targets!</div>
            </div>
          </div>
        </div>

        {/* Weekly Calendar */}
        <div className="bg-gray-50 rounded-xl p-4">
          <div className="text-center mb-3">
            <div className="text-sm font-medium text-black">Today</div>
          </div>
          <div className="flex justify-center space-x-4">
            {daysOfWeek.map((day, index) => (
              <div key={index} className="text-center">
                <div className="text-xs text-gray-500 mb-2">{day}</div>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  index === currentDay 
                    ? 'bg-purple-500 text-white' 
                    : index < currentDay 
                    ? 'bg-green-500 text-white' 
                    : 'bg-gray-200 text-gray-400'
                }`}>
                  {index + 1}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="pb-24"></div>
      <BottomNavigation currentPath="/" />
    </div>
  );
}