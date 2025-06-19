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
    <div className="min-h-screen bg-gray-50">
      {/* Header simplificado */}
      <div className="bg-gray-50 px-6 pt-16 pb-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-600">Your daily progress</h1>
          <MoreHorizontal className="w-6 h-6 text-gray-400" />
        </div>
      </div>

      {/* Contenido principal */}
      <div className="px-6 pb-6">

        {/* Layout recreando exactamente la imagen */}
        <div className="space-y-6">
          {/* Sección superior - Heart Pts, Steps y círculo */}
          <div className="bg-gray-50 px-4 py-6">
            <div className="flex items-center justify-between">
              {/* Lado izquierdo - Heart Pts y Steps */}
              <div className="space-y-4 flex-1">
                {/* Heart Pts */}
                <div className="bg-white rounded-3xl p-4 flex items-center space-x-3 max-w-[170px] shadow-sm">
                  <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
                    <Heart className="w-5 h-5 text-white fill-white" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Heart Pts</div>
                    <div className="text-2xl font-bold text-black">{metricas.heartPts}</div>
                  </div>
                </div>

                {/* Steps */}
                <div className="bg-white rounded-3xl p-4 flex items-center space-x-3 max-w-[170px] shadow-sm">
                  <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                    <Footprints className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Steps</div>
                    <div className="text-2xl font-bold text-black">{metricas.steps.toLocaleString()}</div>
                  </div>
                </div>
              </div>

              {/* Lado derecho - Círculo de progreso */}
              <div className="flex justify-center flex-shrink-0">
                <div className="relative w-32 h-32 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    {/* Background circle negro */}
                    <circle
                      cx="50"
                      cy="50"
                      r="35"
                      stroke="#1f2937"
                      strokeWidth="10"
                      fill="transparent"
                    />
                    {/* Yellow accent - pequeño segmento superior */}
                    <circle
                      cx="50"
                      cy="50"
                      r="35"
                      stroke="#eab308"
                      strokeWidth="10"
                      fill="transparent"
                      strokeDasharray={`${2 * Math.PI * 35 * 0.08}`}
                      strokeDashoffset={`${2 * Math.PI * 35 * 0.83}`}
                      strokeLinecap="round"
                    />
                    {/* Purple progress circle */}
                    <circle
                      cx="50"
                      cy="50"
                      r="35"
                      stroke="#8b5cf6"
                      strokeWidth="10"
                      fill="transparent"
                      strokeDasharray={`${2 * Math.PI * 35}`}
                      strokeDashoffset={`${2 * Math.PI * 35 * (1 - metricas.progressPercentage / 100)}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-black">{metricas.progressPercentage}</span>
                    <span className="text-xs text-gray-500">{metricas.ringsText}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Fila de estadísticas: Cal, Miles, Move */}
          <div className="bg-gray-50 px-4 py-6">
            <div className="flex justify-between items-center">
              {/* Calories */}
              <div className="text-center">
                <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Flame className="w-6 h-6 text-white" />
                </div>
                <MoreHorizontal className="w-4 h-4 text-gray-400 mx-auto mb-3" />
                <div className="text-2xl font-bold text-black">{metricas.calories}</div>
                <div className="text-sm text-gray-500">Cal</div>
              </div>

              {/* Miles */}
              <div className="text-center">
                <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center mx-auto mb-3">
                  <div className="w-4 h-4 bg-white rounded-full"></div>
                </div>
                <MoreHorizontal className="w-4 h-4 text-gray-400 mx-auto mb-3" />
                <div className="text-2xl font-bold text-black">{metricas.miles}</div>
                <div className="text-sm text-gray-500">Miles</div>
              </div>

              {/* Moves */}
              <div className="text-center">
                <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Heart className="w-6 h-6 text-white fill-white" />
                </div>
                <MoreHorizontal className="w-4 h-4 text-gray-400 mx-auto mb-3" />
                <div className="text-2xl font-bold text-black">{metricas.moves}</div>
                <div className="text-sm text-gray-500">Move</div>
              </div>
            </div>
          </div>

          {/* Fila con Today y Your Goal */}
          <div className="bg-gray-50 px-4 py-6">
            <div className="grid grid-cols-2 gap-4">
              {/* Today Section - fondo negro */}
              <div className="bg-black rounded-3xl p-5 text-white">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M20 6h-2V4c0-1.11-.89-2-2-2s-2 .89-2 2v2H10V4c0-1.11-.89-2-2-2S6 2.89 6 4v2H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5 3c.56 0 1 .44 1 1s-.44 1-1 1-1-.44-1-1 .44-1 1-1zm-5 0c.56 0 1 .44 1 1s-.44 1-1 1-1-.44-1-1 .44-1 1-1z"/>
                    </svg>
                  </div>
                  <div>
                    <div className="text-xs text-gray-400">Last sleep</div>
                    <div className="font-semibold text-white text-base">Today</div>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-bold text-white">9h 1m</div>
                    <div className="text-gray-400 text-sm">Asleep</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-white" />
                </div>
              </div>

              {/* Your Goal Section - fondo blanco */}
              <div className="bg-white rounded-3xl p-5 shadow-sm">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
                    <Target className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Your goal</div>
                    <div className="font-semibold text-black text-base">Today</div>
                  </div>
                </div>
                <div className="mb-4">
                  <div className="text-base font-semibold text-black">3/7 <span className="text-xs text-gray-500 font-normal">Achieved</span></div>
                </div>
                
                {/* Weekly Calendar */}
                <div className="flex justify-between items-center">
                  <div className="text-center">
                    <div className="text-xs text-gray-400 mb-2">F</div>
                    <div className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-medium">18</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-gray-400 mb-2">S</div>
                    <div className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-medium">19</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-gray-400 mb-2">S</div>
                    <div className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-medium">20</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-gray-400 mb-2">M</div>
                    <div className="w-6 h-6 rounded-full bg-purple-500 text-white flex items-center justify-center text-xs font-medium">21</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-gray-400 mb-2">T</div>
                    <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-400 flex items-center justify-center text-xs font-medium">22</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-gray-400 mb-2">W</div>
                    <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-400 flex items-center justify-center text-xs font-medium">23</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-gray-400 mb-2">T</div>
                    <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-400 flex items-center justify-center text-xs font-medium">24</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sección final */}
          <div className="bg-gray-50 px-4 py-6">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
                <Target className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="font-semibold text-black text-lg">You hit your weekly target!</div>
                <div className="text-gray-500 text-base">Sep 3-9</div>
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