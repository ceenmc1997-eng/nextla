
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Utensils, Flame, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";

interface NutritionPlanProps {
  userId: number;
}

export default function NutritionPlan({ userId }: NutritionPlanProps) {
  const { data: dietas, isLoading } = useQuery({
    queryKey: ["/api/dietas/usuario", userId],
    queryFn: () => apiRequest(`/api/dietas/usuario/${userId}`),
    enabled: !!userId
  });

  if (isLoading) {
    return (
      <section className="px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-3 gap-4 mb-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="text-center">
                  <Skeleton className="w-12 h-12 rounded-full mx-auto mb-2" />
                  <Skeleton className="h-3 w-16 mb-1 mx-auto" />
                  <Skeleton className="h-4 w-12 mx-auto" />
                </div>
              ))}
            </div>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  const dietaActiva = dietas && Array.isArray(dietas) && dietas.length > 0 ? dietas.find((d: any) => d.activa) || dietas[0] : null;

  // Datos simulados de progreso diario (en una implementación real vendría del backend)
  const nutritionStats = {
    consumed: 1234,
    burned: 567,
    remaining: 433,
    target: dietaActiva?.dieta?.objetivoCaloriasdiarias || 2000
  };

  const meals = [
    { name: "Desayuno", status: "completed", color: "text-accent" },
    { name: "Almuerzo", status: "pending", color: "text-primary" },
    { name: "Merienda", status: "skipped", color: "text-muted-foreground" },
    { name: "Cena", status: "scheduled", color: "text-muted-foreground" }
  ];

  const getMealStatus = (status: string) => {
    switch (status) {
      case "completed":
        return { text: "Completado", color: "text-accent", action: null };
      case "pending":
        return { text: "Registrar", color: "text-primary", action: true };
      case "scheduled":
        return { text: "Pendiente", color: "text-muted-foreground", action: null };
      default:
        return { text: "Pendiente", color: "text-muted-foreground", action: null };
    }
  };

  if (!dietaActiva) {
    return (
      <section className="px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-foreground">Plan Nutricional</h3>
        </div>
        <Card>
          <CardContent className="p-8 text-center">
            <Utensils className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h4 className="font-semibold mb-2">No tienes plan nutricional</h4>
            <p className="text-sm text-muted-foreground mb-4">
              Tu entrenador aún no te ha asignado un plan nutricional
            </p>
            <Button variant="outline">
              Solicitar plan nutricional
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-foreground">Plan Nutricional de Hoy</h3>
        <Button variant="ghost" size="sm" className="text-primary text-sm font-medium">
          Ver completo <ArrowRight className="ml-1 w-3 h-3" />
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <div className="w-12 h-12 gradient-accent rounded-full flex items-center justify-center mx-auto mb-2">
                <Utensils className="text-white text-sm" />
              </div>
              <p className="text-xs text-muted-foreground mb-1">Consumidas</p>
              <p className="text-sm font-bold text-foreground">{nutritionStats.consumed}</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-r from-secondary to-secondary/80 rounded-full flex items-center justify-center mx-auto mb-2">
                <Flame className="text-white text-sm" />
              </div>
              <p className="text-xs text-muted-foreground mb-1">Quemadas</p>
              <p className="text-sm font-bold text-foreground">{nutritionStats.burned}</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-r from-primary to-primary/80 rounded-full flex items-center justify-center mx-auto mb-2">
                <Target className="text-white text-sm" />
              </div>
              <p className="text-xs text-muted-foreground mb-1">Restantes</p>
              <p className="text-sm font-bold text-foreground">{nutritionStats.remaining}</p>
            </div>
          </div>

          <div className="space-y-3">
            {meals.map((meal, index) => {
              const status = getMealStatus(meal.status);
              return (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{meal.name}</span>
                  {status.action ? (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-xs text-primary font-medium hover:bg-primary/10"
                    >
                      {status.text}
                    </Button>
                  ) : (
                    <span className={`text-xs ${status.color}`}>{status.text}</span>
                  )}
                </div>
              );
            })}
          </div>

          {dietaActiva.dieta && (
            <div className="mt-4 pt-4 border-t border-border">
              <h4 className="text-sm font-semibold text-foreground mb-2">
                Plan: {dietaActiva.dieta.nombre}
              </h4>
              <p className="text-xs text-muted-foreground">
                Objetivo: {dietaActiva.dieta.objetivoCaloriasdiarias} calorías diarias
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
