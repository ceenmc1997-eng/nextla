import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, TrendingUp, TrendingDown, Minus, Edit2, Calendar } from "lucide-react";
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
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingProgress, setEditingProgress] = useState<any>(null);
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

  // Verificar si se puede editar el progreso más reciente (últimos 3 días)
  const canEditRecent = () => {
    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) return false;
    
    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const mostRecent = sortedProgreso[0];
    const recentDate = new Date(mostRecent.fecha);
    const today = new Date();
    const diffDays = Math.floor((today.getTime() - recentDate.getTime()) / (1000 * 60 * 60 * 24));
    
    return diffDays <= 3;
  };

  const resetForm = () => {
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
    setIsEditMode(false);
    setEditingProgress(null);
  };

  const handleEditRecent = () => {
    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) return;
    
    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const mostRecent = sortedProgreso[0];
    
    setEditingProgress(mostRecent);
    setIsEditMode(true);
    
    const medidas = mostRecent.medidas || {};
    setFormData({
      peso: mostRecent.peso || "",
      porcentajeGrasa: mostRecent.porcentajeGrasa || "",
      masa_muscular: mostRecent.masa_muscular || "",
      brazo: medidas.brazo || "",
      pecho: medidas.pecho || "",
      cintura: medidas.cintura || "",
      cadera: medidas.cadera || "",
      muslo: medidas.muslo || "",
      notas: mostRecent.notas || "",
      fecha: mostRecent.fecha || new Date().toISOString().split('T')[0]
    });
    
    setIsDialogOpen(true);
  };

  const addProgressMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEditMode && editingProgress) {
        const res = await apiRequest("PUT", `/api/progreso/${editingProgress.id}`, data);
        return res.json();
      } else {
        const res = await apiRequest("POST", "/api/progreso", data);
        return res.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso", userId] });
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: isEditMode ? "Progreso actualizado" : "Progreso agregado",
        description: isEditMode ? "Tu progreso ha sido actualizado exitosamente." : "Tu progreso ha sido registrado exitosamente."
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: `No se pudo ${isEditMode ? 'actualizar' : 'agregar'} el progreso. Inténtalo de nuevo.`,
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
    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) {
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
  const canEdit = canEditRecent();
  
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

  const getMostRecentDate = () => {
    if (!hasData) return null;
    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    return new Date(sortedProgreso[0].fecha).toLocaleDateString('es-ES', { 
      day: 'numeric', 
      month: 'short',
      year: 'numeric'
    });
  };

  const stats = getWeightStats();
  const recentDate = getMostRecentDate();

  return (
    <section className="px-4 py-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-foreground">Progreso de Peso</h3>
            <div className="flex gap-2">
              {hasData && canEdit && (
                <Button size="sm" variant="outline" onClick={handleEditRecent}>
                  <Edit2 className="w-4 h-4 mr-2" />
                  Editar último
                </Button>
              )}
              <Dialog open={isDialogOpen} onOpenChange={(open) => {
                setIsDialogOpen(open);
                if (!open) resetForm();
              }}>
                <DialogTrigger asChild>
                  <Button size="sm" onClick={() => {
                    resetForm();
                    setIsDialogOpen(true);
                  }}>
                    <Plus className="w-4 h-4 mr-2" />
                    {hasData ? "Nuevo progreso" : "Agregar progreso"}
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>
                      {isEditMode ? "Editar progreso" : "Registrar progreso"}
                    </DialogTitle>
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
                      <div>
                        <Label htmlFor="peso" className="text-sm font-medium">Peso (kg) *</Label>
                        <Input
                          id="peso"
                          type="number"
                          step="0.1"
                          placeholder="70.5"
                          value={formData.peso}
                          onChange={(e) => setFormData({...formData, peso: e.target.value})}
                          required
                          className="mt-1"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold">Medidas principales</h4>
                        <span className="text-xs text-muted-foreground">(opcionales)</span>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <Label htmlFor="cintura" className="text-xs">Cintura</Label>
                          <Input
                            id="cintura"
                            type="number"
                            step="0.1"
                            placeholder="cm"
                            value={formData.cintura}
                            onChange={(e) => setFormData({...formData, cintura: e.target.value})}
                            className="mt-1 text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="brazo" className="text-xs">Brazo</Label>
                          <Input
                            id="brazo"
                            type="number"
                            step="0.1"
                            placeholder="cm"
                            value={formData.brazo}
                            onChange={(e) => setFormData({...formData, brazo: e.target.value})}
                            className="mt-1 text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="muslo" className="text-xs">Muslo</Label>
                          <Input
                            id="muslo"
                            type="number"
                            step="0.1"
                            placeholder="cm"
                            value={formData.muslo}
                            onChange={(e) => setFormData({...formData, muslo: e.target.value})}
                            className="mt-1 text-sm"
                          />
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
                      <Label htmlFor="notas" className="text-sm font-medium">Notas</Label>
                      <Textarea
                        id="notas"
                        placeholder="¿Cómo te sientes hoy? ¿Algo que destacar?"
                        value={formData.notas}
                        onChange={(e) => setFormData({...formData, notas: e.target.value})}
                        className="mt-1 text-sm resize-none"
                        rows={2}
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancelar
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={addProgressMutation.isPending}
                        className="gradient-primary text-white min-w-[120px]"
                      >
                        {addProgressMutation.isPending ? (
                          isEditMode ? "Actualizando..." : "Guardando..."
                        ) : (
                          isEditMode ? "Actualizar" : "Guardar"
                        )}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {hasData ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-4">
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
                {recentDate && (
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Calendar className="w-3 h-3" />
                    <span className="text-xs">Último: {recentDate}</span>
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