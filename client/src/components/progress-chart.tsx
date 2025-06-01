import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Line } from "react-chartjs-2";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, TrendingDown, TrendingUp } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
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
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    peso: "",
    porcentajeGrasa: "",
    masa_muscular: "",
    brazo: "",
    pecho: "",
    cintura: "",
    cadera: "",
    muslo: "",
    notas: "",
    fecha: new Date().toISOString().split('T')[0]
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: progreso, isLoading } = useQuery({
    queryKey: ["/api/progreso", userId],
    enabled: !!userId
  });

  const addProgressMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/progreso", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso", userId] });
      setIsDialogOpen(false);
      setFormData({
        peso: "",
        porcentajeGrasa: "",
        masa_muscular: "",
        brazo: "",
        pecho: "",
        cintura: "",
        cadera: "",
        muslo: "",
        notas: "",
        fecha: new Date().toISOString().split('T')[0]
      });
      toast({
        title: "Progreso agregado",
        description: "Tu progreso ha sido registrado exitosamente."
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo agregar el progreso. Inténtalo de nuevo.",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.peso) {
      toast({
        title: "Error",
        description: "El peso es obligatorio.",
        variant: "destructive"
      });
      return;
    }

    const medidas = {
      brazo: formData.brazo || null,
      pecho: formData.pecho || null,
      cintura: formData.cintura || null,
      cadera: formData.cadera || null,
      muslo: formData.muslo || null
    };

    addProgressMutation.mutate({
      usuarioId: userId,
      peso: formData.peso,
      porcentajeGrasa: formData.porcentajeGrasa || null,
      masa_muscular: formData.masa_muscular || null,
      medidas: medidas,
      notas: formData.notas || null,
      fecha: formData.fecha
    });
  };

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
    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) {
      // Sin datos reales - mostrar mensaje
      return {
        labels: ['Sin datos'],
        datasets: [{
          label: 'Peso (kg)',
          data: [0],
          borderColor: 'hsl(var(--muted-foreground))',
          backgroundColor: 'hsla(var(--muted-foreground), 0.1)',
          borderWidth: 2,
          fill: false,
          tension: 0.4,
          pointBackgroundColor: 'hsl(var(--muted-foreground))',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 4
        }]
      };
    }

    // Ordenar progreso por fecha y tomar los últimos registros
    const sortedProgreso = [...progreso]
      .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
      .slice(-10); // Mostrar hasta 10 registros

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
  const hasData = progreso && Array.isArray(progreso) && progreso.length > 0;

  // Calcular estadísticas reales
  const getWeightStats = () => {
    if (!hasData) {
      return { initial: 0, current: 0, change: 0, trend: null };
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const initialWeight = parseFloat(sortedProgreso[0].peso || '0');
    const currentWeight = parseFloat(sortedProgreso[sortedProgreso.length - 1].peso || '0');
    const change = currentWeight - initialWeight;
    const trend = change > 0 ? 'up' : change < 0 ? 'down' : 'stable';

    return { initial: initialWeight, current: currentWeight, change, trend };
  };

  const stats = getWeightStats();

  return (
    <section className="px-4 py-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-foreground">Progreso de Peso</h3>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Agregar progreso
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Registrar progreso</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="fecha" className="text-sm font-medium">Fecha</Label>
                      <Input
                        id="fecha"
                        type="date"
                        value={formData.fecha}
                        onChange={(e) => setFormData({...formData, fecha: e.target.value})}
                        required
                        className="mt-1"
                      />
                    </div>
                  </div>
                  
                  
                  <div className="space-y-6">
                    {/* Peso - Campo destacado */}
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-100">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <h4 className="font-medium text-blue-900">Peso actual</h4>
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">Requerido</span>
                      </div>
                      <div className="relative">
                        <Input
                          id="peso"
                          type="number"
                          step="0.1"
                          placeholder="70.5"
                          value={formData.peso}
                          onChange={(e) => setFormData({...formData, peso: e.target.value})}
                          required
                          className="h-12 text-lg font-medium bg-white/80 border-0 shadow-sm rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all duration-200"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-500">kg</span>
                      </div>
                    </div>

                    {/* Medidas corporales */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                        <h4 className="font-medium text-gray-800">Medidas corporales</h4>
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">Opcional</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="group">
                          <Label htmlFor="cintura" className="text-sm font-medium text-gray-700 mb-2 block">
                            Cintura
                          </Label>
                          <div className="relative">
                            <Input
                              id="cintura"
                              type="number"
                              step="0.1"
                              placeholder="85.0"
                              value={formData.cintura}
                              onChange={(e) => setFormData({...formData, cintura: e.target.value})}
                              className="h-11 bg-gray-50 border-0 rounded-lg focus:bg-white focus:ring-2 focus:ring-gray-400 transition-all duration-200 group-hover:bg-white"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">cm</span>
                          </div>
                        </div>

                        <div className="group">
                          <Label htmlFor="brazo" className="text-sm font-medium text-gray-700 mb-2 block">
                            Brazo
                          </Label>
                          <div className="relative">
                            <Input
                              id="brazo"
                              type="number"
                              step="0.1"
                              placeholder="32.0"
                              value={formData.brazo}
                              onChange={(e) => setFormData({...formData, brazo: e.target.value})}
                              className="h-11 bg-gray-50 border-0 rounded-lg focus:bg-white focus:ring-2 focus:ring-gray-400 transition-all duration-200 group-hover:bg-white"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">cm</span>
                          </div>
                        </div>

                        <div className="group">
                          <Label htmlFor="muslo" className="text-sm font-medium text-gray-700 mb-2 block">
                            Muslo
                          </Label>
                          <div className="relative">
                            <Input
                              id="muslo"
                              type="number"
                              step="0.1"
                              placeholder="58.0"
                              value={formData.muslo}
                              onChange={(e) => setFormData({...formData, muslo: e.target.value})}
                              className="h-11 bg-gray-50 border-0 rounded-lg focus:bg-white focus:ring-2 focus:ring-gray-400 transition-all duration-200 group-hover:bg-white"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">cm</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <details className="group">
                    <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground flex items-center gap-2">
                      Medidas adicionales
                      <span className="text-xs group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div className="mt-3 space-y-3 pl-2 border-l-2 border-muted">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="pecho" className="text-xs">Pecho</Label>
                          <Input
                            id="pecho"
                            type="number"
                            step="0.1"
                            placeholder="cm"
                            value={formData.pecho}
                            onChange={(e) => setFormData({...formData, pecho: e.target.value})}
                            className="mt-1 text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="cadera" className="text-xs">Cadera</Label>
                          <Input
                            id="cadera"
                            type="number"
                            step="0.1"
                            placeholder="cm"
                            value={formData.cadera}
                            onChange={(e) => setFormData({...formData, cadera: e.target.value})}
                            className="mt-1 text-sm"
                          />
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <strong>Composición corporal</strong> (solo con equipo especializado)
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="porcentajeGrasa" className="text-xs">% Grasa</Label>
                          <Input
                            id="porcentajeGrasa"
                            type="number"
                            step="0.1"
                            placeholder="%"
                            value={formData.porcentajeGrasa}
                            onChange={(e) => setFormData({...formData, porcentajeGrasa: e.target.value})}
                            className="mt-1 text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="masa_muscular" className="text-xs">Masa muscular</Label>
                          <Input
                            id="masa_muscular"
                            type="number"
                            step="0.1"
                            placeholder="kg"
                            value={formData.masa_muscular}
                            onChange={(e) => setFormData({...formData, masa_muscular: e.target.value})}
                            className="mt-1 text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  </details>
                  <div>
                    <Label htmlFor="notas">Notas</Label>
                    <Textarea
                      id="notas"
                      placeholder="¿Cómo te sientes? ¿Algo que destacar?"
                      value={formData.notas}
                      onChange={(e) => setFormData({...formData, notas: e.target.value})}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={addProgressMutation.isPending}>
                      {addProgressMutation.isPending ? "Guardando..." : "Guardar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {!hasData ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">
                Aún no has registrado tu progreso. ¡Comienza a hacer seguimiento de tus resultados!
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Registrar primer progreso
              </Button>
            </div>
          ) : (
            <>
              <div className="h-48 mb-4">
                <Line data={chartData} options={chartOptions} />
              </div>

              <div className="flex items-center justify-between text-sm">
                <div className="text-center">
                  <p className="text-muted-foreground mb-1">Inicial</p>
                  <p className="font-bold text-foreground">{stats.initial} kg</p>
                </div>
                <div className="text-center">
                  <p className="text-muted-foreground mb-1">Actual</p>
                  <div className="flex items-center justify-center gap-1">
                    <p className="font-bold text-foreground">{stats.current} kg</p>
                    {stats.trend === 'down' && <TrendingDown className="w-4 h-4 text-green-500" />}
                    {stats.trend === 'up' && <TrendingUp className="w-4 h-4 text-red-500" />}
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-muted-foreground mb-1">Cambio</p>
                  <p className={`font-bold ${stats.change > 0 ? 'text-red-500' : stats.change < 0 ? 'text-green-500' : 'text-muted-foreground'}`}>
                    {stats.change > 0 ? '+' : ''}{stats.change.toFixed(1)} kg
                  </p>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}