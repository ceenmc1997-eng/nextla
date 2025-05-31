import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Flame, Dumbbell } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface MyWorkoutsProps {
  userId: number;
  onStartWorkout: () => void;
}

export default function MyWorkouts({ userId, onStartWorkout }: MyWorkoutsProps) {
  const { data: rutinasAsignadas, isLoading: loadingAsignadas } = useQuery({
    queryKey: ["/api/rutinas/usuario", userId],
    enabled: !!userId
  });

  const { data: rutinasPublicas, isLoading: loadingPublicas } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!userId
  });

  const isLoading = loadingAsignadas || loadingPublicas;

  const rutinas = [
    ...(rutinasAsignadas || []).map((ra: any) => ({ ...ra.rutina, asignada: true })),
    ...(rutinasPublicas || []).filter((rp: any) => 
      rp.esPublica && !rutinasAsignadas?.some((ra: any) => ra.rutinaId === rp.id)
    ).map((rp: any) => ({ ...rp, asignada: false }))
  ];

  if (isLoading) {
    return (
      <section className="px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <Card key={i}>
              <Skeleton className="w-full h-32" />
              <CardContent className="p-4">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2 mb-4" />
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-8 w-20" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  const getDifficultyColor = (dificultad: string) => {
    switch (dificultad) {
      case "principiante":
        return "bg-accent/10 text-accent";
      case "intermedio":
        return "bg-primary/10 text-primary";
      case "avanzado":
        return "bg-secondary/10 text-secondary";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getDifficultyLabel = (dificultad: string) => {
    switch (dificultad) {
      case "principiante":
        return "Principiante";
      case "intermedio":
        return "Intermedio";
      case "avanzado":
        return "Avanzado";
      default:
        return dificultad;
    }
  };

  return (
    <section className="px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-foreground">Mis Rutinas</h3>
        <Button variant="ghost" size="sm" className="text-primary text-sm font-medium">
          Ver todas <ArrowRight className="ml-1 w-3 h-3" />
        </Button>
      </div>

      {rutinas.length > 0 ? (
        <div className="space-y-4">
          {rutinas.slice(0, 3).map((rutina: any) => (
            <Card key={rutina.id} className="hover-lift overflow-hidden">
              <div className="relative">
                <img 
                  src={rutina.imagenUrl || "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200"} 
                  alt={rutina.nombre}
                  className="w-full h-32 object-cover"
                />
                {rutina.asignada && (
                  <div className="absolute top-2 left-2">
                    <Badge variant="secondary" className="bg-white/90 text-foreground">
                      Asignada
                    </Badge>
                  </div>
                )}
              </div>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-bold text-foreground mb-1">{rutina.nombre}</h4>
                    <p className="text-sm text-muted-foreground">
                      {rutina.ejercicios?.length || 8} ejercicios • {rutina.duracionTotal || 45} min
                    </p>
                  </div>
                  <Badge className={getDifficultyColor(rutina.dificultad)}>
                    {getDifficultyLabel(rutina.dificultad)}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                    <span className="flex items-center">
                      <Flame className="w-3 h-3 mr-1" />
                      {rutina.caloriasTotal || 320} cal
                    </span>
                    <span className="flex items-center">
                      <Dumbbell className="w-3 h-3 mr-1" />
                      Todo el cuerpo
                    </span>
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
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-8 text-center">
            <Dumbbell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h4 className="font-semibold mb-2">No tienes rutinas asignadas</h4>
            <p className="text-sm text-muted-foreground mb-4">
              Tu entrenador aún no te ha asignado rutinas personalizadas
            </p>
            <Button variant="outline">
              Explorar rutinas públicas
            </Button>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
