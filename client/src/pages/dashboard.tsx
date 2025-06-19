import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import BottomNavigation from "@/components/bottom-navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Target,
  Footprints,
  Flame,
  Heart,
  MoreHorizontal,
  ChevronRight
} from "lucide-react";

export default function Dashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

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

  // Métricas exactas según la imagen
  const metricas = {
    heartPts: 125,
    steps: 4580,
    calories: 608,
    miles: 5,
    moves: 33,
    progressPercentage: 66,
    ringsText: "11,575"
  };

  const daysOfWeek = ['F', 'S', 'S', 'M', 'T', 'W', 'T'];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="px-6 pt-16 pb-6">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-black leading-none mb-1">
              Hello,
            </h1>
            <h2 className="text-3xl font-bold text-black leading-none">
              Muridil Tapadari!
            </h2>
            <p className="text-gray-500 text-base mt-2">Your daily progress</p>
          </div>
          <div className="flex items-center space-x-4">
            <MoreHorizontal className="w-6 h-6 text-gray-400" />
            <Avatar className="w-14 h-14">
              <AvatarFallback className="bg-gradient-to-br from-purple-400 to-purple-600 text-white font-semibold text-lg">
                MT
              </AvatarFallback>
            </Avatar>
          </div>
        </div>

        {/* Layout recreando exactamente la imagen */}
        <div className="space-y-6">
          {/* Fila superior con Heart Pts y Steps más el círculo de progreso */}
          <div className="flex items-start justify-between mb-6">
            {/* Lado izquierdo - Heart Pts y Steps */}
            <div className="space-y-4 flex-1">
              {/* Heart Pts */}
              <div className="bg-purple-100 rounded-3xl p-5 flex items-center space-x-4 max-w-[200px]">
                <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
                  <Heart className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm text-gray-600 mb-1">Heart Pts</div>
                  <div className="text-3xl font-bold text-black">{metricas.heartPts}</div>
                </div>
              </div>

              {/* Steps */}
              <div className="bg-green-100 rounded-3xl p-5 flex items-center space-x-4 max-w-[200px]">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <Footprints className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm text-gray-600 mb-1">Steps</div>
                  <div className="text-3xl font-bold text-black">{metricas.steps.toLocaleString()}</div>
                </div>
              </div>
            </div>

            {/* Lado derecho - Círculo de progreso */}
            <div className="flex justify-center flex-shrink-0">
              <div className="relative w-40 h-40 bg-white rounded-full shadow-lg flex items-center justify-center">
                <svg className="w-36 h-36 transform -rotate-90" viewBox="0 0 100 100">
                  {/* Background circle */}
                  <circle
                    cx="50"
                    cy="50"
                    r="35"
                    stroke="#e5e7eb"
                    strokeWidth="12"
                    fill="transparent"
                  />
                  {/* Yellow accent circle */}
                  <circle
                    cx="50"
                    cy="50"
                    r="35"
                    stroke="#eab308"
                    strokeWidth="12"
                    fill="transparent"
                    strokeDasharray={`${2 * Math.PI * 35 * 0.1}`}
                    strokeDashoffset={`${2 * Math.PI * 35 * 0.05}`}
                    strokeLinecap="round"
                  />
                  {/* Purple progress circle */}
                  <circle
                    cx="50"
                    cy="50"
                    r="35"
                    stroke="url(#gradient)"
                    strokeWidth="12"
                    fill="transparent"
                    strokeDasharray={`${2 * Math.PI * 35}`}
                    strokeDashoffset={`${2 * Math.PI * 35 * (1 - metricas.progressPercentage / 100)}`}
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
                  <span className="text-sm text-gray-500">{metricas.ringsText}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Fila de estadísticas pequeñas: Cal, Miles, Move */}
          <div className="flex justify-between items-center mb-6">
            {/* Calories */}
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-2">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <MoreHorizontal className="w-4 h-4 text-gray-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-black">{metricas.calories}</div>
              <div className="text-sm text-gray-500">Cal</div>
            </div>

            {/* Miles */}
            <div className="text-center">
              <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center mx-auto mb-2">
                <div className="w-4 h-4 bg-white rounded-full"></div>
              </div>
              <MoreHorizontal className="w-4 h-4 text-gray-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-black">{metricas.miles}</div>
              <div className="text-sm text-gray-500">Miles</div>
            </div>

            {/* Moves */}
            <div className="text-center">
              <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-2">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <MoreHorizontal className="w-4 h-4 text-gray-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-black">{metricas.moves}</div>
              <div className="text-sm text-gray-500">Move</div>
            </div>
          </div>

          {/* Fila con Today y Your Goal */}
          <div className="grid grid-cols-2 gap-4">
            {/* Today Section */}
            <div className="bg-black rounded-3xl p-5 text-white">
              <div className="flex items-center space-x-4 mb-3">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <Footprints className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm text-gray-400">Last sleep</div>
                  <div className="font-semibold text-white text-lg">Today</div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-white">9h 1m</div>
                  <div className="text-gray-400 text-sm">Asleep</div>
                </div>
                <ChevronRight className="w-6 h-6 text-white" />
              </div>
            </div>

            {/* Your Goal Section */}
            <div className="bg-white rounded-3xl p-5 shadow-lg">
              <div className="flex items-center space-x-4 mb-3">
                <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
                  <Target className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm text-gray-500">Your goal</div>
                  <div className="font-semibold text-black text-lg">Today</div>
                </div>
              </div>
              <div className="mb-3">
                <div className="text-lg font-semibold text-black">3/7 <span className="text-sm text-gray-500 font-normal">Achieved</span></div>
              </div>
              
              {/* Weekly Calendar pequeño */}
              <div className="flex justify-between items-center text-xs">
                <div className="text-center">
                  <div className="text-gray-400 mb-1">F</div>
                  <div className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-medium">18</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-400 mb-1">S</div>
                  <div className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-medium">19</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-400 mb-1">S</div>
                  <div className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-medium">20</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-400 mb-1">M</div>
                  <div className="w-6 h-6 rounded-full bg-purple-500 text-white flex items-center justify-center text-xs font-medium">21</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-400 mb-1">T</div>
                  <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-400 flex items-center justify-center text-xs font-medium">22</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-400 mb-1">W</div>
                  <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-400 flex items-center justify-center text-xs font-medium">23</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-400 mb-1">T</div>
                  <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-400 flex items-center justify-center text-xs font-medium">24</div>
                </div>
              </div>
            </div>
          </div>

          {/* Sección final: You hit your weekly target */}
          <div className="bg-white rounded-3xl p-5 shadow-lg">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
                <Target className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="font-semibold text-black text-lg">You hit your weekly target!</div>
                <div className="text-gray-500 text-sm">Sep 3-9</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pb-24"></div>
      <BottomNavigation currentPath="/" />
    </div>
  );
}