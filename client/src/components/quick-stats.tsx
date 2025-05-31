import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Flame, Clock, Weight, Trophy } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface QuickStatsProps {
  userId: number;
}

export default function QuickStats({ userId }: QuickStatsProps) {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats", userId],
    enabled: !!userId
  });

  const { data: progreso } = useQuery({
    queryKey: ["/api/progreso", userId],
    enabled: !!userId
  });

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

  const statsData = [
    {
      icon: Flame,
      label: "Calorías quemadas",
      value: stats?.caloriasQuemadas || "2,350",
      change: "+5%",
      changeType: "positive" as const,
      gradient: "from-secondary-500 to-secondary-600"
    },
    {
      icon: Clock,
      label: "Tiempo activo",
      value: stats?.tiempoActivo || "4h 25m",
      change: "+12 min",
      changeType: "positive" as const,
      gradient: "from-primary-500 to-primary-600"
    },
    {
      icon: Weight,
      label: "Peso actual",
      value: currentWeight ? `${currentWeight} kg` : "68.2 kg",
      change: weightChange ? `${weightChange > 0 ? '+' : ''}${weightChange}kg` : "-0.8kg",
      changeType: weightChange && parseFloat(weightChange) < 0 ? "positive" as const : "negative" as const,
      gradient: "from-accent-500 to-accent-600"
    },
    {
      icon: Trophy,
      label: "Entrenamientos",
      value: `${stats?.rutinasCompletadas || 18}/${stats?.totalRutinas || 20}`,
      change: "+2",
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
                  <div className={`w-10 h-10 bg-gradient-to-r ${stat.gradient} rounded-lg flex items-center justify-center`}>
                    <Icon className="w-4 h-4 text-white" />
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
