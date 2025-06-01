import { Button } from "@/components/ui/button";
import { Trophy, Flame, Calendar, Play } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

interface DailyMotivationProps {
  user: User;
  onStartWorkout: () => void;
}

// Función para obtener el saludo según la hora del día
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 18) return "Buenas tardes";
  return "Buenas noches";
};

// Función para obtener el primer nombre
const getFirstName = (fullName: string) => {
  return fullName.split(' ')[0];
};

export default function DailyMotivation({ user, onStartWorkout }: DailyMotivationProps) {
  const { data: stats } = useQuery<any>({
    queryKey: ["/api/dashboard/stats", user.id],
  });

  const { data: rutinasAsignadas } = useQuery<any[]>({
    queryKey: ["/api/rutinas/usuario", user.id],
  });

  const getProgressMessage = () => {
    if (!rutinasAsignadas || rutinasAsignadas.length === 0) {
      return `¡Bienvenido, ${user.nombre.split(' ')[0]}!`;
    }

    if (!stats || stats.entrenamientosCompletados === 0) {
      return `Es hora de comenzar, ${user.nombre.split(' ')[0]}!`;
    }

    return `¡Excelente progreso, ${user.nombre.split(' ')[0]}!`;
  };

  const getProgressDetails = () => {
    if (!rutinasAsignadas || rutinasAsignadas.length === 0) {
      return "Tu entrenador aún no te ha asignado rutinas. ¡Pronto comenzarás tu viaje fitness!";
    }

    if (!stats || stats.entrenamientosCompletados === 0) {
      return "Tienes rutinas asignadas. ¡Es momento de comenzar!";
    }

    return `Has completado ${stats.entrenamientosCompletados} de ${stats.entrenamientosAsignados} entrenamientos esta semana`;
  };

  const hasAssignedWorkouts = rutinasAsignadas && rutinasAsignadas.length > 0;

  return (
    <section className="px-6 py-4">
      {/* Daily Task Card */}
      <div className="bg-gray-800 rounded-3xl p-6 mb-6 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-white text-lg font-bold mb-1">Daily Task</h2>
              <div className="flex items-center space-x-2">
                <span className="bg-blue-600 text-white text-xs px-3 py-1 rounded-full font-medium">
                  Strength
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-white text-3xl font-bold">75%</div>
              <div className="w-16 h-2 bg-gray-700 rounded-full">
                <div className="w-3/4 h-full bg-yellow-500 rounded-full"></div>
              </div>
            </div>
          </div>
          
          <h3 className="text-white text-xl font-bold mb-2">Back Exercise</h3>
          <div className="flex items-center space-x-4 text-gray-400 text-sm mb-4">
            <span>⏱ 1:30 Hr</span>
            <span>🔥 60 Kcal</span>
            <span>💪 15 Reps</span>
          </div>
          
          <Button 
            className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 rounded-full px-6 py-2 font-semibold"
            onClick={onStartWorkout}
            disabled={!hasAssignedWorkouts}
          >
            <Play className="w-4 h-4 mr-2" />
            {hasAssignedWorkouts ? "Start" : "No workout"}
          </Button>
        </div>
        
        {/* Background image placeholder */}
        <div className="absolute right-0 top-0 w-40 h-full opacity-30">
          <div className="w-full h-full bg-gradient-to-l from-gray-600 to-transparent rounded-r-3xl"></div>
        </div>
      </div>

      {/* Today Plan Section */}
      <div>
        <h3 className="text-white text-lg font-bold mb-4">Today Plan</h3>
        <div className="bg-gray-800 rounded-2xl p-4">
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-sm text-gray-400">Today Target 5 Goals</span>
          </div>
          
          <div className="mb-4">
            <h4 className="text-white font-semibold mb-2">Body Power Workout</h4>
            <div className="text-right mb-2">
              <span className="text-white text-2xl font-bold">75%</span>
            </div>
            <div className="w-full h-2 bg-gray-700 rounded-full">
              <div className="w-3/4 h-full bg-yellow-500 rounded-full"></div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-gray-400">Time</span>
              <span className="text-white font-semibold">1:30 Hr</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              <span className="text-gray-400">Calories Burns</span>
              <span className="text-white font-semibold">1,250 Kcal</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}