import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Target, TrendingUp, Calendar, CheckCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface NutritionStatsProps {
  userId: number;
  dietaAsignadaId: number;
  dieta: any;
  isActive: boolean;
}

export default function NutritionStats({ userId, dietaAsignadaId, dieta, isActive }: NutritionStatsProps) {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["/api/nutrition/stats", userId, dietaAsignadaId],
    queryFn: async () => {
      const response = await apiRequest(`/api/nutrition/stats/${userId}/${dietaAsignadaId}`);
      return response as {
        caloriasPorDia: number;
        proteinasPorDia: number;
        carbohidratosPorDia: number;
        grasasPorDia: number;
        porcentajeProgreso: number;
        comidasCompletadas: number;
        totalComidasPlan: number;
        diasConActividad: number;
      };
    },
    enabled: !!userId && !!dietaAsignadaId
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="text-center p-3 bg-white/20 rounded-lg backdrop-blur-sm">
            <Skeleton className="h-6 w-12 mx-auto mb-1" />
            <Skeleton className="h-4 w-16 mx-auto" />
          </div>
        ))}
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        <div className="text-center p-3 bg-white/20 rounded-lg backdrop-blur-sm">
          <div className="text-xl font-bold text-white mb-1">-</div>
          <div className="text-xs text-white/80">Cal/día</div>
        </div>
        <div className="text-center p-3 bg-white/20 rounded-lg backdrop-blur-sm">
          <div className="text-xl font-bold text-white mb-1">-</div>
          <div className="text-xs text-white/80">Proteínas</div>
        </div>
        <div className="text-center p-3 bg-white/20 rounded-lg backdrop-blur-sm">
          <div className="text-xl font-bold text-white mb-1">-</div>
          <div className="text-xs text-white/80">Carbos</div>
        </div>
        <div className="text-center p-3 bg-white/20 rounded-lg backdrop-blur-sm">
          <div className="text-xl font-bold text-white mb-1">-</div>
          <div className="text-xs text-white/80">Grasas</div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      {/* Estadísticas principales */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="text-center p-3 bg-white/20 rounded-lg backdrop-blur-sm">
          <div className="text-xl font-bold text-white mb-1">{stats.caloriasPorDia}</div>
          <div className="text-xs text-white/80">Cal/día</div>
        </div>
        <div className="text-center p-3 bg-white/20 rounded-lg backdrop-blur-sm">
          <div className="text-xl font-bold text-white mb-1">{stats.proteinasPorDia}g</div>
          <div className="text-xs text-white/80">Proteínas</div>
        </div>
        <div className="text-center p-3 bg-white/20 rounded-lg backdrop-blur-sm">
          <div className="text-xl font-bold text-white mb-1">{stats.carbohidratosPorDia}g</div>
          <div className="text-xs text-white/80">Carbos</div>
        </div>
        <div className="text-center p-3 bg-white/20 rounded-lg backdrop-blur-sm">
          <div className="text-xl font-bold text-white mb-1">{stats.grasasPorDia}g</div>
          <div className="text-xs text-white/80">Grasas</div>
        </div>
      </div>

      {/* Progreso y estadísticas adicionales */}
      <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-white">Progreso del Plan</span>
          <Badge variant="outline" className="text-white border-white/30 bg-white/10">
            {stats.porcentajeProgreso}%
          </Badge>
        </div>
        <Progress 
          value={stats.porcentajeProgreso} 
          className="h-2 bg-white/20"
        />
        <div className="flex items-center justify-between mt-3 text-xs text-white/80">
          <span className="flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            {stats.comidasCompletadas} comidas registradas
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {stats.diasConActividad} días activos
          </span>
        </div>
      </div>
    </div>
  );
}