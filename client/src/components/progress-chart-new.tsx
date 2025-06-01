import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, TrendingUp, TrendingDown, Minus, Edit2, Calendar, ChevronLeft, ChevronRight, CheckCircle, Trash2, Scale, Timer, Activity } from "lucide-react";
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
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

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
  const [currentStep, setCurrentStep] = useState(1);
  const [timeUntilNext, setTimeUntilNext] = useState("");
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
    queryFn: () => fetch(`/api/progreso/${userId}`).then(res => res.json()),
    enabled: !!userId
  });

  // Countdown timer para el próximo registro
  useEffect(() => {
    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) return;

    const updateCountdown = () => {
      const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
      const lastProgressDate = new Date(sortedProgreso[0].fecha);
      const nextAllowedDate = new Date(lastProgressDate);
      nextAllowedDate.setDate(nextAllowedDate.getDate() + 15);
      
      const now = new Date();
      const timeDiff = nextAllowedDate.getTime() - now.getTime();
      
      if (timeDiff <= 0) {
        setTimeUntilNext("¡Ya puedes registrar nuevo progreso!");
        return;
      }

      const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) {
        setTimeUntilNext(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeUntilNext(`${hours}h ${minutes}m`);
      } else {
        setTimeUntilNext(`${minutes}m`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 60000);
    return () => clearInterval(interval);
  }, [progreso]);

  const hasData = progreso && Array.isArray(progreso) && progreso.length > 0;

  const canAddNewProgress = () => {
    if (!hasData) return true;
    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysSinceLastProgress = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysSinceLastProgress >= 15;
  };

  const canEditRecent = () => {
    if (!hasData) return false;
    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysSinceLastProgress = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysSinceLastProgress <= 3;
  };

  const canAdd = canAddNewProgress();
  const canEdit = canEditRecent();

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

  const deleteProgressMutation = useMutation({
    mutationFn: async (progressId: number) => {
      const res = await apiRequest("DELETE", `/api/progreso/${progressId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso", userId] });
      toast({
        title: "Progreso eliminado",
        description: "El registro ha sido eliminado exitosamente."
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo eliminar el progreso. Inténtalo de nuevo.",
        variant: "destructive"
      });
    }
  });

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
    setCurrentStep(1);
  };

  const handleEditRecent = () => {
    if (!hasData) return;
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.peso || formData.peso.trim() === "") {
      toast({
        title: "Error",
        description: "El peso es obligatorio.",
        variant: "destructive"
      });
      return;
    }

    const pesoNum = parseFloat(formData.peso);
    if (isNaN(pesoNum) || pesoNum <= 0) {
      toast({
        title: "Error",
        description: "El peso debe ser un número válido mayor a 0.",
        variant: "destructive"
      });
      return;
    }

    const medidas = {
      brazo: formData.brazo && formData.brazo.trim() !== "" ? parseFloat(formData.brazo) : null,
      pecho: formData.pecho && formData.pecho.trim() !== "" ? parseFloat(formData.pecho) : null,
      cintura: formData.cintura && formData.cintura.trim() !== "" ? parseFloat(formData.cintura) : null,
      cadera: formData.cadera && formData.cadera.trim() !== "" ? parseFloat(formData.cadera) : null,
      muslo: formData.muslo && formData.muslo.trim() !== "" ? parseFloat(formData.muslo) : null
    };

    const hasMeasurements = Object.values(medidas).some(val => val !== null && !isNaN(val as number));

    const progressData = {
      usuarioId: userId,
      peso: formData.peso.trim(),
      porcentajeGrasa: formData.porcentajeGrasa && formData.porcentajeGrasa.trim() !== "" ? formData.porcentajeGrasa.trim() : null,
      masa_muscular: formData.masa_muscular && formData.masa_muscular.trim() !== "" ? formData.masa_muscular.trim() : null,
      medidas: hasMeasurements ? medidas : null,
      notas: formData.notas && formData.notas.trim() !== "" ? formData.notas.trim() : null,
      fecha: formData.fecha
    };

    addProgressMutation.mutate(progressData);
  };

  // Funciones para obtener métricas profesionales
  const getProgressMetrics = () => {
    if (!hasData) {
      return {
        currentWeight: 0,
        initialWeight: 0,
        totalChange: 0,
        weeklyAverage: 0,
        consistency: 0,
        trend: 'stable',
        lastEntry: null,
        daysTracking: 0
      };
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const currentWeight = parseFloat(sortedProgreso[sortedProgreso.length - 1].peso || '0');
    const initialWeight = parseFloat(sortedProgreso[0].peso || '0');
    const totalChange = currentWeight - initialWeight;
    
    const firstDate = new Date(sortedProgreso[0].fecha);
    const lastDate = new Date(sortedProgreso[sortedProgreso.length - 1].fecha);
    const totalWeeks = Math.max(1, Math.ceil((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24 * 7)));
    const weeklyAverage = totalChange / totalWeeks;
    
    const expectedEntries = Math.floor(totalWeeks * 0.5);
    const consistency = Math.min(100, (sortedProgreso.length / Math.max(1, expectedEntries)) * 100);
    
    let trend = 'stable';
    if (Math.abs(totalChange) > 0.5) {
      trend = totalChange > 0 ? 'up' : 'down';
    }
    
    return {
      currentWeight,
      initialWeight,
      totalChange,
      weeklyAverage,
      consistency,
      trend,
      lastEntry: sortedProgreso[sortedProgreso.length - 1],
      daysTracking: Math.ceil((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24))
    };
  };

  const processChartData = () => {
    if (!hasData) {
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
      datasets: [
        {
          label: 'Peso (kg)',
          data: pesos,
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 3,
          pointBackgroundColor: 'rgb(59, 130, 246)',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 6,
          tension: 0.3,
          fill: true
        }
      ]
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
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#fff',
        bodyColor: '#fff',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 1
      }
    },
    scales: {
      y: {
        beginAtZero: false,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        },
        ticks: {
          color: '#6B7280'
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: '#6B7280'
        }
      }
    }
  };

  const metrics = getProgressMetrics();
  const chartData = processChartData();

  if (isLoading) {
    return (
      <section className="px-4 py-4">
        <Card>
          <CardContent className="p-4">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="px-4 py-4 space-y-6">
      {/* Header con métricas principales */}
      <Card className="bg-gradient-to-br from-blue-50 to-purple-50 border-0 shadow-lg">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Scale className="w-6 h-6 text-blue-600" />
                Progreso de Peso
              </CardTitle>
              {hasData && (
                <p className="text-sm text-gray-600 mt-1">
                  Último registro: {new Date(metrics.lastEntry?.fecha).toLocaleDateString('es-ES', { 
                    day: 'numeric', 
                    month: 'long'
                  })}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {timeUntilNext && !canAdd && (
                <Badge variant="outline" className="flex items-center gap-1">
                  <Timer className="w-3 h-3" />
                  {timeUntilNext}
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {hasData ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Scale className="w-4 h-4 text-blue-600" />
                  </div>
                  <span className="text-sm font-medium text-gray-600">Peso Actual</span>
                </div>
                <div className="text-2xl font-bold text-gray-900">{metrics.currentWeight} kg</div>
              </div>
              
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    metrics.trend === 'up' ? 'bg-green-100' : 
                    metrics.trend === 'down' ? 'bg-red-100' : 'bg-gray-100'
                  }`}>
                    {metrics.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4 text-green-600" />
                    ) : metrics.trend === 'down' ? (
                      <TrendingDown className="w-4 h-4 text-red-600" />
                    ) : (
                      <Minus className="w-4 h-4 text-gray-600" />
                    )}
                  </div>
                  <span className="text-sm font-medium text-gray-600">Cambio Total</span>
                </div>
                <div className={`text-2xl font-bold ${
                  metrics.trend === 'up' ? 'text-green-600' : 
                  metrics.trend === 'down' ? 'text-red-600' : 'text-gray-900'
                }`}>
                  {metrics.totalChange > 0 ? '+' : ''}{metrics.totalChange.toFixed(1)} kg
                </div>
              </div>
              
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Activity className="w-4 h-4 text-purple-600" />
                  </div>
                  <span className="text-sm font-medium text-gray-600">Promedio/Semana</span>
                </div>
                <div className="text-2xl font-bold text-gray-900">
                  {metrics.weeklyAverage > 0 ? '+' : ''}{metrics.weeklyAverage.toFixed(2)} kg
                </div>
              </div>
              
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-orange-600" />
                  </div>
                  <span className="text-sm font-medium text-gray-600">Consistencia</span>
                </div>
                <div className="text-2xl font-bold text-gray-900">{Math.round(metrics.consistency)}%</div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Scale className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Comienza tu seguimiento</h3>
              <p className="text-gray-600 mb-4">Registra tu primer peso para comenzar a ver tu progreso</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Gráfica y controles */}
      <Card className="shadow-sm border-0 bg-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-gray-900">Evolución del Peso</h3>
            <div className="flex gap-3">
              {hasData && canEdit && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={handleEditRecent}
                  className="bg-white border-gray-200 text-gray-700 hover:bg-gray-50 shadow-sm"
                >
                  <Edit2 className="w-4 h-4 mr-2" />
                  Editar último
                </Button>
              )}
              {hasData && canEdit && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => deleteProgressMutation.mutate(metrics.lastEntry.id)}
                  className="bg-white border-red-200 text-red-700 hover:bg-red-50 shadow-sm"
                  disabled={deleteProgressMutation.isPending}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Eliminar último
                </Button>
              )}
              {canAdd && (
                <Dialog open={isDialogOpen} onOpenChange={(open) => {
                  setIsDialogOpen(open);
                  if (!open) resetForm();
                }}>
                  <DialogTrigger asChild>
                    <Button 
                      size="sm" 
                      className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-sm"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Nuevo progreso
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="w-[95vw] max-w-md">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Scale className="w-5 h-5 text-blue-600" />
                        {isEditMode ? "Editar Progreso" : "Nuevo Progreso"}
                      </DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="fecha">Fecha</Label>
                        <Input
                          id="fecha"
                          type="date"
                          value={formData.fecha}
                          onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="peso">Peso (kg) *</Label>
                        <Input
                          id="peso"
                          type="number"
                          step="0.1"
                          placeholder="Ej: 70.5"
                          value={formData.peso}
                          onChange={(e) => setFormData({ ...formData, peso: e.target.value })}
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="porcentajeGrasa">% Grasa</Label>
                          <Input
                            id="porcentajeGrasa"
                            type="number"
                            step="0.1"
                            placeholder="Ej: 15.5"
                            value={formData.porcentajeGrasa}
                            onChange={(e) => setFormData({ ...formData, porcentajeGrasa: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="masa_muscular">Masa Muscular</Label>
                          <Input
                            id="masa_muscular"
                            type="number"
                            step="0.1"
                            placeholder="Ej: 45.2"
                            value={formData.masa_muscular}
                            onChange={(e) => setFormData({ ...formData, masa_muscular: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Medidas Corporales (cm)</Label>
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            placeholder="Brazo"
                            value={formData.brazo}
                            onChange={(e) => setFormData({ ...formData, brazo: e.target.value })}
                          />
                          <Input
                            placeholder="Pecho"
                            value={formData.pecho}
                            onChange={(e) => setFormData({ ...formData, pecho: e.target.value })}
                          />
                          <Input
                            placeholder="Cintura"
                            value={formData.cintura}
                            onChange={(e) => setFormData({ ...formData, cintura: e.target.value })}
                          />
                          <Input
                            placeholder="Muslo"
                            value={formData.muslo}
                            onChange={(e) => setFormData({ ...formData, muslo: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="notas">Notas</Label>
                        <Textarea
                          id="notas"
                          placeholder="Observaciones, cómo te sientes, etc."
                          value={formData.notas}
                          onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                          rows={3}
                        />
                      </div>
                      <Button 
                        type="submit" 
                        className="w-full"
                        disabled={addProgressMutation.isPending}
                      >
                        {addProgressMutation.isPending ? "Guardando..." : (isEditMode ? "Actualizar" : "Guardar Progreso")}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>

          {hasData ? (
            <div className="h-64 bg-gray-50 rounded-2xl p-4">
              <Line data={chartData} options={chartOptions} />
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <TrendingUp className="w-10 h-10 text-gray-400" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2 text-lg">Comienza a registrar tu progreso</h4>
              <p className="text-gray-600 mb-6">
                Registra tu peso y medidas para ver tu evolución a lo largo del tiempo
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}