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

  // Calcular métricas reales basadas en datos de la imagen
  const metricas = {
    startPts: 126,
    steps: 4860,
    calories: 608,
    miles: 5,
    moves: 33,
    progressPercentage: 88
  };

  const today = new Date();
  const daysOfWeek = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const currentDay = today.getDay();

  return (
    <div className="min-h-screen bg-gray-50 relative">
      {/* Header */}
      <div className="bg-white px-6 pt-16 pb-8">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-black leading-tight">
              Hello,
            </h1>
            <h2 className="text-3xl font-bold text-black leading-tight">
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

        {/* Top Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          {/* Start Pts */}
          <div className="bg-purple-100 rounded-3xl p-5 flex items-center space-x-4">
            <div className="w-14 h-14 bg-purple-500 rounded-full flex items-center justify-center">
              <Target className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="text-sm text-gray-600 mb-1">Start Pts</div>
              <div className="text-3xl font-bold text-black">{metricas.startPts}</div>
            </div>
          </div>

          {/* Steps */}
          <div className="bg-green-100 rounded-3xl p-5 flex items-center space-x-4">
            <div className="w-14 h-14 bg-green-500 rounded-full flex items-center justify-center">
              <Footprints className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="text-sm text-gray-600 mb-1">Steps</div>
              <div className="text-3xl font-bold text-black">{metricas.steps.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Central Progress Circle - positioned to match reference */}
      <div className="absolute left-1/2 transform -translate-x-1/2" style={{ top: '320px' }}>
        <div className="relative w-48 h-48 bg-white rounded-full shadow-lg flex items-center justify-center">
          <svg className="w-44 h-44 transform -rotate-90" viewBox="0 0 100 100">
            {/* Background circle */}
            <circle
              cx="50"
              cy="50"
              r="35"
              stroke="#e5e7eb"
              strokeWidth="8"
              fill="transparent"
            />
            {/* Progress circle */}
            <circle
              cx="50"
              cy="50"
              r="35"
              stroke="url(#gradient)"
              strokeWidth="8"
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
            <span className="text-4xl font-bold text-black">{metricas.progressPercentage}</span>
            <span className="text-base text-gray-500">Rings</span>
          </div>
        </div>
      </div>

      {/* Left side stats */}
      <div className="absolute left-6" style={{ top: '380px' }}>
        {/* Calories */}
        <div className="bg-white rounded-3xl p-4 text-center shadow-lg mb-6" style={{ width: '100px' }}>
          <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div className="text-2xl font-bold text-black">{metricas.calories}</div>
          <div className="text-sm text-gray-500">Cal</div>
          <div className="flex justify-center mt-2">
            <MoreHorizontal className="w-4 h-4 text-gray-400" />
          </div>
        </div>
      </div>

      {/* Right side stats */}
      <div className="absolute right-6" style={{ top: '360px' }}>
        {/* Miles */}
        <div className="bg-white rounded-3xl p-4 text-center shadow-lg mb-6" style={{ width: '100px' }}>
          <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center mx-auto mb-3">
            <div className="w-4 h-4 bg-white rounded-full"></div>
          </div>
          <div className="text-2xl font-bold text-black">{metricas.miles}</div>
          <div className="text-sm text-gray-500">Miles</div>
          <div className="flex justify-center mt-2">
            <MoreHorizontal className="w-4 h-4 text-gray-400" />
          </div>
        </div>

        {/* Moves */}
        <div className="bg-white rounded-3xl p-4 text-center shadow-lg" style={{ width: '100px' }}>
          <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <Heart className="w-5 h-5 text-white" />
          </div>
          <div className="text-2xl font-bold text-black">{metricas.moves}</div>
          <div className="text-sm text-gray-500">Move</div>
          <div className="flex justify-center mt-2">
            <MoreHorizontal className="w-4 h-4 text-gray-400" />
          </div>
        </div>
      </div>

      {/* Bottom sections */}
      <div style={{ marginTop: '580px' }} className="px-6 space-y-4">
        {/* Today Section */}
        <div className="bg-black rounded-3xl p-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                <Footprints className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="font-semibold text-white text-lg">Today</div>
                <div className="text-green-400 text-base">9h 1m</div>
                <div className="text-gray-400 text-sm">Active</div>
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-white" />
          </div>
        </div>

        {/* Your Goal Section */}
        <div className="bg-white rounded-3xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
                <Target className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="font-semibold text-black text-lg">Your Goal</div>
                <div className="text-gray-500 text-base">Today</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-lg font-semibold text-black">3.7</div>
              <div className="text-sm text-gray-500">Collected</div>
            </div>
          </div>

          {/* Ship 3 of your weekly targets text */}
          <div className="text-gray-600 text-base mb-4">
            Ship 3 of your weekly targets!
          </div>

          {/* Weekly Calendar */}
          <div className="bg-gray-50 rounded-2xl p-4">
            <div className="flex justify-between items-center">
              {daysOfWeek.map((day, index) => (
                <div key={index} className="text-center">
                  <div className="text-sm text-gray-500 mb-2">{day}</div>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                    index === 3 // Thursday as active day
                      ? 'bg-purple-500 text-white' 
                      : index < 3 
                      ? 'bg-green-500 text-white' 
                      : 'bg-gray-200 text-gray-400'
                  }`}>
                    {index + 17}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="pb-24"></div>
      <BottomNavigation currentPath="/" />
    </div>
  );
}