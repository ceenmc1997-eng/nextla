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
    <section className="px-4 py-4">
      <div className="gradient-primary rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-xl font-bold mb-2">{getProgressMessage()}</h2>
          <p className="text-sm opacity-90 mb-4">
            {getProgressDetails()}
          </p>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                <Flame className="text-yellow-300 text-lg" />
              </div>
              <div>
                <p className="text-sm opacity-90">Racha actual</p>
                <p className="text-lg font-bold">{stats?.rachaActual || 0} días</p>
              </div>
            </div>
            <Button 
              className="bg-white bg-opacity-20 text-white border-white border-opacity-30 hover:bg-white hover:bg-opacity-30"
              variant="outline"
              onClick={onStartWorkout}
              disabled={!hasAssignedWorkouts}
            >
              {hasAssignedWorkouts ? "¡Entrenar ahora!" : "Sin rutinas asignadas"}
            </Button>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
          <Trophy className="w-full h-full" />
        </div>
      </div>
    </section>
  );
}