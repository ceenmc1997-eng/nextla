import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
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
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-muted rounded w-1/3"></div>
              <div className="h-32 bg-muted rounded"></div>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  const processChartData = () => {
    if (!progreso || progreso.length === 0) {
      return {
        labels: [],
        datasets: []
      };
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const labels = sortedProgreso.map(p => new Date(p.fecha).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }));
    const pesos = sortedProgreso.map(p => parseFloat(p.peso || '0'));

    return {
      labels,
      datasets: [{
        label: 'Peso (kg)',
        data: pesos,
        borderColor: 'hsl(var(--primary))',
        backgroundColor: 'hsla(var(--primary), 0.1)',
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
              <DialogContent className="w-[90vw] max-w-lg mx-auto max-h-[85vh] overflow-y-auto rounded-xl">
                <DialogHeader className="pb-4">
                  <DialogTitle className="text-lg font-bold text-center">Registrar progreso</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="fecha" className="text-sm font-medium flex items-center space-x-2">
                        <span>Fecha</span>
                      </Label>
                      <Input
                        id="fecha"
                        type="date"
                        value={formData.fecha}
                        onChange={(e) => setFormData({...formData, fecha: e.target.value})}
                        required
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label htmlFor="peso" className="text-sm font-medium flex items-center space-x-2">
                        <span>Peso (kg) *</span>
                      </Label>
                      <Input
                        id="peso"
                        type="number"
                        step="0.1"
                        placeholder="Ej: 70.5"
                        value={formData.peso}
                        onChange={(e) => setFormData({...formData, peso: e.target.value})}
                        required
                        className="mt-2"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-semibold mb-3">Medidas corporales (opcionales)</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="cintura" className="text-sm font-medium">Cintura (cm)</Label>
                          <Input
                            id="cintura"
                            type="number"
                            step="0.1"
                            placeholder="Ej: 85"
                            value={formData.cintura}
                            onChange={(e) => setFormData({...formData, cintura: e.target.value})}
                            className="mt-2"
                          />
                        </div>
                        <div>
                          <Label htmlFor="brazo" className="text-sm font-medium">Brazo (cm)</Label>
                          <Input
                            id="brazo"
                            type="number"
                            step="0.1"
                            placeholder="Ej: 35"
                            value={formData.brazo}
                            onChange={(e) => setFormData({...formData, brazo: e.target.value})}
                            className="mt-2"
                          />
                        </div>
                        <div>
                          <Label htmlFor="pecho" className="text-sm font-medium">Pecho (cm)</Label>
                          <Input
                            id="pecho"
                            type="number"
                            step="0.1"
                            placeholder="Ej: 100"
                            value={formData.pecho}
                            onChange={(e) => setFormData({...formData, pecho: e.target.value})}
                            className="mt-2"
                          />
                        </div>
                        <div>
                          <Label htmlFor="muslo" className="text-sm font-medium">Muslo (cm)</Label>
                          <Input
                            id="muslo"
                            type="number"
                            step="0.1"
                            placeholder="Ej: 55"
                            value={formData.muslo}
                            onChange={(e) => setFormData({...formData, muslo: e.target.value})}
                            className="mt-2"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <details className="group">
                    <summary className="cursor-pointer text-sm font-medium text-foreground hover:text-primary flex items-center gap-2 p-3 rounded-lg border bg-muted/30">
                      Medidas adicionales
                      <span className="text-xs group-open:rotate-180 transition-transform ml-auto">▼</span>
                    </summary>
                    <div className="mt-4 space-y-4 p-4 border rounded-lg bg-background">
                      <div>
                        <Label htmlFor="cadera" className="text-sm font-medium">Cadera (cm)</Label>
                        <Input
                          id="cadera"
                          type="number"
                          step="0.1"
                          placeholder="Ej: 95"
                          value={formData.cadera}
                          onChange={(e) => setFormData({...formData, cadera: e.target.value})}
                          className="mt-2"
                        />
                      </div>
                      
                      <div className="space-y-3">
                        <div className="text-sm font-medium text-muted-foreground">
                          Composición corporal (requiere equipo especializado)
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="porcentajeGrasa" className="text-sm font-medium">% Grasa corporal</Label>
                            <Input
                              id="porcentajeGrasa"
                              type="number"
                              step="0.1"
                              placeholder="Ej: 15.5"
                              value={formData.porcentajeGrasa}
                              onChange={(e) => setFormData({...formData, porcentajeGrasa: e.target.value})}
                              className="mt-2"
                            />
                          </div>
                          <div>
                            <Label htmlFor="masa_muscular" className="text-sm font-medium">Masa muscular (kg)</Label>
                            <Input
                              id="masa_muscular"
                              type="number"
                              step="0.1"
                              placeholder="Ej: 45.2"
                              value={formData.masa_muscular}
                              onChange={(e) => setFormData({...formData, masa_muscular: e.target.value})}
                              className="mt-2"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </details>

                  <div>
                    <Label htmlFor="notas" className="text-sm font-medium">Notas adicionales (opcional)</Label>
                    <Textarea
                      id="notas"
                      placeholder="¿Cómo te sientes hoy? ¿Algo que destacar sobre tu progreso?"
                      value={formData.notas}
                      onChange={(e) => setFormData({...formData, notas: e.target.value})}
                      className="mt-2 resize-none"
                      rows={3}
                    />
                  </div>

                  <div className="flex flex-col gap-3 pt-4">
                    <Button 
                      type="submit" 
                      disabled={addProgressMutation.isPending}
                      className="gradient-primary text-white w-full h-12 font-medium"
                    >
                      {addProgressMutation.isPending ? "Guardando progreso..." : "Guardar progreso"}
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsDialogOpen(false)}
                      className="w-full h-12"
                    >
                      Cancelar
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {hasData ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Peso actual:</span>
                  <span className="font-semibold">{stats.current} kg</span>
                </div>
                {stats.change !== 0 && (
                  <div className="flex items-center gap-1">
                    {stats.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4 text-orange-500" />
                    ) : stats.trend === 'down' ? (
                      <TrendingDown className="w-4 h-4 text-green-500" />
                    ) : (
                      <Minus className="w-4 h-4 text-muted-foreground" />
                    )}
                    <span className={`text-xs ${
                      stats.trend === 'down' ? 'text-green-600' : 
                      stats.trend === 'up' ? 'text-orange-600' : 
                      'text-muted-foreground'
                    }`}>
                      {stats.change > 0 ? '+' : ''}{stats.change.toFixed(1)} kg
                    </span>
                  </div>
                )}
              </div>
              
              <div className="h-64">
                <Line data={chartData} options={chartOptions} />
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-muted-foreground" />
              </div>
              <h4 className="font-semibold mb-2">Comienza a registrar tu progreso</h4>
              <p className="text-sm text-muted-foreground mb-4">
                Registra tu peso y medidas para ver tu evolución
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}