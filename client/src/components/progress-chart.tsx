import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, TrendingUp, TrendingDown, Edit2, Trash2, Scale, Timer, Activity, Calendar, Target, Users, Zap } from "lucide-react";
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

      if (days > 0) {
        setTimeUntilNext(`${days} días ${hours}h`);
      } else if (hours > 0) {
        setTimeUntilNext(`${hours} horas restantes`);
      } else {
        setTimeUntilNext("Menos de 1 hora");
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
    
    // Debug logs
    console.log('Last progress date:', lastProgressDate);
    console.log('Today:', today);
    console.log('Days since last progress:', daysSinceLastProgress);
    console.log('Can edit?', daysSinceLastProgress <= 7);
    
    return daysSinceLastProgress <= 7;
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
        title: isEditMode ? "✅ Progreso actualizado" : "✅ Progreso registrado",
        description: isEditMode ? "Tus datos han sido actualizados con éxito" : "Tu progreso ha sido guardado correctamente"
      });
    },
    onError: () => {
      toast({
        title: "❌ Error",
        description: `No se pudo ${isEditMode ? 'actualizar' : 'guardar'} el progreso. Intenta nuevamente.`,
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
        title: "🗑️ Registro eliminado",
        description: "El progreso ha sido eliminado exitosamente"
      });
    },
    onError: () => {
      toast({
        title: "❌ Error",
        description: "No se pudo eliminar el registro. Intenta nuevamente.",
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
        title: "⚠️ Campo requerido",
        description: "El peso es obligatorio para continuar",
        variant: "destructive"
      });
      return;
    }

    const pesoNum = parseFloat(formData.peso);
    if (isNaN(pesoNum) || pesoNum <= 0 || pesoNum > 500) {
      toast({
        title: "⚠️ Peso inválido",
        description: "Ingresa un peso válido entre 1 y 500 kg",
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
        daysTracking: 0,
        totalEntries: 0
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
      daysTracking: Math.ceil((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24)),
      totalEntries: sortedProgreso.length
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
    const labels = sortedProgreso.map(p => new Date(p.fecha).toLocaleDateString('es-ES', { 
      month: 'short', 
      day: 'numeric' 
    }));
    const pesos = sortedProgreso.map(p => parseFloat(p.peso || '0'));

    return {
      labels,
      datasets: [
        {
          label: 'Peso (kg)',
          data: pesos,
          borderColor: '#3B82F6',
          backgroundColor: 'rgba(59, 130, 246, 0.05)',
          borderWidth: 3,
          pointBackgroundColor: '#3B82F6',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 3,
          pointRadius: 6,
          pointHoverRadius: 8,
          tension: 0.4,
          fill: true,
          shadow: true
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
        backgroundColor: 'rgba(17, 24, 39, 0.95)',
        titleColor: '#F9FAFB',
        bodyColor: '#F9FAFB',
        borderColor: '#3B82F6',
        borderWidth: 1,
        cornerRadius: 12,
        displayColors: false,
        titleFont: {
          size: 14,
          weight: 'bold'
        },
        bodyFont: {
          size: 13
        },
        padding: 12
      }
    },
    scales: {
      y: {
        beginAtZero: false,
        grid: {
          color: 'rgba(156, 163, 175, 0.1)',
          lineWidth: 1
        },
        ticks: {
          color: '#6B7280',
          font: {
            size: 12,
            weight: '500'
          },
          padding: 8
        },
        border: {
          display: false
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: '#6B7280',
          font: {
            size: 12,
            weight: '500'
          },
          padding: 8
        },
        border: {
          display: false
        }
      }
    },
    elements: {
      point: {
        hoverBackgroundColor: '#3B82F6',
        hoverBorderColor: '#ffffff'
      }
    }
  };

  const metrics = getProgressMetrics();
  const chartData = processChartData();

  if (isLoading) {
    return (
      <section className="px-4 py-6 space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded-lg w-48 mb-6"></div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-2xl"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded-2xl"></div>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 py-6 space-y-6">
      {/* Header con título y acciones */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
              <Scale className="w-5 h-5 text-white" />
            </div>
            Progreso Corporal
          </h1>
          <p className="text-gray-600 mt-1">Seguimiento profesional de tu evolución física</p>
        </div>
        
        {/* Countdown badge */}
        {timeUntilNext && !canAdd && (
          <Badge variant="outline" className="flex items-center gap-2 px-4 py-2 bg-amber-50 border-amber-200 text-amber-800">
            <Timer className="w-4 h-4" />
            {timeUntilNext}
          </Badge>
        )}
      </div>

      {/* Métricas principales */}
      {hasData ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-blue-100 overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center">
                  <Scale className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-blue-700">Peso Actual</p>
                  <p className="text-2xl font-bold text-blue-900">{metrics.currentWeight} kg</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-emerald-100 overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                  metrics.trend === 'up' ? 'bg-emerald-500' : 
                  metrics.trend === 'down' ? 'bg-red-500' : 'bg-gray-500'
                }`}>
                  {metrics.trend === 'up' ? (
                    <TrendingUp className="w-6 h-6 text-white" />
                  ) : metrics.trend === 'down' ? (
                    <TrendingDown className="w-6 h-6 text-white" />
                  ) : (
                    <Target className="w-6 h-6 text-white" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-emerald-700">Cambio Total</p>
                  <p className={`text-2xl font-bold ${
                    metrics.trend === 'up' ? 'text-emerald-700' : 
                    metrics.trend === 'down' ? 'text-red-700' : 'text-gray-700'
                  }`}>
                    {metrics.totalChange > 0 ? '+' : ''}{metrics.totalChange.toFixed(1)} kg
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-gradient-to-br from-purple-50 to-purple-100 overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-500 rounded-2xl flex items-center justify-center">
                  <Activity className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-purple-700">Promedio Semanal</p>
                  <p className="text-2xl font-bold text-purple-900">
                    {metrics.weeklyAverage > 0 ? '+' : ''}{metrics.weeklyAverage.toFixed(2)} kg
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-gradient-to-br from-orange-50 to-orange-100 overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-orange-700">Consistencia</p>
                  <p className="text-2xl font-bold text-orange-900">{Math.round(metrics.consistency)}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-gray-50 to-gray-100">
          <CardContent className="p-12 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <Scale className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Comienza tu seguimiento</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Registra tu peso y medidas para comenzar a visualizar tu progreso de forma profesional
            </p>
          </CardContent>
        </Card>
      )}

      {/* Gráfica principal */}
      <Card className="border-0 shadow-sm bg-white">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-600" />
                Evolución del Peso
              </CardTitle>
              {hasData && (
                <p className="text-sm text-gray-600 mt-1">
                  {metrics.totalEntries} registros • {metrics.daysTracking} días de seguimiento
                </p>
              )}
            </div>
            
            <div className="flex items-center gap-3">
              {hasData && canEdit && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={handleEditRecent}
                  className="bg-white border-blue-200 text-blue-700 hover:bg-blue-50 shadow-sm px-4"
                >
                  <Edit2 className="w-4 h-4 mr-2" />
                  Editar
                </Button>
              )}
              
              {hasData && canEdit && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => deleteProgressMutation.mutate(metrics.lastEntry.id)}
                  className="bg-white border-red-200 text-red-700 hover:bg-red-50 shadow-sm px-4"
                  disabled={deleteProgressMutation.isPending}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Eliminar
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
                      className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg px-6"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Nuevo Registro
                    </Button>
                  </DialogTrigger>
                  
                  <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
                          <Scale className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <DialogTitle className="text-2xl font-bold text-gray-900">
                            {isEditMode ? "Editar Progreso" : "Nuevo Registro de Progreso"}
                          </DialogTitle>
                          <p className="text-gray-600 text-sm">
                            {isEditMode ? "Actualiza tus datos de progreso" : "Registra tu evolución física actual"}
                          </p>
                        </div>
                      </div>
                    </DialogHeader>
                    
                    <form onSubmit={handleSubmit} className="space-y-6 mt-6">
                      {/* Información básica */}
                      <div className="space-y-4">
                        <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-blue-600" />
                          Información Básica
                        </h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="fecha" className="text-sm font-medium text-gray-700">
                              Fecha del registro
                            </Label>
                            <Input
                              id="fecha"
                              type="date"
                              value={formData.fecha}
                              onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                              className="h-12 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                              required
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="peso" className="text-sm font-medium text-gray-700">
                              Peso corporal (kg) *
                            </Label>
                            <Input
                              id="peso"
                              type="number"
                              step="0.1"
                              placeholder="Ej: 75.5"
                              value={formData.peso}
                              onChange={(e) => setFormData({ ...formData, peso: e.target.value })}
                              className="h-12 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                              required
                            />
                          </div>
                        </div>
                      </div>

                      {/* Composición corporal */}
                      <div className="space-y-4">
                        <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                          <Target className="w-4 h-4 text-purple-600" />
                          Composición Corporal
                        </h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="porcentajeGrasa" className="text-sm font-medium text-gray-700">
                              Porcentaje de grasa (%)
                            </Label>
                            <Input
                              id="porcentajeGrasa"
                              type="number"
                              step="0.1"
                              placeholder="Ej: 18.5"
                              value={formData.porcentajeGrasa}
                              onChange={(e) => setFormData({ ...formData, porcentajeGrasa: e.target.value })}
                              className="h-12 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="masa_muscular" className="text-sm font-medium text-gray-700">
                              Masa muscular (kg)
                            </Label>
                            <Input
                              id="masa_muscular"
                              type="number"
                              step="0.1"
                              placeholder="Ej: 45.2"
                              value={formData.masa_muscular}
                              onChange={(e) => setFormData({ ...formData, masa_muscular: e.target.value })}
                              className="h-12 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Medidas corporales */}
                      <div className="space-y-4">
                        <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                          <Users className="w-4 h-4 text-emerald-600" />
                          Medidas Corporales (cm)
                        </h4>
                        
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium text-gray-700">Brazo</Label>
                            <Input
                              placeholder="32.5"
                              value={formData.brazo}
                              onChange={(e) => setFormData({ ...formData, brazo: e.target.value })}
                              className="h-12 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label className="text-sm font-medium text-gray-700">Pecho</Label>
                            <Input
                              placeholder="95.0"
                              value={formData.pecho}
                              onChange={(e) => setFormData({ ...formData, pecho: e.target.value })}
                              className="h-12 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label className="text-sm font-medium text-gray-700">Cintura</Label>
                            <Input
                              placeholder="82.0"
                              value={formData.cintura}
                              onChange={(e) => setFormData({ ...formData, cintura: e.target.value })}
                              className="h-12 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label className="text-sm font-medium text-gray-700">Cadera</Label>
                            <Input
                              placeholder="88.5"
                              value={formData.cadera}
                              onChange={(e) => setFormData({ ...formData, cadera: e.target.value })}
                              className="h-12 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label className="text-sm font-medium text-gray-700">Muslo</Label>
                            <Input
                              placeholder="58.0"
                              value={formData.muslo}
                              onChange={(e) => setFormData({ ...formData, muslo: e.target.value })}
                              className="h-12 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Notas */}
                      <div className="space-y-4">
                        <h4 className="font-semibold text-gray-900">Notas y Observaciones</h4>
                        <Textarea
                          placeholder="Cómo te sientes, cambios notados, objetivos alcanzados..."
                          value={formData.notas}
                          onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                          className="border-gray-200 focus:border-blue-500 focus:ring-blue-500 min-h-[100px]"
                          rows={4}
                        />
                      </div>

                      {/* Botones de acción */}
                      <div className="flex gap-3 pt-4">
                        <Button 
                          type="button"
                          variant="outline"
                          onClick={() => setIsDialogOpen(false)}
                          className="flex-1 h-12 border-gray-200 text-gray-700 hover:bg-gray-50"
                        >
                          Cancelar
                        </Button>
                        <Button 
                          type="submit" 
                          className="flex-1 h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
                          disabled={addProgressMutation.isPending}
                        >
                          {addProgressMutation.isPending ? "Guardando..." : (isEditMode ? "Actualizar Progreso" : "Guardar Progreso")}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0">
          {hasData ? (
            <div className="h-80 bg-gradient-to-br from-gray-50 to-white rounded-2xl p-6">
              <Line data={chartData} options={chartOptions} />
            </div>
          ) : (
            <div className="h-80 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-lg font-medium">Sin datos disponibles</p>
                <p className="text-sm">Registra tu primer peso para ver la gráfica</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Información adicional cuando no se puede agregar nuevo progreso */}
      {!canAdd && hasData && (
        <Card className="border-0 shadow-sm bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-400">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center flex-shrink-0">
                <Timer className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-amber-900 mb-2">Próximo registro disponible</h4>
                <p className="text-amber-800 mb-3 leading-relaxed">
                  Para obtener mediciones más precisas y un seguimiento consistente, recomendamos esperar 
                  <strong> 15 días</strong> entre cada registro de progreso.
                </p>
                <div className="flex items-center gap-4">
                  <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                    Último registro: {new Date(metrics.lastEntry?.fecha).toLocaleDateString('es-ES', { 
                      day: 'numeric', 
                      month: 'long',
                      year: 'numeric'
                    })}
                  </Badge>
                  <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                    Tiempo restante: {timeUntilNext}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </section>
  );
}