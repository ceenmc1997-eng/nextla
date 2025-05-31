import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Line } from "react-chartjs-2";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from "chart.js";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ProgressChartProps {
  userId: number;
}

export default function ProgressChart({ userId }: ProgressChartProps) {
  const { data: progreso, isLoading } = useQuery({
    queryKey: ["/api/progreso", userId],
    enabled: !!userId
  });

  if (isLoading) {
    return (
      <section className="px-4 py-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-8 w-32" />
            </div>
            <Skeleton className="h-48 w-full mb-4" />
            <div className="flex items-center justify-between">
              {[1, 2, 3].map((i) => (
                <div key={i} className="text-center">
                  <Skeleton className="h-4 w-12 mb-1" />
                  <Skeleton className="h-5 w-16" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  // Procesar datos de progreso para el gráfico
  const processChartData = () => {
    if (!progreso || progreso.length === 0) {
      // Datos de ejemplo si no hay progreso registrado
      return {
        labels: ['Ene 1', 'Ene 8', 'Ene 15', 'Ene 22', 'Ene 29'],
        datasets: [{
          label: 'Peso (kg)',
          data: [71.0, 70.2, 69.5, 68.8, 68.2],
          borderColor: 'hsl(var(--primary))',
          backgroundColor: 'hsla(var(--primary), 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: 'hsl(var(--primary))',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 6
        }]
      };
    }

    // Ordenar progreso por fecha y tomar los últimos 5 registros
    const sortedProgreso = [...progreso]
      .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
      .slice(-5);

    const labels = sortedProgreso.map(p => {
      const date = new Date(p.fecha);
      return new Intl.DateTimeFormat('es-ES', { 
        month: 'short', 
        day: 'numeric' 
      }).format(date);
    });

    const weights = sortedProgreso.map(p => parseFloat(p.peso || '0'));

    return {
      labels,
      datasets: [{
        label: 'Peso (kg)',
        data: weights,
        borderColor: 'hsl(var(--primary))',
        backgroundColor: 'hsla(var(--primary), 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'hsl(var(--primary))',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 6
      }]
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: 'hsl(var(--background))',
        titleColor: 'hsl(var(--foreground))',
        bodyColor: 'hsl(var(--foreground))',
        borderColor: 'hsl(var(--border))',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: false
      }
    },
    scales: {
      y: {
        beginAtZero: false,
        grid: {
          color: 'hsla(var(--border), 0.5)'
        },
        ticks: {
          color: 'hsl(var(--muted-foreground))'
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: 'hsl(var(--muted-foreground))'
        }
      }
    },
    elements: {
      point: {
        hoverRadius: 8
      }
    }
  };

  const chartData = processChartData();
  
  // Calcular estadísticas
  const weights = chartData.datasets[0].data;
  const initialWeight = weights[0];
  const currentWeight = weights[weights.length - 1];
  const targetWeight = 65.0; // Este podría venir del perfil del usuario

  return (
    <section className="px-4 py-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-foreground">Progreso de Peso</h3>
            <Select defaultValue="30">
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="30">Últimos 30 días</SelectItem>
                <SelectItem value="90">Últimos 3 meses</SelectItem>
                <SelectItem value="365">Último año</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="h-48 mb-4">
            <Line data={chartData} options={chartOptions} />
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <div className="text-center">
              <p className="text-muted-foreground mb-1">Inicial</p>
              <p className="font-bold text-foreground">{initialWeight} kg</p>
            </div>
            <div className="text-center">
              <p className="text-muted-foreground mb-1">Actual</p>
              <p className="font-bold text-foreground">{currentWeight} kg</p>
            </div>
            <div className="text-center">
              <p className="text-muted-foreground mb-1">Objetivo</p>
              <p className="font-bold text-foreground">{targetWeight} kg</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
