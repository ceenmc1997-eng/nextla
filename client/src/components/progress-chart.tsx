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
import { Plus, TrendingDown, TrendingUp, ArrowLeft, ArrowRight, Scale, Ruler, BarChart3, StickyNote, Calendar, Target, Percent, Dumbbell } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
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
  const [currentStep, setCurrentStep] = useState(1);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingProgressId, setEditingProgressId] = useState<number | null>(null);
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
  const totalSteps = 4;

  const { data: progreso, isLoading } = useQuery({
    queryKey: [`/api/progreso/${userId}`],
    enabled: !!userId
  });

  const addProgressMutation = useMutation({
    mutationFn: async (data: any) => {
      const endpoint = isEditMode ? `/api/progreso/${editingProgressId}` : "/api/progreso";
      const method = isEditMode ? "PUT" : "POST";
      const res = await apiRequest(method, endpoint, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/progreso/${userId}`] });
      setIsDialogOpen(false);
      setCurrentStep(1);
      setIsEditMode(false);
      setEditingProgressId(null);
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
        title: isEditMode ? "¡Progreso actualizado!" : "¡Progreso registrado!",
        description: isEditMode ? "Tu progreso ha sido actualizado exitosamente." : "Tu progreso ha sido guardado exitosamente."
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

  const nextStep = () => {
    if (currentStep === 1 && !formData.peso) {
      toast({
        title: "Campo requerido",
        description: "El peso es necesario para continuar.",
        variant: "destructive"
      });
      return;
    }

    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit(new Event('submit') as any);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const progress = (currentStep / totalSteps) * 100;

  // Verificar si hay un registro en los últimos 7 días
  const getWeeklyProgressStatus = () => {
    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) {
      return { canCreateNew: true, recentProgress: null, daysRemaining: 0 };
    }

    const now = new Date();
    const recentProgress = progreso.find(p => {
      const progressDate = new Date(p.fecha);
      const daysDiff = Math.floor((now.getTime() - progressDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysDiff < 7;
    });

    if (recentProgress) {
      const progressDate = new Date(recentProgress.fecha);
      const daysDiff = Math.floor((now.getTime() - progressDate.getTime()) / (1000 * 60 * 60 * 24));
      const daysRemaining = 7 - daysDiff;
      return { canCreateNew: false, recentProgress, daysRemaining };
    }

    return { canCreateNew: true, recentProgress: null, daysRemaining: 0 };
  };

  const weeklyStatus = getWeeklyProgressStatus();

  const handleEditProgress = () => {
    if (weeklyStatus.recentProgress) {
      setIsEditMode(true);
      setEditingProgressId(weeklyStatus.recentProgress.id);

      // Cargar datos del progreso existente
      const progress = weeklyStatus.recentProgress;
      setFormData({
        peso: progress.peso || "",
        porcentajeGrasa: progress.porcentajeGrasa || "",
        masa_muscular: progress.masa_muscular || "",
        brazo: progress.medidas?.brazo || "",
        pecho: progress.medidas?.pecho || "",
        cintura: progress.medidas?.cintura || "",
        cadera: progress.medidas?.cadera || "",
        muslo: progress.medidas?.muslo || "",
        notas: progress.notas || "",
        fecha: new Date(progress.fecha).toISOString().split('T')[0]
      });

      setIsDialogOpen(true);
    }
  };

  const handleNewProgress = () => {
    setIsEditMode(false);
    setEditingProgressId(null);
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
    setIsDialogOpen(true);
  };

  const getStepTitle = () => {
    switch (currentStep) {
      case 1: return "Información básica";
      case 2: return "Medidas corporales";
      case 3: return "Composición corporal";
      case 4: return "Notas adicionales";
      default: return "";
    }
  };

  const getStepIcon = () => {
    switch (currentStep) {
      case 1: return <Scale className="w-6 h-6" />;
      case 2: return <Ruler className="w-6 h-6" />;
      case 3: return <BarChart3 className="w-6 h-6" />;
      case 4: return <StickyNote className="w-6 h-6" />;
      default: return <Target className="w-6 h-6" />;
    }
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

    const sortedProgreso = [...progreso]
      .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
      .slice(-10);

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
          <div className="progress-header">
            <h3 className="progress-title text-lg font-bold text-foreground mb-4 text-center">Progreso de Peso</h3>
            <div className="mobile-button-stack">
              {weeklyStatus.canCreateNew && (
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      onClick={handleNewProgress}
                      className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Registrar progreso
                    </Button>
                  </DialogTrigger>
                <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto sm:max-w-lg mx-4 my-8 dialog-content-mobile rounded-2xl">
                  <div className="space-y-6">
                    {/* Header del step */}
                    <div className="text-center space-y-4">
                      <div className={`w-16 h-16 bg-gradient-to-r ${isEditMode ? 'from-orange-500 to-red-600' : 'from-blue-500 to-purple-600'} rounded-2xl flex items-center justify-center mx-auto text-white`}>
                        {getStepIcon()}
                      </div>
                      <div>
                        <h2 className="text-xl font-bold">
                          {isEditMode ? `Editar ${getStepTitle().toLowerCase()}` : getStepTitle()}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                          {isEditMode ? "Modificando progreso de esta semana" : `Paso ${currentStep} de ${totalSteps}`}
                        </p>
                      </div>
                      <Progress value={progress} className="w-full" />
                    </div>

                    {/* Contenido del formulario basado en el step actual */}
                    <div className="space-y-4">
                      <form onSubmit={handleSubmit} className="space-y-4">
                        {currentStep === 1 && (
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Peso actual (kg) *
                              </label>
                              <Input
                                type="number"
                                step="0.1"
                                value={formData.peso}
                                onChange={(e) => setFormData({ ...formData, peso: e.target.value })}
                                placeholder="70.5"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Fecha de registro
                              </label>
                              <Input
                                type="date"
                                value={formData.fecha}
                                onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                              />
                            </div>
                          </div>
                        )}

                        {currentStep === 2 && (
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Brazo (cm)
                              </label>
                              <Input
                                type="number"
                                step="0.1"
                                value={formData.brazo}
                                onChange={(e) => setFormData({ ...formData, brazo: e.target.value })}
                                placeholder="30.0"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Pecho (cm)
                              </label>
                              <Input
                                type="number"
                                step="0.1"
                                value={formData.pecho}
                                onChange={(e) => setFormData({ ...formData, pecho: e.target.value })}
                                placeholder="95.0"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Cintura (cm)
                              </label>
                              <Input
                                type="number"
                                step="0.1"
                                value={formData.cintura}
                                onChange={(e) => setFormData({ ...formData, cintura: e.target.value })}
                                placeholder="80.0"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Cadera (cm)
                              </label>
                              <Input
                                type="number"
                                step="0.1"
                                value={formData.cadera}
                                onChange={(e) => setFormData({ ...formData, cadera: e.target.value })}
                                placeholder="95.0"
                              />
                            </div>
                            <div className="col-span-2">
                              <label className="block text-sm font-medium mb-2">
                                Muslo (cm)
                              </label>
                              <Input
                                type="number"
                                step="0.1"
                                value={formData.muslo}
                                onChange={(e) => setFormData({ ...formData, muslo: e.target.value })}
                                placeholder="55.0"
                              />
                            </div>
                          </div>
                        )}

                        {currentStep === 3 && (
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Porcentaje de grasa corporal (%)
                              </label>
                              <Input
                                type="number"
                                step="0.1"
                                value={formData.porcentajeGrasa}
                                onChange={(e) => setFormData({ ...formData, porcentajeGrasa: e.target.value })}
                                placeholder="15.5"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Masa muscular (kg)
                              </label>
                              <Input
                                type="number"
                                step="0.1"
                                value={formData.masa_muscular}
                                onChange={(e) => setFormData({ ...formData, masa_muscular: e.target.value })}
                                placeholder="45.0"
                              />
                            </div>
                          </div>
                        )}

                        {currentStep === 4 && (
                          <div>
                            <label className="block text-sm font-medium mb-2">
                              Notas adicionales
                            </label>
                            <Textarea
                              value={formData.notas}
                              onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                              placeholder="¿Cómo te sientes? ¿Algún cambio notable?"
                              rows={4}
                            />
                          </div>
                        )}

                        {/* Botones de navegación */}
                        <div className="flex flex-col gap-3 pt-6">
                          {currentStep > 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handlePrevious}
                              className="w-full"
                            >
                              <ChevronLeft className="w-4 h-4 mr-2" />
                              Anterior
                            </Button>
                          )}
                          
                          {currentStep < totalSteps ? (
                            <Button
                              type="button"
                              onClick={handleNext}
                              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                            >
                              Siguiente
                              <ChevronRight className="w-4 h-4 ml-2" />
                            </Button>
                          ) : (
                            <Button
                              type="submit"
                              disabled={createMutation.isPending || updateMutation.isPending}
                              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                            >
                              {createMutation.isPending || updateMutation.isPending && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              )}
                              {isEditMode ? "Actualizar progreso" : "Guardar progreso"}nt-bold">
                          {isEditMode ? `Editar ${getStepTitle().toLowerCase()}` : getStepTitle()}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                          {isEditMode ? "Modificando progreso de esta semana" : `Paso ${currentStep} de ${totalSteps}`}
                        </p>
                      </div>
                      <Progress value={progress} className="w-full" />
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                      {/* Paso 1: Información básica */}
                      {currentStep === 1 && (
                        <div className="space-y-6 animate-fade-in">
                          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-100">
                            <div className="flex items-center gap-3 mb-4">
                              <Calendar className="w-5 h-5 text-blue-600" />
                              <Label htmlFor="fecha" className="text-sm font-medium text-blue-900">
                                Fecha del registro
                              </Label>
                            </div>
                            <Input
                              id="fecha"
                              type="date"
                              value={formData.fecha}
                              onChange={(e) => setFormData({...formData, fecha: e.target.value})}
                              required
                              className="bg-white/80 border-0 shadow-sm"
                            />
                          </div>

                          <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl border border-green-100">
                            <div className="flex items-center gap-3 mb-4">
                              <Scale className="w-5 h-5 text-green-600" />
                              <Label htmlFor="peso" className="text-sm font-medium text-green-900">
                                Peso actual
                              </Label>
                              <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                                Requerido
                              </span>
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
                                className="h-14 text-xl font-semibold bg-white/80 border-0 shadow-sm rounded-lg pr-12"
                              />
                              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-lg font-medium text-gray-500">kg</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Paso 2: Medidas corporales principales */}
                      {currentStep === 2 && (
                        <div className="space-y-6 animate-fade-in">
                          <div className="text-center mb-6">
                            <p className="text-sm text-muted-foreground">
                              Agrega las medidas de las partes del cuerpo que quieras monitorear
                            </p>
                          </div>

                          <div className="grid gap-6">
                            <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                              <div className="flex items-center gap-2 mb-3">
                                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                                <span className="font-medium text-orange-900">Cintura</span>
                              </div>
                              <div className="relative">
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="85.0"
                                  value={formData.cintura}
                                  onChange={(e) => setFormData({...formData, cintura: e.target.value})}
                                  className="h-12 bg-white/80 border-0 rounded-lg pr-12"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">cm</span>
                              </div>
                            </div>

                            <div className="bg-purple-50 p-4 rounded-xl border border-purple-100">
                              <div className="flex items-center gap-2 mb-3">
                                <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                                <span className="font-medium text-purple-900">Brazo</span>
                              </div>
                              <div className="relative">
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="32.0"
                                  value={formData.brazo}
                                  onChange={(e) => setFormData({...formData, brazo: e.target.value})}
                                  className="h-12 bg-white/80 border-0 rounded-lg pr-12"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">cm</span>
                              </div>
                            </div>

                            <div className="bg-teal-50 p-4 rounded-xl border border-teal-100">
                              <div className="flex items-center gap-2 mb-3">
                                <div className="w-3 h-3 bg-teal-500 rounded-full"></div>
                                <span className="font-medium text-teal-900">Muslo</span>
                              </div>
                              <div className="relative">
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="58.0"
                                  value={formData.muslo}
                                  onChange={(e) => setFormData({...formData, muslo: e.target.value})}
                                  className="h-12 bg-white/80 border-0 rounded-lg pr-12"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">cm</span>
                              </div>
                            </div>
                          </div>

                          <details className="bg-gray-50 rounded-lg">
                            <summary className="cursor-pointer p-4 text-sm font-medium text-gray-700 hover:text-gray-900">
                              + Medidas adicionales (opcional)
                            </summary>
                            <div className="px-4 pb-4 space-y-4">
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <Label className="text-xs text-gray-600">Pecho</Label>
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="cm"
                                    value={formData.pecho}
                                    onChange={(e) => setFormData({...formData, pecho: e.target.value})}
                                    className="mt-1 text-sm h-10"
                                  />
                                </div>
                                <div>
                                  <Label className="text-xs text-gray-600">Cadera</Label>
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="cm"
                                    value={formData.cadera}
                                    onChange={(e) => setFormData({...formData, cadera: e.target.value})}
                                    className="mt-1 text-sm h-10"
                                  />
                                </div>
                              </div>
                            </div>
                          </details>
                        </div>
                      )}

                      {/* Paso 3: Composición corporal */}
                      {currentStep === 3 && (
                        <div className="space-y-6 animate-fade-in">
                          <div className="text-center mb-6">
                            <p className="text-sm text-muted-foreground">
                              Datos de composición corporal (requiere equipo especializado)
                            </p>
                          </div>

                          <div className="grid gap-6">
                            <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                              <div className="flex items-center gap-2 mb-3">
                                <Percent className="w-4 h-4 text-red-600" />
                                <span className="font-medium text-red-900">Porcentaje de grasa</span>
                              </div>
                              <div className="relative">
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="15.5"
                                  value={formData.porcentajeGrasa}
                                  onChange={(e) => setFormData({...formData, porcentajeGrasa: e.target.value})}
                                  className="h-12 bg-white/80 border-0 rounded-lg pr-12"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">%</span>
                              </div>
                            </div>

                            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                              <div className="flex items-center gap-2 mb-3">
                                <Dumbbell className="w-4 h-4 text-blue-600" />
                                <span className="font-medium text-blue-900">Masa muscular</span>
                              </div>
                              <div className="relative">
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="45.2"
                                  value={formData.masa_muscular}
                                  onChange={(e) => setFormData({...formData, masa_muscular: e.target.value})}
                                  className="h-12 bg-white/80 border-0 rounded-lg pr-12"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">kg</span>
                              </div>
                            </div>
                          </div>

                          <div className="bg-amber-50 p-4 rounded-lg border border-amber-100">
                            <p className="text-xs text-amber-800">
                              💡 <strong>Tip:</strong> Estos datos son más precisos cuando se obtienen con básculas de bioimpedancia o métodos profesionales.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Paso 4: Notas adicionales */}
                      {currentStep === 4 && (
                        <div className="space-y-6 animate-fade-in">
                          <div className="text-center mb-6">
                            <p className="text-sm text-muted-foreground">
                              Agrega cualquier observación o comentario sobre tu progreso
                            </p>
                          </div>

                          <div className="bg-green-50 p-4 rounded-xl border border-green-100">
                            <div className="flex items-center gap-2 mb-3">
                              <StickyNote className="w-4 h-4 text-green-600" />
                              <span className="font-medium text-green-900">Notas y observaciones</span>
                            </div>
                            <Textarea
                              placeholder="Ej: Me siento más fuerte, he notado más definición en los brazos..."
                              value={formData.notas}
                              onChange={(e) => setFormData({...formData, notas: e.target.value})}
                              className="bg-white/80 border-0 rounded-lg min-h-[100px] resize-none"
                            />
                          </div>

                          {/* Resumen */}
                          <div className="bg-gray-50 p-4 rounded-xl">
                            <h4 className="font-medium text-gray-900 mb-3">Resumen de tu registro:</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Fecha:</span>
                                <span className="font-medium">{formData.fecha}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Peso:</span>
                                <span className="font-medium">{formData.peso} kg</span>
                              </div>
                              {formData.cintura && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Cintura:</span>
                                  <span className="font-medium">{formData.cintura} cm</span>
                                </div>
                              )}
                              {formData.brazo && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Brazo:</span>
                                  <span className="font-medium">{formData.brazo} cm</span>
                                </div>
                              )}
                              {formData.porcentajeGrasa && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">% Grasa:</span>
                                  <span className="font-medium">{formData.porcentajeGrasa}%</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Botones de navegación */}
                      <div className="flex justify-between pt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={prevStep}
                          disabled={currentStep === 1}
                          className="flex items-center gap-2"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          Anterior
                        </Button>

                        <Button
                          type="button"
                          onClick={nextStep}
                          disabled={addProgressMutation.isPending}
                          className={`flex items-center gap-2 ${
                            currentStep === totalSteps 
                              ? 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700' 
                              : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700'
                          }`}
                        >
                          {addProgressMutation.isPending ? (
                            isEditMode ? "Actualizando..." : "Guardando..."
                          ) : currentStep === totalSteps ? (
                            <>
                              {isEditMode ? "Actualizar progreso" : "Guardar registro"}
                              <Target className="w-4 h-4" />
                            </>
                          ) : (
                            <>
                              Siguiente
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </Button>
                      </div>
                    </form>
                  </div>
                </DialogContent>
              </Dialog>
              )}

              {!weeklyStatus.canCreateNew && weeklyStatus.recentProgress && (
                <Button 
                  variant="outline" 
                  onClick={handleEditProgress}
                  className="w-full border-orange-500 text-orange-600 hover:bg-orange-50"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Editar progreso
                </Button>
              )}
            </div>
          </div>

          {!weeklyStatus.canCreateNew && (
            <div className="w-full bg-gray-100 rounded-lg p-3 text-center mb-4">
              <p className="text-sm text-gray-600 font-medium">
                Próximo registro en {weeklyStatus.daysRemaining} día{weeklyStatus.daysRemaining !== 1 ? 's' : ''}
              </p>
            </div>
          )}

          {/* Mensaje de notificación semanal */}
          {!weeklyStatus.canCreateNew && weeklyStatus.recentProgress && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-4 h-4 text-amber-600" />
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-amber-900 mb-1">
                    Ya registraste tu progreso esta semana
                  </h4>
                  <p className="text-sm text-amber-700 mb-2">
                    Registraste tu progreso el {new Date(weeklyStatus.recentProgress.fecha).toLocaleDateString('es-ES')}. 
                    Podrás registrar uno nuevo en {weeklyStatus.daysRemaining} día(s).
                  </p>
                  <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={handleEditProgress}
                        className="border-amber-500 text-amber-700 hover:bg-amber-100"
                      >
                        Editar progreso actual
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="w-[90vw] max-w-lg mx-auto max-h-[85vh] overflow-y-auto rounded-2xl">
                      <div className="space-y-6">
                        {/* Header del step */}
                        <div className="text-center space-y-4">
                          <div className={`w-16 h-16 bg-gradient-to-r ${isEditMode ? 'from-orange-500 to-red-600' : 'from-blue-500 to-purple-600'} rounded-2xl flex items-center justify-center mx-auto text-white`}>
                            {getStepIcon()}
                          </div>
                          <div>
                            <h2 className="text-xl font-bold">
                              {isEditMode ? `Editar ${getStepTitle().toLowerCase()}` : getStepTitle()}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                              {isEditMode ? "Modificando progreso de esta semana" : `Paso ${currentStep} de ${totalSteps}`}
                            </p>
                          </div>
                          <Progress value={progress} className="w-full" />
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                          {/* Paso 1: Información básica */}
                          {currentStep === 1 && (
                            <div className="space-y-6 animate-fade-in">
                              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-100">
                                <div className="flex items-center gap-3 mb-4">
                                  <Calendar className="w-5 h-5 text-blue-600" />
                                  <Label htmlFor="fecha" className="text-sm font-medium text-blue-900">
                                    Fecha del registro
                                  </Label>
                                </div>
                                <Input
                                  id="fecha"
                                  type="date"
                                  value={formData.fecha}
                                  onChange={(e) => setFormData({...formData, fecha: e.target.value})}
                                  required
                                  className="bg-white/80 border-0 shadow-sm"
                                />
                              </div>

                              <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl border border-green-100">
                                <div className="flex items-center gap-3 mb-4">
                                  <Scale className="w-5 h-5 text-green-600" />
                                  <Label htmlFor="peso" className="text-sm font-medium text-green-900">
                                    Peso actual
                                  </Label>
                                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                                    Requerido
                                  </span>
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
                                    className="h-14 text-xl font-semibold bg-white/80 border-0 shadow-sm rounded-lg pr-12"
                                  />
                                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-lg font-medium text-gray-500">kg</span>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Paso 2: Medidas corporales principales */}
                          {currentStep === 2 && (
                            <div className="space-y-6 animate-fade-in">
                              <div className="text-center mb-6">
                                <p className="text-sm text-muted-foreground">
                                  Agrega las medidas de las partes del cuerpo que quieras monitorear
                                </p>
                              </div>

                              <div className="grid gap-6">
                                <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                                  <div className="flex items-center gap-2 mb-3">
                                    <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                                    <span className="font-medium text-orange-900">Cintura</span>
                                  </div>
                                  <div className="relative">
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="85.0"
                                      value={formData.cintura}
                                      onChange={(e) => setFormData({...formData, cintura: e.target.value})}
                                      className="h-12 bg-white/80 border-0 rounded-lg pr-12"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">cm</span>
                                  </div>
                                </div>

                                <div className="bg-purple-50 p-4 rounded-xl border border-purple-100">
                                  <div className="flex items-center gap-2 mb-3">
                                    <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                                    <span className="font-medium text-purple-900">Brazo</span>
                                  </div>
                                  <div className="relative">
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="32.0"
                                      value={formData.brazo}
                                      onChange={(e) => setFormData({...formData, brazo: e.target.value})}
                                      className="h-12 bg-white/80 border-0 rounded-lg pr-12"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">cm</span>
                                  </div>
                                </div>

                                <div className="bg-teal-50 p-4 rounded-xl border border-teal-100">
                                  <div className="flex items-center gap-2 mb-3">
                                    <div className="w-3 h-3 bg-teal-500 rounded-full"></div>
                                    <span className="font-medium text-teal-900">Muslo</span>
                                  </div>
                                  <div className="relative">
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="58.0"
                                      value={formData.muslo}
                                      onChange={(e) => setFormData({...formData, muslo: e.target.value})}
                                      className="h-12 bg-white/80 border-0 rounded-lg pr-12"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">cm</span>
                                  </div>
                                </div>
                              </div>

                              <details className="bg-gray-50 rounded-lg">
                                <summary className="cursor-pointer p-4 text-sm font-medium text-gray-700 hover:text-gray-900">
                                  + Medidas adicionales (opcional)
                                </summary>
                                <div className="px-4 pb-4 space-y-4">
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <Label className="text-xs text-gray-600">Pecho</Label>
                                      <Input
                                        type="number"
                                        step="0.1"
                                        placeholder="cm"
                                        value={formData.pecho}
                                        onChange={(e) => setFormData({...formData, pecho: e.target.value})}
                                        className="mt-1 text-sm h-10"
                                      />
                                    </div>
                                    <div>
                                      <Label className="text-xs text-gray-600">Cadera</Label>
                                      <Input
                                        type="number"
                                        step="0.1"
                                        placeholder="cm"
                                        value={formData.cadera}
                                        onChange={(e) => setFormData({...formData, cadera: e.target.value})}
                                        className="mt-1 text-sm h-10"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </details>
                            </div>
                          )}

                          {/* Paso 3: Composición corporal */}
                          {currentStep === 3 && (
                            <div className="space-y-6 animate-fade-in">
                              <div className="text-center mb-6">
                                <p className="text-sm text-muted-foreground">
                                  Datos de composición corporal (requiere equipo especializado)
                                </p>
                              </div>

                              <div className="grid gap-6">
                                <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                                  <div className="flex items-center gap-2 mb-3">
                                    <Percent className="w-4 h-4 text-red-600" />
                                    <span className="font-medium text-red-900">Porcentaje de grasa</span>
                                  </div>
                                  <div className="relative">
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="15.5"
                                      value={formData.porcentajeGrasa}
                                      onChange={(e) => setFormData({...formData, porcentajeGrasa: e.target.value})}
                                      className="h-12 bg-white/80 border-0 rounded-lg pr-12"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">%</span>
                                  </div>
                                </div>

                                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                                  <div className="flex items-center gap-2 mb-3">
                                    <Dumbbell className="w-4 h-4 text-blue-600" />
                                    <span className="font-medium text-blue-900">Masa muscular</span>
                                  </div>
                                  <div className="relative">
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="45.2"
                                      value={formData.masa_muscular}
                                      onChange={(e) => setFormData({...formData, masa_muscular: e.target.value})}
                                      className="h-12 bg-white/80 border-0 rounded-lg pr-12"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">kg</span>
                                  </div>
                                </div>
                              </div>

                              <div className="bg-amber-50 p-4 rounded-lg border border-amber-100">
                                <p className="text-xs text-amber-800">
                                  💡 <strong>Tip:</strong> Estos datos son más precisos cuando se obtienen con básculas de bioimpedancia o métodos profesionales.
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Paso 4: Notas adicionales */}
                          {currentStep === 4 && (
                            <div className="space-y-6 animate-fade-in">
                              <div className="text-center mb-6">
                                <p className="text-sm text-muted-foreground">
                                  Agrega cualquier observación o comentario sobre tu progreso
                                </p>
                              </div>

                              <div className="bg-green-50 p-4 rounded-xl border border-green-100">
                                <div className="flex items-center gap-2 mb-3">
                                  <StickyNote className="w-4 h-4 text-green-600" />
                                  <span className="font-medium text-green-900">Notas y observaciones</span>
                                </div>
                                <Textarea
                                  placeholder="Ej: Me siento más fuerte, he notado más definición en los brazos..."
                                  value={formData.notas}
                                  onChange={(e) => setFormData({...formData, notas: e.target.value})}
                                  className="bg-white/80 border-0 rounded-lg min-h-[100px] resize-none"
                                />
                              </div>

                              {/* Resumen */}
                              <div className="bg-gray-50 p-4 rounded-xl">
                                <h4 className="font-medium text-gray-900 mb-3">Resumen de tu registro:</h4>
                                <div className="space-y-2 text-sm">
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Fecha:</span>
                                    <span className="font-medium">{formData.fecha}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Peso:</span>
                                    <span className="font-medium">{formData.peso} kg</span>
                                  </div>
                                  {formData.cintura && (
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Cintura:</span>
                                      <span className="font-medium">{formData.cintura} cm</span>
                                    </div>
                                  )}
                                  {formData.brazo && (
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Brazo:</span>
                                      <span className="font-medium">{formData.brazo} cm</span>
                                    </div>
                                  )}
                                  {formData.porcentajeGrasa && (
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">% Grasa:</span>
                                      <span className="font-medium">{formData.porcentajeGrasa}%</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Botones de navegación */}
                          <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:justify-between">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={prevStep}
                              disabled={currentStep === 1}
                              className="w-full sm:w-auto flex items-center justify-center gap-2 order-2 sm:order-1"
                            >
                              <ArrowLeft className="w-4 h-4" />
                              Anterior
                            </Button>

                            <Button
                              type="button"
                              onClick={nextStep}
                              disabled={addProgressMutation.isPending}
                              className={`w-full sm:w-auto flex items-center justify-center gap-2 order-1 sm:order-2 ${
                                currentStep === totalSteps 
                                  ? 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700' 
                                  : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700'
                              }`}
                            >
                              {addProgressMutation.isPending ? (
                                isEditMode ? "Actualizando..." : "Guardando..."
                              ) : currentStep === totalSteps ? (
                                <>
                                  {isEditMode ? "Actualizar progreso" : "Guardar registro"}
                                  <Target className="w-4 h-4" />
                                </>
                              ) : (
                                <>
                                  Siguiente
                                  <ArrowRight className="w-4 h-4" />
                                </>
                              )}
                            </Button>
                          </div>
                        </form>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </div>
          )}

          {!hasData ? (
            <div className="text-center py-8">
              <div className="w-24 h-24 bg-gradient-to-r from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="w-12 h-12 text-blue-500" />
              </div>
              <p className="text-muted-foreground mb-4">
                Aún no has registrado tu progreso. ¡Comienza a hacer seguimiento de tus resultados!
              </p>
              <Button 
                onClick={handleNewProgress}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
              >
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