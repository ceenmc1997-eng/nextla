import { Button } from "@/components/ui/button";
import { Trophy, Flame } from "lucide-react";
import type { User } from "@shared/schema";

interface DailyMotivationProps {
  user: User;
  onStartWorkout: () => void;
}

export default function DailyMotivation({ user, onStartWorkout }: DailyMotivationProps) {
  return (
    <section className="px-4 py-4">
      <div className="gradient-primary rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-xl font-bold mb-2">¡Excelente progreso!</h2>
          <p className="text-sm opacity-90 mb-4">
            Has completado 4 de 5 entrenamientos esta semana
          </p>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                <Flame className="text-yellow-300 text-lg" />
              </div>
              <div>
                <p className="text-sm opacity-90">Racha actual</p>
                <p className="text-lg font-bold">12 días</p>
              </div>
            </div>
            <Button 
              className="bg-white bg-opacity-20 text-white border-white border-opacity-30 hover:bg-white hover:bg-opacity-30"
              variant="outline"
              onClick={onStartWorkout}
            >
              ¡Entrenar ahora!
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
