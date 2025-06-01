import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, TrendingUp, TrendingDown, Edit2, Trash2, Scale, Target, Calendar, Activity, Zap, Timer, User, BarChart3 } from "lucide-react";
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
  Filler,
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
  Legend,
  Filler
);

interface ProgressChartProps {
  userId: number;
}

export default function ProgressChart({ userId }: ProgressChartProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingProgress, setEditingProgress] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    peso: "",
    porcentajeGrasa: "",
    masa_muscular: "",
    brazo: "",
    pecho: "",
    cintura: "",
    cadera: "",
    muslo: "",
    notas: ""
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: progreso, isLoading } = useQuery({
    queryKey: ["/api/progreso", userId],
    queryFn: () => fetch(`/api/progreso/${userId}`).then(res => res.json()),
    enabled: !!userId
  });

  const hasData = progreso && Array.isArray(progreso) && progreso.length > 0;

  // Generar fechas disponibles (hoy y 5 días anteriores)
  const generateAvailableDates = () => {
    const dates = [];
    const today = new Date();
    
    for (let i = 0; i <= 5; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      dates.push({
        date: date.toISOString().split('T')[0],
        label: i === 0 ? 'Hoy' : i === 1 ? 'Ayer' : `Hace ${i} días`,
        dayName: date.toLocaleDateString('es-ES', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: i === 0
      });
    }
    return dates;
  };

  const availableDates = generateAvailableDates();

  useEffect(() => {
    if (!selectedDate) {
      setSelectedDate(availableDates[0].date);
    }
  }, [availableDates]);

  const canEditRecent = () => {
    if (!hasData) return false;
    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysDiff = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysDiff <= 7;
  };

  const canAddNewProgress = () => {
    if (!hasData) return true;
    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysDiff = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysDiff >= 15;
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
        title: isEditMode ? "Progreso actualizado" : "Progreso registrado",
        description: isEditMode ? "Datos actualizados correctamente" : "Nuevo registro guardado exitosamente"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: `No se pudo ${isEditMode ? 'actualizar' : 'guardar'} el progreso`,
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
        title: "Registro eliminado",
        description: "El progreso ha sido eliminado correctamente"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo eliminar el registro",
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
      notas: ""
    });
    setSelectedDate(availableDates[0].date);
    setCurrentStep(1);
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
      notas: mostRecent.notas || ""
    });

    setSelectedDate(new Date(mostRecent.fecha).toISOString().split('T')[0]);
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.peso || formData.peso.trim() === "") {
      toast({
        title: "Campo requerido",
        description: "El peso es obligatorio",
        variant: "destructive"
      });
      return;
    }

    const pesoNum = parseFloat(formData.peso);
    if (isNaN(pesoNum) || pesoNum <= 0 || pesoNum > 500) {
      toast({
        title: "Peso inválido",
        description: "Ingresa un peso válido entre 1 y 500 kg",
        variant: "destructive"
      });
      return;
    }

    const medidas = {
      brazo: formData.brazo ? parseFloat(formData.brazo) : null,
      pecho: formData.pecho ? parseFloat(formData.pecho) : null,
      cintura: formData.cintura ? parseFloat(formData.cintura) : null,
      cadera: formData.cadera ? parseFloat(formData.cadera) : null,
      muslo: formData.muslo ? parseFloat(formData.muslo) : null
    };

    const hasMeasurements = Object.values(medidas).some(val => val !== null);

    const progressData = {
      usuarioId: userId,
      peso: formData.peso.trim(),
      porcentajeGrasa: formData.porcentajeGrasa.trim() || null,
      masa_muscular: formData.masa_muscular.trim() || null,
      medidas: hasMeasurements ? medidas : null,
      notas: formData.notas.trim() || null,
      fecha: selectedDate
    };

    addProgressMutation.mutate(progressData);
  };

  const getProgressMetrics = () => {
    if (!hasData) {
      return {
        currentWeight: 0,
        previousWeight: 0,
        change: 0,
        trend: 'stable',
        lastEntry: null,
        totalEntries: 0
      };
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const currentWeight = parseFloat(sortedProgreso[sortedProgreso.length - 1].peso || '0');
    const previousWeight = sortedProgreso.length > 1 ? parseFloat(sortedProgreso[sortedProgreso.length - 2].peso || '0') : currentWeight;
    const change = currentWeight - previousWeight;
    
    let trend = 'stable';
    if (Math.abs(change) > 0.1) {
      trend = change > 0 ? 'up' : 'down';
    }
    
    return {
      currentWeight,
      previousWeight,
      change,
      trend,
      lastEntry: sortedProgreso[sortedProgreso.length - 1],
      totalEntries: sortedProgreso.length
    };
  };

  const processChartData = () => {
    if (!hasData) {
      return { labels: [], datasets: [] };
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const labels = sortedProgreso.map(p => new Date(p.fecha).toLocaleDateString('es-ES', { 
      day: 'numeric',
      month: 'short'
    }));
    const pesos = sortedProgreso.map(p => parseFloat(p.peso || '0'));

    return {
      labels,
      datasets: [
        {
          label: 'Peso',
          data: pesos,
          borderColor: '#A855F7',
          backgroundColor: 'rgba(168, 85, 247, 0.1)',
          borderWidth: 3,
          pointBackgroundColor: '#A855F7',
          pointBorderColor: '#EC4899',
          pointBorderWidth: 2,
          pointRadius: 6,
          pointHoverRadius: 8,
          tension: 0.4,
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
        backgroundColor: '#1F2937',
        titleColor: '#F9FAFB',
        bodyColor: '#F9FAFB',
        borderColor: '#F59E0B',
        borderWidth: 1,
        cornerRadius: 12,
        displayColors: false,
        titleFont: { size: 14 },
        bodyFont: { size: 13 },
        padding: 12
      }
    },
    scales: {
      y: {
        beginAtZero: false,
        grid: {
          color: '#374151',
          lineWidth: 1
        },
        ticks: {
          color: '#9CA3AF',
          font: { size: 11 },
          padding: 8
        },
        border: { display: false }
      },
      x: {
        grid: { display: false },
        ticks: {
          color: '#9CA3AF',
          font: { size: 11 },
          padding: 8
        },
        border: { display: false }
      }
    }
  };

  const metrics = getProgressMetrics();
  const chartData = processChartData();

  if (isLoading) {
    return (
      <div className="p-4 space-y-4 bg-gray-900 min-h-screen">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-800 rounded w-32 mb-4"></div>
          <div className="h-32 bg-gray-800 rounded-3xl mb-4"></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="h-24 bg-gray-800 rounded-3xl"></div>
            <div className="h-24 bg-gray-800 rounded-3xl"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 bg-gradient-to-br from-purple-50 to-pink-50 min-h-screen text-gray-900">
      {/* Header Banner - Estilo gradiente púrpura/rosa */}
      <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl p-6 text-white relative overflow-hidden shadow-2xl"></div>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-2">Progreso Corporal</h1>
              <p className="text-gray-300">
                {hasData ? `${metrics.totalEntries} registros de seguimiento` : "Comienza tu seguimiento de peso"}
              </p>
            </div>
            <div className="w-16 h-16 bg-yellow-500 rounded-2xl flex items-center justify-center">
              <Scale className="w-8 h-8 text-gray-900" />
            </div>
          </div>
          {hasData && (
            <div className="flex items-center space-x-4 mt-4">
              <div className="flex items-center space-x-2">
                <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Peso actual</p>
                  <p className="text-lg font-bold">{metrics.currentWeight} kg</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
                  {metrics.trend === 'up' ? (
                    <TrendingUp className="w-5 h-5 text-white" />
                  ) : metrics.trend === 'down' ? (
                    <TrendingDown className="w-5 h-5 text-white" />
                  ) : (
                    <Activity className="w-5 h-5 text-white" />
                  )}
                </div>
                <div>
                  <p className="text-xs text-gray-400">Tendencia</p>
                  <p className="text-sm font-semibold">
                    {metrics.change > 0 ? '+' : ''}{metrics.change.toFixed(1)} kg
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="absolute top-0 right-0 w-32 h-32 opacity-5">
          <BarChart3 className="w-full h-full" />
        </div>
      </div>

      {/* Botones de acción rápida */}
      {hasData && (
        <div className="flex gap-3">
          {canEditRecent() && (
            <Button 
              variant="outline"
              onClick={handleEditRecent}
              className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 border-none text-white hover:from-purple-600 hover:to-pink-600 shadow-lg h-12 rounded-xl font-semibold transition-all"
            >
              <Edit2 className="w-4 h-4 mr-2" />
              Editar último registro
            </Button>
          )}
          
          {canEditRecent() && (
            <Button 
              variant="outline"
              onClick={() => deleteProgressMutation.mutate(metrics.lastEntry.id)}
              className="bg-gradient-to-r from-red-500 to-red-600 border-none text-white hover:from-red-600 hover:to-red-700 shadow-lg h-12 w-12 rounded-xl transition-all"
              disabled={deleteProgressMutation.isPending}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      )}

      {/* Estadísticas rápidas */}
      {hasData && (
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-white/80 backdrop-blur-sm border-purple-200/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-purple-600">Registros</p>
                  <p className="text-lg font-bold text-purple-800">{metrics.totalEntries}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-pink-200/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-pink-600">Último registro</p>
                  <p className="text-lg font-bold text-pink-800">
                    {new Date(metrics.lastEntry?.fecha).toLocaleDateString('es-ES', { 
                      day: 'numeric', 
                      month: 'short' 
                    })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Gráfica */}
      <Card className="bg-white/80 backdrop-blur-sm border-purple-200/50 shadow-xl">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-bold text-purple-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-purple-600" />
            Evolución del Peso
          </CardTitle>
        </CardHeader>
        <CardContent>
          {hasData ? (
            <div className="h-64">
              <Line data={chartData} options={chartOptions} />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="font-medium text-gray-600">Sin datos para mostrar</p>
                <p className="text-sm text-gray-500">Registra tu peso para ver la evolución</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Botón de agregar nuevo progreso */}
      {canAddNewProgress() && (
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button 
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-xl h-14 rounded-2xl font-semibold transition-all duration-300 hover:scale-105"
            >
              <Plus className="w-5 h-5 mr-2" />
              Registrar Nuevo Peso
            </Button>
          </DialogTrigger>
          
          <DialogContent className="w-[95vw] max-w-sm rounded-3xl border-0 shadow-2xl bg-white text-gray-900 animate-in zoom-in-95 duration-300">
              <DialogHeader className="space-y-2 p-4 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                    <Scale className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-bold text-gray-900">
                      {isEditMode ? "Editar Progreso" : "Nuevo Registro"}
                    </DialogTitle>
                    <p className="text-gray-500 text-xs">
                      {isEditMode ? "Actualiza tu información" : "Registra tu progreso actual"}
                    </p>
                  </div>
                </div>

                {/* Progress Steps */}
                <div className="flex items-center justify-center space-x-1 pt-2">
                  {[1, 2, 3].map((step) => (
                    <div key={step} className="flex items-center">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-semibold text-xs transition-all duration-300 transform ${
                          currentStep >= step
                            ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md scale-110'
                            : 'bg-gray-200 text-gray-500 hover:scale-105'
                        }`}
                      >
                        {step}
                      </div>
                      {step < 3 && (
                        <div
                          className={`w-6 h-0.5 mx-1 rounded-full transition-all duration-300 ${
                            currentStep > step ? 'bg-gradient-to-r from-purple-500 to-pink-500' : 'bg-gray-200'
                          }`}
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div className="text-center">
                  <p className="text-xs font-medium text-gray-600">
                    {currentStep === 1 && "Información básica"}
                    {currentStep === 2 && "Medidas corporales"}
                    {currentStep === 3 && "Detalles adicionales"}
                  </p>
                </div>
              </DialogHeader>
              
              <form onSubmit={handleSubmit} className="space-y-3 mt-2 px-4 pb-4">
                {/* Step 1: Fecha y Peso */}
                {currentStep === 1 && (
                  <div className="space-y-3 animate-in slide-in-from-right-5 duration-300">
                    {/* Selector de fecha */}
                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-gray-900">Fecha del registro</Label>
                      <div className="grid grid-cols-3 gap-1">
                        {availableDates.map((dateObj) => (
                          <button
                            key={dateObj.date}
                            type="button"
                            onClick={() => setSelectedDate(dateObj.date)}
                            className={`p-2 rounded-lg border-2 text-center transition-all duration-300 transform hover:scale-105 ${
                              selectedDate === dateObj.date
                                ? 'border-purple-500 bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg scale-105'
                                : 'border-gray-200 bg-gray-50 text-gray-700 hover:border-purple-300 hover:shadow-md'
                            }`}
                          >
                            <div className="text-xs font-semibold uppercase tracking-wide">{dateObj.dayName}</div>
                            <div className="text-sm font-bold">{dateObj.dayNumber}</div>
                            <div className="text-xs opacity-75">{dateObj.label}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Peso */}
                    <div className="space-y-2">
                      <Label htmlFor="peso" className="text-sm font-bold text-gray-900">
                        Peso corporal *
                      </Label>
                      <div className="relative">
                        <Input
                          id="peso"
                          type="number"
                          step="0.1"
                          placeholder="75.5"
                          value={formData.peso}
                          onChange={(e) => setFormData({ ...formData, peso: e.target.value })}
                          className="h-12 text-lg font-bold border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-purple-500 focus:ring-2 focus:ring-purple-100 transition-all bg-white text-center shadow-sm text-gray-900"
                          required
                        />
                        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm font-semibold text-gray-500">kg</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: Composición y Medidas */}
                {currentStep === 2 && (
                  <div className="space-y-3">
                    {/* Composición corporal */}
                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-gray-900">Composición corporal</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-gray-600">% Grasa</Label>
                          <div className="relative">
                            <Input
                              placeholder="18.5"
                              value={formData.porcentajeGrasa}
                              onChange={(e) => setFormData({ ...formData, porcentajeGrasa: e.target.value })}
                              className="h-10 border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:ring-purple-500 focus:ring-2 focus:ring-purple-100 transition-all bg-white text-center font-semibold text-gray-900"
                            />
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-400">%</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-gray-600">Masa muscular</Label>
                          <div className="relative">
                            <Input
                              placeholder="45.2"
                              value={formData.masa_muscular}
                              onChange={(e) => setFormData({ ...formData, masa_muscular: e.target.value })}
                              className="h-10 border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:ring-purple-500 focus:ring-2 focus:ring-purple-100 transition-all bg-white text-center font-semibold text-gray-900"
                            />
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-400">kg</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Medidas corporales */}
                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-gray-900">Medidas corporales</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { key: 'brazo', label: 'Brazo', placeholder: '32.5' },
                          { key: 'pecho', label: 'Pecho', placeholder: '95.0' },
                          { key: 'cintura', label: 'Cintura', placeholder: '82.0' },
                          { key: 'cadera', label: 'Cadera', placeholder: '88.5' }
                        ].map((field) => (
                          <div key={field.key} className="space-y-1">
                            <Label className="text-xs font-medium text-gray-600">{field.label}</Label>
                            <div className="relative">
                              <Input
                                placeholder={field.placeholder}
                                value={formData[field.key as keyof typeof formData]}
                                onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                                className="h-10 border-2 border-gray-200 rounded-lg focus:border-pink-500 focus:ring-pink-500 focus:ring-2 focus:ring-pink-100 transition-all bg-white text-center font-semibold text-gray-900"
                              />
                              <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-400">cm</span>
                            </div>
                          </div>
                        ))}
                        <div className="col-span-2 space-y-1">
                          <Label className="text-xs font-medium text-gray-600">Muslo</Label>
                          <div className="relative">
                            <Input
                              placeholder="58.0"
                              value={formData.muslo}
                              onChange={(e) => setFormData({ ...formData, muslo: e.target.value })}
                              className="h-10 border-2 border-gray-200 rounded-lg focus:border-pink-500 focus:ring-pink-500 focus:ring-2 focus:ring-pink-100 transition-all bg-white text-center font-semibold text-gray-900"
                            />
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-400">cm</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Notas */}
                {currentStep === 3 && (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-gray-900">Notas y observaciones</Label>
                      <Textarea
                        placeholder="¿Cómo te sientes? ¿Has notado cambios?..."
                        value={formData.notas}
                        onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                        className="border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:ring-purple-500 focus:ring-2 focus:ring-purple-100 transition-all bg-white resize-none text-gray-900"
                        rows={3}
                      />
                    </div>

                    {/* Resumen final */}
                    <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg p-3 text-white">
                      <h4 className="font-bold mb-2 text-sm">Resumen del registro</h4>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span>Fecha:</span>
                          <span className="font-semibold">
                            {availableDates.find(d => d.date === selectedDate)?.label}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Peso:</span>
                          <span className="font-semibold">{formData.peso || '---'} kg</span>
                        </div>
                        {formData.porcentajeGrasa && (
                          <div className="flex justify-between">
                            <span>% Grasa:</span>
                            <span className="font-semibold">{formData.porcentajeGrasa}%</span>
                          </div>
                        )}
                        {formData.masa_muscular && (
                          <div className="flex justify-between">
                            <span>Masa muscular:</span>
                            <span className="font-semibold">{formData.masa_muscular} kg</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className="flex gap-2 pt-3 border-t border-gray-200">
                  {currentStep > 1 && (
                    <Button 
                      type="button"
                      variant="outline"
                      onClick={() => setCurrentStep(currentStep - 1)}
                      className="flex-1 h-10 border-2 border-gray-300 text-gray-600 hover:bg-gray-100 rounded-lg font-semibold bg-white"
                    >
                      Anterior
                    </Button>
                  )}
                  
                  {currentStep < 3 ? (
                    <Button 
                      type="button"
                      onClick={() => setCurrentStep(currentStep + 1)}
                      disabled={currentStep === 1 && !formData.peso}
                      className="flex-1 h-10 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg font-semibold shadow-lg disabled:opacity-50"
                    >
                      Siguiente
                    </Button>
                  ) : (
                    <div className="flex gap-2 flex-1">
                      <Button 
                        type="button"
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                        className="flex-1 h-10 border-2 border-gray-300 text-gray-600 hover:bg-gray-100 rounded-lg font-semibold bg-white"
                      >
                        Cancelar
                      </Button>
                      <Button 
                        type="submit" 
                        className="flex-1 h-10 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg font-semibold shadow-lg"
                        disabled={addProgressMutation.isPending}
                      >
                        {addProgressMutation.isPending ? "Guardando..." : (isEditMode ? "Actualizar" : "Guardar")}
                      </Button>
                    </div>
                  )}
                </div>
              </form>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Mensaje cuando no se puede agregar nuevo progreso */}
      {!canAddNewProgress() && hasData && (
        <Card className="bg-white/80 backdrop-blur-sm border-purple-400/50 border-l-4 shadow-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                <Timer className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-purple-600 mb-1">Próximo registro disponible</h4>
                <p className="text-gray-600 text-sm">
                  Espera 15 días entre registros para obtener mediciones más precisas
                </p>
                <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white mt-2 shadow-md">
                  Último registro: {new Date(metrics.lastEntry?.fecha).toLocaleDateString('es-ES')}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}