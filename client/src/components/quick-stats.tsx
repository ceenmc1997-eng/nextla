import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Flame, Clock, Weight, Trophy } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useWebSocket } from "@/hooks/use-websocket";
import { useEffect } from "react";

interface QuickStatsProps {
  userId: number;
}

export default function QuickStats({ userId }: QuickStatsProps) {
  const queryClient = useQueryClient();
  const { lastMessage } = useWebSocket(userId);

  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats", userId],
    enabled: !!userId,
    refetchInterval: 60000 // Actualizar cada 60 segundos como fallback
  });

  const { data: progreso } = useQuery({
    queryKey: [`/api/progreso/${userId}`],
    enabled: !!userId,
    refetchInterval: 60000 // Actualizar cada 60 segundos como fallback
  });

  // Escuchar mensajes WebSocket para actualizaciones en tiempo real
  useEffect(() => {
    if (lastMessage) {
      // Invalidar las queries cuando hay cambios relevantes
      if (lastMessage.type === "progress_updated" || 
          lastMessage.type === "stats_updated" ||
          lastMessage.type === "workout_completed") {
        queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats", userId] });
        queryClient.invalidateQueries({ queryKey: [`/api/progreso/${userId}`] });
      }
    }
  }, [lastMessage, queryClient, userId]);

  if (isLoading) {
    return (
      <section className="px-4 py-4">
        <Skeleton className="h-6 w-32 mb-4" />
        <div className="grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      </section>
    );
  }

  const currentWeight = progreso && progreso.length > 0 ? progreso[0].peso : null;
  const previousWeight = progreso && progreso.length > 1 ? progreso[1].peso : null;
  const weightChange = currentWeight && previousWeight 
    ? (parseFloat(currentWeight) - parseFloat(previousWeight)).toFixed(1)
    : null;

  const hasRealData = stats && Object.keys(stats).length > 0;

  const statsData = [
    {
      icon: Flame,
      label: "Calorías quemadas",
      value: stats?.caloriasQuemadas ? `${stats.caloriasQuemadas}` : "0",
      change: hasRealData ? "+5%" : "0%",
      changeType: "positive" as const,
      gradient: "from-secondary-500 to-secondary-600"
    },
    {
      icon: Clock,
      label: "Tiempo activo",
      value: stats?.tiempoActivo || "0h 0m",
      change: hasRealData ? "+12 min" : "0 min",
      changeType: "positive" as const,
      gradient: "from-primary-500 to-primary-600"
    },
    {
      icon: Weight,
      label: "Peso actual",
      value: currentWeight ? `${currentWeight} kg` : "Sin datos",
      change: weightChange ? `${weightChange > 0 ? '+' : ''}${weightChange}kg` : "0kg",
      changeType: weightChange && parseFloat(weightChange) < 0 ? "positive" as const : "neutral" as const,
      gradient: "from-accent-500 to-accent-600"
    },
    {
      icon: Trophy,
      label: "Entrenamientos",
      value: hasRealData ? `${stats?.rutinasCompletadas || 0}/${stats?.totalRutinas || 0}` : "0/0",
      change: hasRealData ? "+2" : "0",
      changeType: "positive" as const,
      gradient: "from-yellow-500 to-orange-500"
    }
  ];

  return (
    <section className="px-4 py-4">
      <h3 className="text-lg font-bold text-foreground mb-4">Progreso Semanal</h3>
      <div className="grid grid-cols-2 gap-4">
        {statsData.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} className="hover-lift">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shadow-md ${
                  stat.label === "Calorías quemadas" ? 'bg-gradient-to-r from-red-500 to-red-600' :
                  stat.label === "Tiempo activo" ? 'bg-gradient-to-r from-blue-500 to-blue-600' :
                  stat.label === "Peso actual" ? 'bg-gradient-to-r from-emerald-500 to-emerald-600' :
                  stat.label === "Entrenamientos" ? 'bg-gradient-to-r from-yellow-500 to-orange-500' :
                  'bg-gradient-to-r from-blue-500 to-blue-600'
                }`}>
                  <Icon className="w-5 h-5 text-white drop-shadow-sm" />
                  </div>
                  <span className={`text-xs font-medium ${
                    stat.changeType === 'positive' ? 'text-accent' : 'text-secondary'
                  }`}>
                    {stat.change}
                  </span>
                </div>
                <h4 className="text-sm text-muted-foreground mb-1">{stat.label}</h4>
                <p className="text-xl font-bold text-foreground">{stat.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}