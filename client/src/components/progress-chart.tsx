import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, TrendingUp, TrendingDown, Edit2, Trash2, Scale, Target, Calendar, Activity, Zap, Timer, User, BarChart3, ArrowLeft, ArrowRight } from "lucide-react";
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
    console.log('canEditRecent check - hasData:', hasData);
    console.log('canEditRecent check - progreso:', progreso);

    if (!hasData) {
      console.log('canEditRecent returning false - no data');
      return false;
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysDiff = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));

    console.log('canEditRecent - lastProgressDate:', lastProgressDate);
    console.log('canEditRecent - today:', today);
    console.log('canEditRecent - daysDiff:', daysDiff);
    console.log('canEditRecent - can edit:', daysDiff <= 7);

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
    console.log('handleEditRecent called');

    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) {
      console.log('No data available');
      return;
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const mostRecent = sortedProgreso[0];

    console.log('Most recent record:', mostRecent);

    // Resetear todo el estado
    setEditingProgress(mostRecent);
    setIsEditMode(true);
    setCurrentStep(1);

    const medidas = mostRecent.medidas || {};
    setFormData({
      peso: mostRecent.peso?.toString() || "",
      porcentajeGrasa: mostRecent.porcentajeGrasa?.toString() || "",
      masa_muscular: mostRecent.masa_muscular?.toString() || "",
      brazo: medidas.brazo?.toString() || "",
      pecho: medidas.pecho?.toString() || "",
      cintura: medidas.cintura?.toString() || "",
      cadera: medidas.cadera?.toString() || "",
      muslo: medidas.muslo?.toString() || "",
      notas: mostRecent.notas || ""
    });

    // Convertir fecha a formato YYYY-MM-DD
    const fechaDate = new Date(mostRecent.fecha);
    const fechaStr = fechaDate.toISOString().split('T')[0];
    setSelectedDate(fechaStr);

    console.log('About to open dialog...');
    // Usar setTimeout para asegurar que el estado se actualice antes de abrir
    setTimeout(() => {
      console.log('Opening dialog now');
      setIsDialogOpen(true);
    }, 10);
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
          borderColor: '#F59E0B',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          borderWidth: 3,
          pointBackgroundColor: '#F59E0B',
          pointBorderColor: '#1F2937',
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
      <div className="p-4 space-y-4 bg-gray-50 min-h-screen">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-32 mb-4"></div>
          <div className="h-32 bg-gray-200 rounded-3xl mb-4"></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="h-24 bg-gray-200 rounded-3xl"></div>
            <div className="h-24 bg-gray-200 rounded-3xl"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 bg-gray-50 min-h-screen text-gray-900">
      {/* Header Banner - Estilo claro profesional */}
      <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-2">Progreso Corporal</h1>
              <p className="text-gray-600">
                {hasData ? `${metrics.totalEntries} registros de seguimiento` : "Comienza tu seguimiento de peso"}
              </p>
            </div>
            <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center">
              <Scale className="w-8 h-8 text-white" />
            </div>
          </div>
          {hasData && (
            <div className="flex items-center space-x-4 mt-4">
              <div className="flex items-center space-x-2">
                <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Peso actual</p>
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
                  <p className="text-xs text-gray-500">Tendencia</p>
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
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Button clicked!');
                handleEditRecent();
              }}
              className="flex-1 bg-white border-blue-500 text-blue-600 hover:bg-blue-500 hover:text-white shadow-sm h-12 rounded-xl font-semibold transition-all"
            >
              <Edit2 className="w-4 h-4 mr-2" />
              Editar último registro
            </Button>
          )}

          {canEditRecent() && (
            <Button 
              variant="outline"
              onClick={() => deleteProgressMutation.mutate(metrics.lastEntry.id)}
              className="bg-white border-red-500 text-red-600 hover:bg-red-500 hover:text-white shadow-sm h-12 w-12 rounded-xl transition-all"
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
          <Card className="bg-white border-gray-200 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Registros</p>
                  <p className="text-lg font-bold text-gray-900">{metrics.totalEntries}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-500 rounded-xl flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Último registro</p>
                  <p className="text-lg font-bold text-gray-900">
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
      <Card className="bg-white border-gray-200 shadow-lg">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-500" />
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
                <Activity className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <p className="font-medium text-gray-600">Sin datos para mostrar</p>
                <p className="text-sm text-gray-500">Registra tu peso para ver la evolución</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Botón de agregar nuevo progreso */}
      {canAddNewProgress() && (
        <Button 
          onClick={() => {
            setIsEditMode(false);
            setEditingProgress(null);
            setIsDialogOpen(true);
          }}
          className="w-full bg-yellow-500 hover:bg-yellow-600 text-gray-900 shadow-lg h-14 rounded-2xl font-semibold"
        >
          <Plus className="w-5 h-5 mr-2" />
          Registrar Nuevo Peso
        </Button>
      )}

      {/* Dialog para formularios */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open);
        if (!open) resetForm();
      }}>

          <DialogContent className="w-[95vw] max-w-lg max-h-[90vh] overflow-hidden rounded-2xl border-0 shadow-2xl bg-white text-gray-900">
            <div className="max-h-[90vh] overflow-y-auto">
              <DialogHeader className="space-y-3 p-4 pb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-500 rounded-2xl flex items-center justify-center">
                    <Scale className="w-5 h-5 text-gray-900" />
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
                  {[1, 2, 3, 4].map((step) => (
                    <div key={step} className="flex items-center">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-semibold text-xs transition-all ${
                          currentStep >= step
                            ? 'bg-yellow-500 text-gray-900'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {step}
                      </div>
                      {step < 4 && (
                        <div
                          className={`w-6 h-0.5 mx-1 rounded-full transition-all ${
                            currentStep > step ? 'bg-yellow-500' : 'bg-gray-300'
                          }`}
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div className="text-center">
                  <p className="text-xs font-medium text-gray-600">
                    {currentStep === 1 && "Información básica"}
                    {currentStep === 2 && "Composición corporal"}
                    {currentStep === 3 && "Medidas corporales"}
                    {currentStep === 4 && "Notas y finalización"}
                  </p>
                </div>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4 mt-4 px-4 pb-4">
                {/* Step 1: Fecha y Peso */}
                {currentStep === 1 && (
                  <div className="space-y-4">
                    {/* Selector de fecha */}
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Fecha del registro</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {availableDates.map((dateObj) => (
                          <button
                            key={dateObj.date}
                            type="button"
                            onClick={() => setSelectedDate(dateObj.date)}
                            className={`p-3 rounded-xl border-2 text-center transition-all duration-200 ${
                              selectedDate === dateObj.date
                                ? 'border-yellow-500 bg-yellow-500 text-gray-900 shadow-lg scale-105'
                                : 'border-gray-300 bg-gray-50 text-gray-700 hover:border-gray-400 hover:shadow-md'
                            }`}
                          >
                            <div className="text-xs font-semibold uppercase tracking-wide">{dateObj.dayName}</div>
                            <div className="text-lg font-bold my-1">{dateObj.dayNumber}</div>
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
                          className="h-12 text-lg font-bold border-2 border-gray-300 rounded-xl focus:border-yellow-500 focus:ring-yellow-500 focus:ring-2 focus:ring-yellow-100 transition-all bg-white text-center shadow-inner text-gray-900"
                          required
                        />
                        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm font-semibold text-gray-400">kg</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: Composición corporal */}
                {currentStep === 2 && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Composición corporal</Label>
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-xs font-bold">i</span>
                          </div>
                          <p className="text-xs text-blue-700 font-medium">Solo si tienes báscula con bioimpedancia</p>
                        </div>
                        <p className="text-xs text-gray-600">Estos datos requieren equipo especializado como básculas InBody, Tanita o similares</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-gray-700">% Grasa corporal</Label>
                          <div className="relative">
                            <Input
                              placeholder="18.5"
                              value={formData.porcentajeGrasa}
                              onChange={(e) => setFormData({ ...formData, porcentajeGrasa: e.target.value })}
                              className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                            />
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">%</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-gray-700">Masa muscular</Label>
                          <div className="relative">
                            <Input
                              placeholder="45.2"
                              value={formData.masa_muscular}
                              onChange={(e) => setFormData({ ...formData, masa_muscular: e.target.value })}
                              className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                            />
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">kg</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Medidas corporales */}
                {currentStep === 3 && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Medidas corporales</Label>
                      <p className="text-xs text-gray-600">Usa una cinta métrica para obtener medidas precisas</p>

                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { key: 'brazo', label: 'Brazo', placeholder: '32.5' },
                          { key: 'pecho', label: 'Pecho', placeholder: '95.0' },
                          { key: 'cintura', label: 'Cintura', placeholder: '82.0' },
                          { key: 'cadera', label: 'Cadera', placeholder: '88.5' }
                        ].map((field) => (
                          <div key={field.key} className="space-y-1">
                            <Label className="text-xs font-medium text-gray-700">{field.label}</Label>
                            <div className="relative">
                              <Input
                                placeholder={field.placeholder}
                                value={formData[field.key as keyof typeof formData]}
                                onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                                className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                              />
                              <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">cm</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">Muslo</Label>
                        <div className="relative">
                          <Input
                            placeholder="58.0"
                            value={formData.muslo}
                            onChange={(e) => setFormData({ ...formData, muslo: e.target.value })}
                            className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                          />
                          <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">cm</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4: Notas */}
                {currentStep === 4 && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Notas y observaciones</Label>
```tool_code
This code modifies the color scheme of the progress chart component by replacing yellow color references with blue color references.
<replit_final_file>
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, TrendingUp, TrendingDown, Edit2, Trash2, Scale, Target, Calendar, Activity, Zap, Timer, User, BarChart3, ArrowLeft, ArrowRight } from "lucide-react";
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
    console.log('canEditRecent check - hasData:', hasData);
    console.log('canEditRecent check - progreso:', progreso);

    if (!hasData) {
      console.log('canEditRecent returning false - no data');
      return false;
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysDiff = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));

    console.log('canEditRecent - lastProgressDate:', lastProgressDate);
    console.log('canEditRecent - today:', today);
    console.log('canEditRecent - daysDiff:', daysDiff);
    console.log('canEditRecent - can edit:', daysDiff <= 7);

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
    console.log('handleEditRecent called');

    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) {
      console.log('No data available');
      return;
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const mostRecent = sortedProgreso[0];

    console.log('Most recent record:', mostRecent);

    // Resetear todo el estado
    setEditingProgress(mostRecent);
    setIsEditMode(true);
    setCurrentStep(1);

    const medidas = mostRecent.medidas || {};
    setFormData({
      peso: mostRecent.peso?.toString() || "",
      porcentajeGrasa: mostRecent.porcentajeGrasa?.toString() || "",
      masa_muscular: mostRecent.masa_muscular?.toString() || "",
      brazo: medidas.brazo?.toString() || "",
      pecho: medidas.pecho?.toString() || "",
      cintura: medidas.cintura?.toString() || "",
      cadera: medidas.cadera?.toString() || "",
      muslo: medidas.muslo?.toString() || "",
      notas: mostRecent.notas || ""
    });

    // Convertir fecha a formato YYYY-MM-DD
    const fechaDate = new Date(mostRecent.fecha);
    const fechaStr = fechaDate.toISOString().split('T')[0];
    setSelectedDate(fechaStr);

    console.log('About to open dialog...');
    // Usar setTimeout para asegurar que el estado se actualice antes de abrir
    setTimeout(() => {
      console.log('Opening dialog now');
      setIsDialogOpen(true);
    }, 10);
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
          borderColor: '#F59E0B',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          borderWidth: 3,
          pointBackgroundColor: '#F59E0B',
          pointBorderColor: '#1F2937',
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
      <div className="p-4 space-y-4 bg-gray-50 min-h-screen">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-32 mb-4"></div>
          <div className="h-32 bg-gray-200 rounded-3xl mb-4"></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="h-24 bg-gray-200 rounded-3xl"></div>
            <div className="h-24 bg-gray-200 rounded-3xl"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 bg-gray-50 min-h-screen text-gray-900">
      {/* Header Banner - Estilo claro profesional */}
      <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-2">Progreso Corporal</h1>
              <p className="text-gray-600">
                {hasData ? `${metrics.totalEntries} registros de seguimiento` : "Comienza tu seguimiento de peso"}
              </p>
            </div>
            <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center">
              <Scale className="w-8 h-8 text-white" />
            </div>
          </div>
          {hasData && (
            <div className="flex items-center space-x-4 mt-4">
              <div className="flex items-center space-x-2">
                <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Peso actual</p>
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
                  <p className="text-xs text-gray-500">Tendencia</p>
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
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Button clicked!');
                handleEditRecent();
              }}
              className="flex-1 bg-white border-blue-500 text-blue-600 hover:bg-blue-500 hover:text-white shadow-sm h-12 rounded-xl font-semibold transition-all"
            >
              <Edit2 className="w-4 h-4 mr-2" />
              Editar último registro
            </Button>
          )}

          {canEditRecent() && (
            <Button 
              variant="outline"
              onClick={() => deleteProgressMutation.mutate(metrics.lastEntry.id)}
              className="bg-white border-red-500 text-red-600 hover:bg-red-500 hover:text-white shadow-sm h-12 w-12 rounded-xl transition-all"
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
          <Card className="bg-white border-gray-200 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Registros</p>
                  <p className="text-lg font-bold text-gray-900">{metrics.totalEntries}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-500 rounded-xl flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Último registro</p>
                  <p className="text-lg font-bold text-gray-900">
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
      <Card className="bg-white border-gray-200 shadow-lg">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-500" />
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
                <Activity className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <p className="font-medium text-gray-600">Sin datos para mostrar</p>
                <p className="text-sm text-gray-500">Registra tu peso para ver la evolución</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Botón de agregar nuevo progreso */}
      {canAddNewProgress() && (
        <Button 
          onClick={() => {
            setIsEditMode(false);
            setEditingProgress(null);
            setIsDialogOpen(true);
          }}
          className="w-full bg-yellow-500 hover:bg-yellow-600 text-gray-900 shadow-lg h-14 rounded-2xl font-semibold"
        >
          <Plus className="w-5 h-5 mr-2" />
          Registrar Nuevo Peso
        </Button>
      )}

      {/* Dialog para formularios */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open);
        if (!open) resetForm();
      }}>

          <DialogContent className="w-[95vw] max-w-lg max-h-[90vh] overflow-hidden rounded-2xl border-0 shadow-2xl bg-white text-gray-900">
            <div className="max-h-[90vh] overflow-y-auto">
              <DialogHeader className="space-y-3 p-4 pb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-500 rounded-2xl flex items-center justify-center">
                    <Scale className="w-5 h-5 text-gray-900" />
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
                  {[1, 2, 3, 4].map((step) => (
                    <div key={step} className="flex items-center">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-semibold text-xs transition-all ${
                          currentStep >= step
                            ? 'bg-yellow-500 text-gray-900'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {step}
                      </div>
                      {step < 4 && (
                        <div
                          className={`w-6 h-0.5 mx-1 rounded-full transition-all ${
                            currentStep > step ? 'bg-yellow-500' : 'bg-gray-300'
                          }`}
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div className="text-center">
                  <p className="text-xs font-medium text-gray-600">
                    {currentStep === 1 && "Información básica"}
                    {currentStep === 2 && "Composición corporal"}
                    {currentStep === 3 && "Medidas corporales"}
                    {currentStep === 4 && "Notas y finalización"}
                  </p>
                </div>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4 mt-4 px-4 pb-4">
                {/* Step 1: Fecha y Peso */}
                {currentStep === 1 && (
                  <div className="space-y-4">
                    {/* Selector de fecha */}
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Fecha del registro</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {availableDates.map((dateObj) => (
                          <button
                            key={dateObj.date}
                            type="button"
                            onClick={() => setSelectedDate(dateObj.date)}
                            className={`p-3 rounded-xl border-2 text-center transition-all duration-200 ${
                              selectedDate === dateObj.date
                                ? 'border-yellow-500 bg-yellow-500 text-gray-900 shadow-lg scale-105'
                                : 'border-gray-300 bg-gray-50 text-gray-700 hover:border-gray-400 hover:shadow-md'
                            }`}
                          >
                            <div className="text-xs font-semibold uppercase tracking-wide">{dateObj.dayName}</div>
                            <div className="text-lg font-bold my-1">{dateObj.dayNumber}</div>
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
                          className="h-12 text-lg font-bold border-2 border-gray-300 rounded-xl focus:border-yellow-500 focus:ring-yellow-500 focus:ring-2 focus:ring-yellow-100 transition-all bg-white text-center shadow-inner text-gray-900"
                          required
                        />
                        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm font-semibold text-gray-400">kg</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: Composición corporal */}
                {currentStep === 2 && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Composición corporal</Label>
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-xs font-bold">i</span>
                          </div>
                          <p className="text-xs text-blue-700 font-medium">Solo si tienes báscula con bioimpedancia</p>
                        </div>
                        <p className="text-xs text-gray-600">Estos datos requieren equipo especializado como básculas InBody, Tanita o similares</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-gray-700">% Grasa corporal</Label>
                          <div className="relative">
                            <Input
                              placeholder="18.5"
                              value={formData.porcentajeGrasa}
                              onChange={(e) => setFormData({ ...formData, porcentajeGrasa: e.target.value })}
                              className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                            />
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">%</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-gray-700">Masa muscular</Label>
                          <div className="relative">
                            <Input
                              placeholder="45.2"
                              value={formData.masa_muscular}
                              onChange={(e) => setFormData({ ...formData, masa_muscular: e.target.value })}
                              className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                            />
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">kg</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Medidas corporales */}
                {currentStep === 3 && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Medidas corporales</Label>
                      <p className="text-xs text-gray-600">Usa una cinta métrica para obtener medidas precisas</p>

                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { key: 'brazo', label: 'Brazo', placeholder: '32.5' },
                          { key: 'pecho', label: 'Pecho', placeholder: '95.0' },
                          { key: 'cintura', label: 'Cintura', placeholder: '82.0' },
                          { key: 'cadera', label: 'Cadera', placeholder: '88.5' }
                        ].map((field) => (
                          <div key={field.key} className="space-y-1">
                            <Label className="text-xs font-medium text-gray-700">{field.label}</Label>
                            <div className="relative">
                              <Input
                                placeholder={field.placeholder}
                                value={formData[field.key as keyof typeof formData]}
                                onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                                className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                              />
                              <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">cm</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">Muslo</Label>
                        <div className="relative">
                          <Input
                            placeholder="58.0"
                            value={formData.muslo}
                            onChange={(e) => setFormData({ ...formData, muslo: e.target.value })}
                            className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                          />
                          <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">cm</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4: Notas */}
                {currentStep === 4 && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Notas y observaciones</Label>
                      <Textarea
                        placeholder="¿Cómo te sientes? ¿Has notado cambios? ¿Alcanzaste algún objetivo?..."
                        value={formData.notas}
                        onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                        className="border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white resize-none text-gray-900 text-sm"
                        rows={4}
                      />
                    </div>

                    {/* Resumen final */}
                    <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl p-3 text-gray-900">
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
                <div className="flex gap-3 mt-6">
                  {currentStep > 1 && (
                    <Button 
                      type="button"
                      variant="outline"
                      onClick={() => setCurrentStep(currentStep - 1)}
                      className="flex-1 h-10 border-2 border-gray-300 text-gray-600 hover:bg-gray-100 rounded-xl font-semibold bg-white text-sm"
                    >
                      Anterior
                    </Button>
                  )}

                  {currentStep < 4 ? (
                    <Button 
                      type="button"
                      onClick={() => setCurrentStep(currentStep + 1)}
                      disabled={currentStep === 1 && !formData.peso}
                      className="flex-1 h-10 bg-yellow-500 hover:bg-yellow-600 text-gray-900 rounded-xl font-semibold shadow-lg disabled:opacity-50 text-sm"
                    >
                      Siguiente
                    </Button>
                  ) : (
                    <>
                      <Button 
                        type="button"
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                        className="flex-1 h-10 border-2 border-gray-300 text-gray-600 hover:bg-gray-100 rounded-xl font-semibold bg-white text-sm"
                      >
                        Cancelar
                      </Button>
                      <Button 
                        type="submit" 
                        className="flex-1 h-10 bg-yellow-500 hover:bg-yellow-600 text-gray-900 rounded-xl font-semibold shadow-lg text-sm"
                        disabled={addProgressMutation.isPending}
                      >
                        {addProgressMutation.isPending ? "Guardando..." : (isEditMode ? "Actualizar" : "Guardar")}
                      </Button>
                    </>
                  )}
                </div>


              </form>
            </div>
          </DialogContent>
      </Dialog>

      {/* Mensaje cuando no se puede agregar nuevo progreso */}
      {!canAddNewProgress() && hasData && (
        <Card className="bg-gray-800 border-amber-500 border-l-4 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center">
                <Timer className="w-5 h-5 text-gray-900" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-amber-400 mb-1">Próximo registro disponible</h4>
                <p className="text-gray-300 text-sm">
                  Espera 15 días entre registros para obtener mediciones más precisas
                </p>
                <Badge className="bg-amber-500 text-gray-900 mt-2">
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