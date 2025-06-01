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
    queryFn: () => apiRequest("GET", `/api/progreso/${userId}`).then(res => res.json()),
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
              <DialogContent className="w-[90vw] max-w-lg mx-auto max-h-[85vh] overflow-y-auto rounded-2xl border-0 shadow-2xl bg-white">
                <DialogHeader className="text-center pb-6 border-b border-gray-100">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <TrendingUp className="w-8 h-8 text-white" />
                  </div>
                  <DialogTitle className="text-2xl font-bold text-gray-900 mb-2">Registra tu progreso</DialogTitle>
                  <p className="text-gray-600 text-sm">Mantén un seguimiento detallado de tu evolución</p>
                </DialogHeader>
                
                <form onSubmit={handleSubmit} className="space-y-8 pt-6">
                  {/* Información básica */}
                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 space-y-5">
                    <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      Información básica
                    </h3>
                    
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="fecha" className="text-sm font-semibold text-gray-700 mb-2 block">
                          📅 Fecha del registro
                        </Label>
                        <Input
                          id="fecha"
                          type="date"
                          value={formData.fecha}
                          onChange={(e) => setFormData({...formData, fecha: e.target.value})}
                          required
                          className="h-12 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-0 transition-colors bg-white"
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="peso" className="text-sm font-semibold text-gray-700 mb-2 block">
                          ⚖️ Peso actual (kg) <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="peso"
                          type="number"
                          step="0.1"
                          placeholder="Ej: 70.5"
                          value={formData.peso}
                          onChange={(e) => setFormData({...formData, peso: e.target.value})}
                          required
                          className="h-12 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-0 transition-colors bg-white text-center text-lg font-semibold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Medidas corporales principales */}
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 space-y-5">
                    <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      Medidas corporales
                    </h3>
                    <p className="text-sm text-gray-600 -mt-2">Registra tus medidas para un seguimiento completo</p>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="cintura" className="text-sm font-semibold text-gray-700 flex items-center gap-1">
                          📏 Cintura
                        </Label>
                        <Input
                          id="cintura"
                          type="number"
                          step="0.1"
                          placeholder="cm"
                          value={formData.cintura}
                          onChange={(e) => setFormData({...formData, cintura: e.target.value})}
                          className="h-11 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-0 transition-colors bg-white text-center"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="brazo" className="text-sm font-semibold text-gray-700 flex items-center gap-1">
                          💪 Brazo
                        </Label>
                        <Input
                          id="brazo"
                          type="number"
                          step="0.1"
                          placeholder="cm"
                          value={formData.brazo}
                          onChange={(e) => setFormData({...formData, brazo: e.target.value})}
                          className="h-11 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-0 transition-colors bg-white text-center"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="pecho" className="text-sm font-semibold text-gray-700 flex items-center gap-1">
                          🫁 Pecho
                        </Label>
                        <Input
                          id="pecho"
                          type="number"
                          step="0.1"
                          placeholder="cm"
                          value={formData.pecho}
                          onChange={(e) => setFormData({...formData, pecho: e.target.value})}
                          className="h-11 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-0 transition-colors bg-white text-center"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="muslo" className="text-sm font-semibold text-gray-700 flex items-center gap-1">
                          🦵 Muslo
                        </Label>
                        <Input
                          id="muslo"
                          type="number"
                          step="0.1"
                          placeholder="cm"
                          value={formData.muslo}
                          onChange={(e) => setFormData({...formData, muslo: e.target.value})}
                          className="h-11 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-0 transition-colors bg-white text-center"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Sección expandible de medidas adicionales */}
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl overflow-hidden">
                    <details className="group">
                      <summary className="cursor-pointer p-6 hover:bg-white/50 transition-colors flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                          <h3 className="text-lg font-bold text-gray-900">Medidas adicionales</h3>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <span className="group-open:hidden">Opcional</span>
                          <span className="group-open:rotate-180 transition-transform">⬇️</span>
                        </div>
                      </summary>
                      
                      <div className="px-6 pb-6 space-y-5 border-t border-purple-100">
                        <div className="pt-4">
                          <Label htmlFor="cadera" className="text-sm font-semibold text-gray-700 flex items-center gap-1 mb-2">
                            🍑 Cadera
                          </Label>
                          <Input
                            id="cadera"
                            type="number"
                            step="0.1"
                            placeholder="cm"
                            value={formData.cadera}
                            onChange={(e) => setFormData({...formData, cadera: e.target.value})}
                            className="h-11 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-colors bg-white text-center w-full"
                          />
                        </div>
                        
                        <div className="bg-white rounded-xl p-4 border-2 border-purple-100">
                          <h4 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                            🔬 Composición corporal
                            <span className="text-xs text-purple-600 bg-purple-100 px-2 py-1 rounded-full">Requiere equipo especializado</span>
                          </h4>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="porcentajeGrasa" className="text-sm font-semibold text-gray-700">
                                % Grasa corporal
                              </Label>
                              <Input
                                id="porcentajeGrasa"
                                type="number"
                                step="0.1"
                                placeholder="%"
                                value={formData.porcentajeGrasa}
                                onChange={(e) => setFormData({...formData, porcentajeGrasa: e.target.value})}
                                className="h-11 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-colors bg-white text-center"
                              />
                            </div>
                            
                            <div className="space-y-2">
                              <Label htmlFor="masa_muscular" className="text-sm font-semibold text-gray-700">
                                Masa muscular
                              </Label>
                              <Input
                                id="masa_muscular"
                                type="number"
                                step="0.1"
                                placeholder="kg"
                                value={formData.masa_muscular}
                                onChange={(e) => setFormData({...formData, masa_muscular: e.target.value})}
                                className="h-11 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-colors bg-white text-center"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </details>
                  </div>

                  {/* Notas */}
                  <div className="bg-gradient-to-r from-orange-50 to-yellow-50 rounded-2xl p-6 space-y-4">
                    <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                      <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                      Notas personales
                    </h3>
                    <Label htmlFor="notas" className="text-sm text-gray-600 block">
                      💭 ¿Cómo te sientes hoy? ¿Algo que destacar sobre tu progreso?
                    </Label>
                    <Textarea
                      id="notas"
                      placeholder="Escribe aquí tus observaciones del día..."
                      value={formData.notas}
                      onChange={(e) => setFormData({...formData, notas: e.target.value})}
                      className="resize-none border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-0 transition-colors bg-white"
                      rows={3}
                    />
                  </div>

                  {/* Botones de acción */}
                  <div className="flex flex-col gap-4 pt-6 border-t border-gray-100">
                    <Button 
                      type="submit" 
                      disabled={addProgressMutation.isPending}
                      className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white w-full h-14 font-bold text-lg rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02]"
                    >
                      {addProgressMutation.isPending ? (
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Guardando...
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span>✨</span>
                          Guardar mi progreso
                        </div>
                      )}
                    </Button>
                    
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsDialogOpen(false)}
                      className="w-full h-12 border-2 border-gray-200 rounded-2xl hover:bg-gray-50 text-gray-700 font-semibold transition-colors"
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