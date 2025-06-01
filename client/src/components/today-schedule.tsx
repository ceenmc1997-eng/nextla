import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dumbbell, Apple, ArrowRight, Calendar } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface TodayScheduleProps {
  userId: number;
  onStartWorkout: () => void;
}

export default function TodaySchedule({ userId, onStartWorkout }: TodayScheduleProps) {
  const today = new Date().toISOString().split('T')[0];

  const { data: eventos, isLoading } = useQuery({
    queryKey: ["/api/calendario", userId, { fecha: today }],
    enabled: !!userId
  });

  const { data: rutinas, isLoading: isLoadingRutinas, error: errorRutinas } = useQuery({
    queryKey: ["/api/rutinas/usuario", userId],
    enabled: !!userId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  });

  const { data: dietas, isLoading: isLoadingDietas, error: errorDietas } = useQuery({
    queryKey: ["/api/dietas/usuario", userId],
    enabled: !!userId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  });

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('es-ES', {
      day: 'numeric',
      month: 'long'
    }).format(date);
  };

  if (isLoading) {
    return (
      <section className="px-4 py-2">
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 py-2">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-foreground">
          Hoy, {formatDate(new Date())}
        </h3>
        <Button variant="ghost" size="sm" className="text-primary text-sm font-medium">
          Ver calendario <ArrowRight className="ml-1 w-3 h-3" />
        </Button>
      </div>

      <div className="space-y-3">
        {/* Entrenamiento programado */}
        {rutinas && rutinas.length > 0 && (
          <Card className="hover-lift">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 gradient-primary rounded-lg flex items-center justify-center">
                    <Dumbbell className="text-white text-sm" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">
                      {rutinas[0]?.rutina?.nombre || "Entrenamiento de Fuerza"}
                    </h4>
                    <p className="text-sm text-muted-foreground">09:00 AM • 45 min</p>
                  </div>
                </div>
                <Button 
                  className="gradient-primary text-white"
                  size="sm"
                  onClick={onStartWorkout}
                >
                  Comenzar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Plan nutricional */}
        {dietas && dietas.length > 0 && (
          <Card className="hover-lift">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 gradient-accent rounded-lg flex items-center justify-center">
                    <Apple className="text-white text-sm" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">Plan Nutricional</h4>
                    <p className="text-sm text-muted-foreground">Comidas programadas para hoy</p>
                  </div>
                </div>
                <Button 
                  variant="outline"
                  size="sm"
                  className="border-border text-foreground"
                >
                  Ver plan
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Si no hay eventos programados */}
        {(!rutinas || rutinas.length === 0) && (!dietas || dietas.length === 0) && (
          <Card>
            <CardContent className="p-8 text-center">
              <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h4 className="font-semibold mb-2">No hay actividades programadas</h4>
              <p className="text-sm text-muted-foreground mb-4">
                Tu entrenador aún no te ha asignado rutinas para hoy
              </p>
              <Button variant="outline">
                Ver rutinas disponibles
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
}