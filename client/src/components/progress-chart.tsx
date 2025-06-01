import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, TrendingUp, TrendingDown, Minus, Edit2, Calendar, ChevronLeft, ChevronRight, CheckCircle, Trash2, Scale, Timer, AlertCircle, Clock, Activity } from "lucide-react";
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
    const interval = setInterval(updateCountdown, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, [progreso]);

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

  // Obtener fechas disponibles (15 días desde el último registro o hoy + 5 días anteriores)
  const getAvailableDates = () => {
    const today = new Date();
    const dates = [];

    if (progreso && Array.isArray(progreso) && progreso.length > 0) {
      const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
      const lastProgressDate = new Date(sortedProgreso[0].fecha);
      const daysSinceLastProgress = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));

      if (daysSinceLastProgress >= 15) {
        // Permitir fechas desde hace 5 días hasta hoy
        for (let i = 5; i >= 0; i--) {
          const date = new Date(today);
          date.setDate(date.getDate() - i);
          dates.push(date);
        }
      }
    } else {
      // Primer registro - permitir fechas desde hace 5 días hasta hoy
      for (let i = 5; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        dates.push(date);
      }
    }

    return dates;
  };

  const canAddNewProgress = () => {
    // Si no hay datos o el array está vacío, permitir agregar
    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) {
      return true;
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysSinceLastProgress = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));

    return daysSinceLastProgress >= 15;
  };

  const getDaysUntilNextProgress = () => {
    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) return 0;

    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysSinceLastProgress = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));

    return Math.max(0, 15 - daysSinceLastProgress);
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
    setCurrentStep(1);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Formulario enviado:", formData);
    
    if (!formData.peso || formData.peso.trim() === "") {
      toast({
        title: "Error",
        description: "El peso es obligatorio.",
        variant: "destructive"
      });
      return;
    }

    if (!formData.fecha) {
      toast({
        title: "Error",
        description: "La fecha es obligatoria.",
        variant: "destructive"
      });
      return;
    }

    // Validar que el peso sea un número válido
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

    // Verificar si hay alguna medida válida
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

    console.log("Datos a enviar:", progressData);
    addProgressMutation.mutate(progressData);
  };

  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const isStepComplete = (step: number) => {
    switch (step) {
      case 1:
        return formData.fecha !== "";
      case 2:
        return formData.peso !== "";
      case 3:
        return true; // Medidas opcionales
      case 4:
        return true; // Notas opcionales
      default:
        return false;
    }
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
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#3b82f6',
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
        backgroundColor: '#ffffff',
        titleColor: '#1f2937',
        bodyColor: '#1f2937',
        borderColor: '#e5e7eb',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: false
      }
    },
    scales: {
      y: {
        beginAtZero: false,
        grid: {
          color: 'rgba(229, 231, 235, 0.5)'
        },
        ticks: {
          color: '#6b7280'
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: '#6b7280'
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
  const canAdd = canAddNewProgress();
  const availableDates = getAvailableDates();
  const daysUntilNext = getDaysUntilNextProgress();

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
    
    // Calcular promedio semanal de cambio
    const firstDate = new Date(sortedProgreso[0].fecha);
    const lastDate = new Date(sortedProgreso[sortedProgreso.length - 1].fecha);
    const totalWeeks = Math.max(1, Math.ceil((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24 * 7)));
    const weeklyAverage = totalChange / totalWeeks;
    
    // Calcular consistencia (frecuencia de registros)
    const expectedEntries = Math.floor(totalWeeks * 0.5); // Esperar registro cada 2 semanas
    const consistency = Math.min(100, (sortedProgreso.length / Math.max(1, expectedEntries)) * 100);
    
    // Determinar tendencia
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

  const metrics = getProgressMetrics();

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
                  <DialogContent className="w-[95vw] max-w-md max-h-[90vh] mx-auto bg-white rounded-3xl border-0 shadow-2xl flex flex-col">
                    {/* Header profesional */}
                    <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 rounded-t-3xl -m-6 mb-0 p-4 text-center text-white relative overflow-hidden flex-shrink-0">
                      <div className="absolute inset-0 bg-black/10"></div>
                      <div className="relative z-10">
                        <Scale className="w-8 h-8 mx-auto mb-2" />
                        <h2 className="text-lg font-bold">
                          {isEditMode ? "Editar Progreso" : "Nuevo Progreso"}
                        </h2>
                        <p className="text-blue-100 text-sm">
                          {isEditMode ? "Actualiza tu registro de peso" : "Registra tu peso actual"}
                        </p>
                      </div>
                    </div>

                    {/* Progress indicators */}
                    <div className="py-4 px-6 bg-gray-50 -mx-6">
                      <div className="flex items-center justify-between">
                        {[1, 2, 3, 4].map((step) => (
                          <div key={step} className="flex items-center">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                              currentStep >= step 
                                ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md' 
                                : isStepComplete(step)
                                ? 'bg-green-500 text-white'
                                : 'bg-gray-200 text-gray-600'
                            }`}>
                              {isStepComplete(step) && currentStep > step ? (
                                <CheckCircle className="w-4 h-4" />
                              ) : (
                                step
                              )}
                            </div>
                            {step < 4 && (
                              <div className={`w-6 h-0.5 mx-1 rounded-full transition-all ${
                                currentStep > step ? 'bg-gradient-to-r from-blue-500 to-purple-600' : 'bg-gray-200'
                              }`} />
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 text-center">
                        <span className="text-xs text-gray-600">
                          {currentStep === 1 && "Fecha del registro"}
                          {currentStep === 2 && "Peso corporal"}
                          {currentStep === 3 && "Medidas corporales"}
                          {currentStep === 4 && "Notas adicionales"}
                        </span>
                      </div>
                    </div>

                    {/* Form Content */}
                    <div className="flex-1 overflow-y-auto px-6 pb-4" style={{ maxHeight: 'calc(100vh - 300px)' }}>

                    {/* Progress Steps - más compacto */}
                        <div className="py-2">
                          <div className="flex items-center justify-between mb-3">
                            {[1, 2, 3, 4].map((step) => (
                              <div key={step} className="flex items-center">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                  currentStep >= step 
                                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md' 
                                    : isStepComplete(step)
                                    ? 'bg-green-500 text-white'
                                    : 'bg-gray-200 text-gray-600'
                                }`}>
                                  {isStepComplete(step) && currentStep > step ? (
                                    <CheckCircle className="w-3 h-3" />
                                  ) : (
                                    step
                                  )}
                                </div>
                                {step < 4 && (
                                  <div className={`w-6 h-0.5 mx-1 rounded-full transition-all ${
                                    currentStep > step ? 'bg-gradient-to-r from-blue-500 to-purple-600' : 'bg-gray-200'
                                  }`} />
                                )}
                              </div>
                            ))}
                          </div>

                          <div className="text-center mb-3">
                            <h4 className="text-sm font-semibold text-gray-900">
                              {currentStep === 1 && "📅 Fecha del registro"}
                              {currentStep === 2 && "⚖️ Datos principales"}
                              {currentStep === 3 && "📏 Medidas corporales"}
                              {currentStep === 4 && "📝 Notas adicionales"}
                            </h4>
                            <div className="flex items-center justify-center gap-1 mt-1">
                              <span className="text-xs text-gray-500">Paso</span>
                              <span className="text-sm font-bold text-blue-600">{currentStep}</span>
                              <span className="text-xs text-gray-500">de 4</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Contenido con scroll */}
                      <div className="flex-1 overflow-y-auto px-4 pb-4" style={{ maxHeight: 'calc(100vh - 300px)' }}>
                      <form onSubmit={handleSubmit} className="h-full" id="progress-form">
                          {/* Step 1: Date Selection - más compacto */}
                          {currentStep === 1 && (
                            <div className="space-y-3 animate-fade-in">
                              <div className="text-center">
                                <h5 className="font-medium text-gray-900 mb-2 text-sm">Selecciona la fecha de tu registro</h5>
                                <div className="grid grid-cols-3 gap-2">
                                  {availableDates.map((date, index) => {
                                    const dateStr = date.toISOString().split('T')[0];
                                    const isSelected = formData.fecha === dateStr;
                                    const isToday = dateStr === new Date().toISOString().split('T')[0];

                                    return (
                                      <button
                                        key={index}
                                        type="button"
                                        onClick={() => setFormData({...formData, fecha: dateStr})}
                                        className={`p-2 rounded-lg border-2 transition-all text-center relative ${
                                          isSelected 
                                            ? 'border-blue-500 bg-blue-50 shadow-md transform scale-105' 
                                            : 'border-gray-200 bg-white hover:border-blue-200 hover:bg-blue-25'
                                        }`}
                                      >
                                        {isToday && (
                                          <div className="absolute -top-1 -right-1 w-2 h-2 bg-orange-500 rounded-full"></div>
                                        )}
                                        <div className={`text-xs font-medium mb-1 ${
                                          isSelected ? 'text-blue-600' : 'text-gray-500'
                                        }`}>
                                          {date.toLocaleDateString('es-ES', { weekday: 'short' }).toUpperCase()}
                                        </div>
                                        <div className={`text-base font-bold mb-1 ${
                                          isSelected ? 'text-blue-600' : 'text-gray-900'
                                        }`}>
                                          {date.getDate()}
                                        </div>
                                        <div className={`text-xs ${
                                          isSelected ? 'text-blue-500' : 'text-gray-500'
                                        }`}>
                                          {date.toLocaleDateString('es-ES', { month: 'short' }).toUpperCase()}
                                        </div>
                                        {isToday && (
                                          <div className="text-xs text-orange-600 font-bold mt-1">HOY</div>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                                {availableDates.length > 0 && (
                                  <p className="text-xs text-gray-500 mt-2">
                                    💡 Selecciona el día que mejor represente tu progreso actual
                                  </p>
                                )}
                              </div>
                            </div>
                          )}

                        {/* Step 2: Main Data - más compacto */}
                          {currentStep === 2 && (
                            <div className="space-y-4 animate-fade-in">
                              <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                                <div className="flex items-center gap-2 mb-3">
                                  <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                                    <span className="text-white text-xs font-bold">⚖️</span>
                                  </div>
                                  <h5 className="font-semibold text-blue-900 text-sm">Peso corporal</h5>
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="peso" className="text-xs font-medium text-blue-800">
                                    Peso actual (kg) *
                                  </Label>
                                  <Input
                                    id="peso"
                                    type="number"
                                    step="0.1"
                                    placeholder="70.5"
                                    value={formData.peso}
                                    onChange={(e) => setFormData({...formData, peso: e.target.value})}
                                    required
                                    className="text-center text-lg font-bold border-blue-200 focus:border-blue-400 bg-white h-10"
                                  />
                                </div>
                              </div>

                              <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                                <div className="flex items-center gap-2 mb-3">
                                  <div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center">
                                    <span className="text-white text-xs font-bold">📊</span>
                                  </div>
                                  <h5 className="font-semibold text-purple-900 text-sm">Composición corporal</h5>
                                  <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">opcional</span>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <Label htmlFor="porcentajeGrasa" className="text-xs font-medium text-purple-800">
                                      % Grasa corporal
                                    </Label>
                                    <Input
                                      id="porcentajeGrasa"
                                      type="number"
                                      step="0.1"
                                      placeholder="15.5"
                                      value={formData.porcentajeGrasa}
                                      onChange={(e) => setFormData({...formData, porcentajeGrasa: e.target.value})}
                                      className="text-center border-purple-200 focus:border-purple-400 bg-white h-9"
                                    />
                                  </div>
                                  <div>
                                    <Label htmlFor="masa_muscular" className="text-xs font-medium text-purple-800">
                                      Masa muscular (kg)
                                    </Label>
                                    <Input
                                      id="masa_muscular"
                                      type="number"
                                      step="0.1"
                                      placeholder="45.2"
                                      value={formData.masa_muscular}
                                      onChange={(e) => setFormData({...formData, masa_muscular: e.target.value})}
                                      className="text-center border-purple-200 focus:border-purple-400 bg-white h-9"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                        {/* Step 3: Body Measurements - más compacto */}
                          {currentStep === 3 && (
                            <div className="space-y-4 animate-fade-in">
                              <div className="bg-green-50 rounded-xl p-4 border border-green-100">
                                <div className="flex items-center gap-2 mb-3">
                                  <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center">
                                    <span className="text-white text-xs font-bold">📏</span>
                                  </div>
                                  <h5 className="font-semibold text-green-900 text-sm">Medidas corporales</h5>
                                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">opcional</span>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <Label htmlFor="cintura" className="text-xs font-medium text-green-800">
                                      Cintura (cm)
                                    </Label>
                                    <Input
                                      id="cintura"
                                      type="number"
                                      step="0.1"
                                      placeholder="80"
                                      value={formData.cintura}
                                      onChange={(e) => setFormData({...formData, cintura: e.target.value})}
                                      className="text-center border-green-200 focus:border-green-400 bg-white h-9"
                                    />
                                  </div>
                                  <div>
                                    <Label htmlFor="brazo" className="text-xs font-medium text-green-800">
                                      Brazo (cm)
                                    </Label>
                                    <Input
                                      id="brazo"
                                      type="number"
                                      step="0.1"
                                      placeholder="35"
                                      value={formData.brazo}
                                      onChange={(e) => setFormData({...formData, brazo: e.target.value})}
                                      className="text-center border-green-200 focus:border-green-400 bg-white h-9"
                                    />
                                  </div>
                                  <div>
                                    <Label htmlFor="pecho" className="text-xs font-medium text-green-800">
                                      Pecho (cm)
                                    </Label>
                                    <Input
                                      id="pecho"
                                      type="number"
                                      step="0.1"
                                      placeholder="100"
                                      value={formData.pecho}
                                      onChange={(e) => setFormData({...formData, pecho: e.target.value})}
                                      className="text-center border-green-200 focus:border-green-400 bg-white h-9"
                                    />
                                  </div>
                                  <div>
                                    <Label htmlFor="muslo" className="text-xs font-medium text-green-800">
                                      Muslo (cm)
                                    </Label>
                                    <Input
                                      id="muslo"
                                      type="number"
                                      step="0.1"
                                      placeholder="55"
                                      value={formData.muslo}
                                      onChange={(e) => setFormData({...formData, muslo: e.target.value})}
                                      className="text-center border-green-200 focus:border-green-400 bg-white h-9"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Step 4: Notes - más compacto */}
                          {currentStep === 4 && (
                            <div className="space-y-4 animate-fade-in">
                              <div className="bg-orange-50 rounded-xl p-4 border border-orange-100">
                                <div className="flex items-center gap-2 mb-3">
                                  <div className="w-6 h-6 bg-orange-600 rounded-full flex items-center justify-center">
                                    <span className="text-white text-xs font-bold">📝</span>
                                  </div>
                                  <h5 className="font-semibold text-orange-900 text-sm">Notas y comentarios</h5>
                                  <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">opcional</span>
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="notas" className="text-xs font-medium text-orange-800">
                                    ¿Cómo te sientes hoy?
                                  </Label>
                                  <Textarea
                                    id="notas"
                                    placeholder="Describe tu estado de ánimo, nivel de energía, calidad del sueño, o cualquier observación importante..."
                                    value={formData.notas}
                                    onChange={(e) => setFormData({...formData, notas: e.target.value})}
                                    className="text-sm resize-none border-orange-200 focus:border-orange-400 bg-white h-20"
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Navigation Buttons - dentro del form */}
                          <div className="flex gap-2 pt-3 mt-3 border-t border-gray-100">
                            {currentStep > 1 && (
                              <Button 
                                type="button" 
                                variant="outline" 
                                onClick={prevStep}
                                className="flex-1 bg-white border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl h-10"
                              >
                                <ChevronLeft className="w-4 h-4 mr-1" />
                                Anterior
                              </Button>
                            )}

                            {currentStep < 4 ? (
                              <Button 
                                type="button" 
                                onClick={nextStep}
                                disabled={!isStepComplete(currentStep)}
                                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl h-10 shadow-md"
                              >
                                Siguiente
                                <ChevronRight className="w-4 h-4 ml-1" />
                              </Button>
                            ) : (
                              <Button 
                                type="submit" 
                                disabled={addProgressMutation.isPending}
                                className="flex-1 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white rounded-xl h-10 shadow-md"
                              >
                                {addProgressMutation.isPending ? (
                                  <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span className="text-sm">{isEditMode ? "Actualizando..." : "Guardando..."}</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4" />
                                    <span className="text-sm">{isEditMode ? "Actualizar" : "Guardar"}</span>
                                  </div>
                                )}
                              </Button>
                            )}
                          </div>
                        </form>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>

          {hasData ? (
            <div className="space-y-6">
              {/* Stats Cards Row */}
              <div className="grid grid-cols-3 gap-4">
                <Card className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 text-white border-0 shadow-sm">
                  <div className="text-center">
                    <p className="text-xs opacity-90 mb-1">Peso Inicial</p>
                    <p className="text-lg font-bold">{stats.initial} kg</p>
                  </div>
                </Card>

                <Card className="bg-white border border-gray-200 p-4 shadow-sm">
                  <div className="text-center">
                    <p className="text-xs text-gray-600 mb-1">Peso Actual</p>
                    <p className="text-lg font-bold text-gray-900">{stats.current} kg</p>
                  </div>
                </Card>

                <Card className={`p-4 border-0 shadow-sm ${
                  stats.trend === 'down' ? 'bg-gradient-to-r from-green-500 to-green-600 text-white' : 
                  stats.trend === 'up' ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white' : 
                  'bg-white border border-gray-200'
                }`}>
                  <div className="text-center">
                    <p className={`text-xs mb-1 ${
                      stats.trend === 'down' || stats.trend === 'up' ? 'opacity-90' : 'text-gray-600'
                    }`}>Cambio</p>
                    <div className="flex items-center justify-center gap-1">
                      {stats.trend === 'up' ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : stats.trend === 'down' ? (
                        <TrendingDown className="w-3 h-3" />
                      ) : (
                        <Minus className="w-3 h-3 text-gray-600" />
                      )}
                      <span className={`text-sm font-bold ${
                        stats.trend === 'down' || stats.trend === 'up' ? '' : 'text-gray-900'
                      }`}>
                        {stats.change > 0 ? '+' : ''}{stats.change.toFixed(1)} kg
                      </span>
                    </div>
                    <p className={`text-xs ${
                      stats.trend === 'down' || stats.trend === 'up' ? 'opacity-80' : 'text-gray-600'
                    }`}>
                      {stats.change !== 0 ? (
                        `${Math.abs((stats.change / stats.initial) * 100).toFixed(1)}%`
                      ) : '0%'}
                    </p>
                  </div>
                </Card>
              </div>

              {/* Next Progress Alert */}
              {!canAdd && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <Calendar className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-amber-900 mb-2">Próximo registro disponible</h4>
                      <p className="text-sm text-amber-800 mb-3">
                        Para obtener resultados más precisos y seguir un progreso consistente, 
                        recomendamos esperar 15 días entre registros.
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-amber-700 font-medium bg-amber-100 px-2 py-1 rounded-full">
                          Último registro: {recentDate}
                        </span>
                      </div>
                    </div>
                    <div className="text-right text-amber-800">
                      <div className="text-3xl font-bold">{daysUntilNext}</div>
                      <div className="text-xs">días restantes</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="h-64 bg-white rounded-2xl p-4 border border-gray-200">
                <Line data={chartData} options={chartOptions} />
              </div>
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