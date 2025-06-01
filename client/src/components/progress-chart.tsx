
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Plus, TrendingUp, TrendingDown, Minus, ChevronLeft, ChevronRight, Check, User, Activity, Ruler, StickyNote } from "lucide-react";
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
    notas: "",
    fecha: new Date().toISOString().split('T')[0]
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: progreso, isLoading } = useQuery({
    queryKey: ["/api/progreso", userId],
    queryFn: async () => {
      try {
        const res = await apiRequest("GET", `/api/progreso/${userId}`);
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return await res.json();
      } catch (error) {
        console.error("Error fetching progress:", error);
        throw error;
      }
    },
    enabled: !!userId,
    retry: 3,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const addProgressMutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        const res = await apiRequest("POST", "/api/progreso", data);
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return await res.json();
      } catch (error) {
        console.error("Error adding progress:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso", userId] });
      setIsDialogOpen(false);
      setCurrentStep(1);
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
        title: "✅ Progreso registrado",
        description: "Tu progreso ha sido guardado exitosamente."
      });
    },
    onError: (error) => {
      console.error("Mutation error:", error);
      toast({
        title: "❌ Error",
        description: "No se pudo guardar el progreso. Inténtalo de nuevo.",
        variant: "destructive"
      });
    }
  });

  const steps = [
    {
      id: 1,
      title: "Información Básica",
      description: "Peso y fecha del registro",
      icon: User,
      color: "from-blue-500 to-blue-600"
    },
    {
      id: 2,
      title: "Composición Corporal",
      description: "Porcentaje de grasa y masa muscular",
      icon: Activity,
      color: "from-green-500 to-green-600"
    },
    {
      id: 3,
      title: "Medidas Corporales",
      description: "Circunferencias del cuerpo",
      icon: Ruler,
      color: "from-purple-500 to-purple-600"
    },
    {
      id: 4,
      title: "Notas y Observaciones",
      description: "Comentarios adicionales",
      icon: StickyNote,
      color: "from-orange-500 to-orange-600"
    }
  ];

  const totalSteps = steps.length;
  const progressPercent = (currentStep / totalSteps) * 100;

  const handleNext = () => {
    if (currentStep === 1 && !formData.peso) {
      toast({
        title: "⚠️ Campo requerido",
        description: "El peso es obligatorio para continuar.",
        variant: "destructive"
      });
      return;
    }
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.peso) {
      toast({
        title: "⚠️ Error de validación",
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
    
    const progressData = {
      usuarioId: userId,
      peso: parseFloat(formData.peso),
      porcentajeGrasa: formData.porcentajeGrasa ? parseFloat(formData.porcentajeGrasa) : null,
      masa_muscular: formData.masa_muscular ? parseFloat(formData.masa_muscular) : null,
      medidas: medidas,
      notas: formData.notas || null,
      fecha: formData.fecha
    };

    try {
      await addProgressMutation.mutateAsync(progressData);
    } catch (error) {
      console.error("Submit error:", error);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <User className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Información Básica</h3>
              <p className="text-gray-600">Registra tu peso actual y la fecha</p>
            </div>
            
            <div className="space-y-5">
              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <Label htmlFor="fecha" className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                  📅 Fecha del registro
                </Label>
                <Input
                  id="fecha"
                  type="date"
                  value={formData.fecha}
                  onChange={(e) => setFormData({...formData, fecha: e.target.value})}
                  required
                  className="h-14 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-0 transition-all bg-gray-50 text-lg"
                />
              </div>
              
              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <Label htmlFor="peso" className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                  ⚖️ Peso actual (kg) <span className="text-red-500 text-xs">*Requerido</span>
                </Label>
                <Input
                  id="peso"
                  type="number"
                  step="0.1"
                  placeholder="Ej: 70.5"
                  value={formData.peso}
                  onChange={(e) => setFormData({...formData, peso: e.target.value})}
                  required
                  className="h-14 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-0 transition-all bg-gray-50 text-center text-xl font-bold"
                />
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Activity className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Composición Corporal</h3>
              <p className="text-gray-600">Datos de grasa corporal y masa muscular</p>
            </div>
            
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <Label htmlFor="porcentajeGrasa" className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                    🔥 Porcentaje de grasa corporal (%)
                  </Label>
                  <Input
                    id="porcentajeGrasa"
                    type="number"
                    step="0.1"
                    placeholder="Ej: 15.2"
                    value={formData.porcentajeGrasa}
                    onChange={(e) => setFormData({...formData, porcentajeGrasa: e.target.value})}
                    className="h-14 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-0 transition-all bg-gray-50 text-center text-lg"
                  />
                </div>
                
                <div>
                  <Label htmlFor="masa_muscular" className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                    💪 Masa muscular (kg)
                  </Label>
                  <Input
                    id="masa_muscular"
                    type="number"
                    step="0.1"
                    placeholder="Ej: 45.8"
                    value={formData.masa_muscular}
                    onChange={(e) => setFormData({...formData, masa_muscular: e.target.value})}
                    className="h-14 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-0 transition-all bg-gray-50 text-center text-lg"
                  />
                </div>
              </div>
              
              <div className="mt-4 p-4 bg-green-50 rounded-xl border border-green-200">
                <p className="text-sm text-green-700">
                  💡 <strong>Tip:</strong> Estos datos requieren equipos especializados como báscula de bioimpedancia.
                </p>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Ruler className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Medidas Corporales</h3>
              <p className="text-gray-600">Circunferencias en centímetros</p>
            </div>
            
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="cintura" className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                    📏 Cintura
                  </Label>
                  <Input
                    id="cintura"
                    type="number"
                    step="0.1"
                    placeholder="cm"
                    value={formData.cintura}
                    onChange={(e) => setFormData({...formData, cintura: e.target.value})}
                    className="h-12 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-all bg-gray-50 text-center"
                  />
                </div>
                
                <div>
                  <Label htmlFor="brazo" className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                    💪 Brazo
                  </Label>
                  <Input
                    id="brazo"
                    type="number"
                    step="0.1"
                    placeholder="cm"
                    value={formData.brazo}
                    onChange={(e) => setFormData({...formData, brazo: e.target.value})}
                    className="h-12 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-all bg-gray-50 text-center"
                  />
                </div>
                
                <div>
                  <Label htmlFor="pecho" className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                    🫁 Pecho
                  </Label>
                  <Input
                    id="pecho"
                    type="number"
                    step="0.1"
                    placeholder="cm"
                    value={formData.pecho}
                    onChange={(e) => setFormData({...formData, pecho: e.target.value})}
                    className="h-12 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-all bg-gray-50 text-center"
                  />
                </div>
                
                <div>
                  <Label htmlFor="cadera" className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                    🍑 Cadera
                  </Label>
                  <Input
                    id="cadera"
                    type="number"
                    step="0.1"
                    placeholder="cm"
                    value={formData.cadera}
                    onChange={(e) => setFormData({...formData, cadera: e.target.value})}
                    className="h-12 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-all bg-gray-50 text-center"
                  />
                </div>
                
                <div className="col-span-2">
                  <Label htmlFor="muslo" className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                    🦵 Muslo
                  </Label>
                  <Input
                    id="muslo"
                    type="number"
                    step="0.1"
                    placeholder="cm"
                    value={formData.muslo}
                    onChange={(e) => setFormData({...formData, muslo: e.target.value})}
                    className="h-12 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-all bg-gray-50 text-center"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-orange-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <StickyNote className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Notas y Observaciones</h3>
              <p className="text-gray-600">Agrega comentarios sobre tu progreso</p>
            </div>
            
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <Label htmlFor="notas" className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                💭 ¿Cómo te sientes hoy?
              </Label>
              <Textarea
                id="notas"
                placeholder="Describe cómo te sientes, si has notado cambios, objetivos alcanzados, etc..."
                value={formData.notas}
                onChange={(e) => setFormData({...formData, notas: e.target.value})}
                className="resize-none border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-0 transition-all bg-gray-50 min-h-[120px]"
                rows={5}
              />
            </div>
            
            <div className="bg-orange-50 rounded-xl p-4 border border-orange-200">
              <p className="text-sm text-orange-700">
                ✨ <strong>Casi listo:</strong> Revisa toda tu información antes de guardar.
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <section className="px-4 py-4">
        <Card className="shadow-lg border-0">
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-6 bg-gray-200 rounded-lg w-1/3"></div>
              <div className="h-40 bg-gray-200 rounded-xl"></div>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  const processChartData = () => {
    if (!progreso || progreso.length === 0) {
      return { labels: [], datasets: [] };
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const labels = sortedProgreso.map(p => new Date(p.fecha).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }));
    const pesos = sortedProgreso.map(p => parseFloat(p.peso || '0'));

    return {
      labels,
      datasets: [{
        label: 'Peso (kg)',
        data: pesos,
        borderColor: 'rgb(99, 102, 241)',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(99, 102, 241)',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 3,
        pointRadius: 6,
        pointHoverRadius: 8
      }]
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1f2937',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: '#374151',
        borderWidth: 1,
        cornerRadius: 12,
        displayColors: false
      }
    },
    scales: {
      y: {
        beginAtZero: false,
        grid: { color: 'rgba(156, 163, 175, 0.2)' },
        ticks: { color: '#6b7280' }
      },
      x: {
        grid: { display: false },
        ticks: { color: '#6b7280' }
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
      <Card className="shadow-lg border-0 bg-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold text-gray-900">Mi Progreso</h3>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg">
                  <Plus className="w-4 h-4 mr-2" />
                  Nuevo registro
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] max-w-lg mx-auto max-h-[90vh] overflow-hidden rounded-3xl border-0 shadow-2xl bg-gray-50">
                <DialogHeader className="text-center py-6 bg-white rounded-t-3xl border-b border-gray-100">
                  <DialogTitle className="text-2xl font-bold text-gray-900 mb-2">
                    Registro de Progreso
                  </DialogTitle>
                  <p className="text-gray-600 text-sm mb-4">
                    Paso {currentStep} de {totalSteps}
                  </p>
                  <Progress value={progressPercent} className="h-2" />
                </DialogHeader>
                
                {/* Steps indicator */}
                <div className="px-6 py-4 bg-white">
                  <div className="flex justify-center space-x-2">
                    {steps.map((step, index) => {
                      const StepIcon = step.icon;
                      const isActive = currentStep === step.id;
                      const isCompleted = currentStep > step.id;
                      
                      return (
                        <div
                          key={step.id}
                          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                            isCompleted
                              ? 'bg-green-500 text-white'
                              : isActive
                              ? `bg-gradient-to-r ${step.color} text-white`
                              : 'bg-gray-200 text-gray-400'
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="w-5 h-5" />
                          ) : (
                            <StepIcon className="w-5 h-5" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
                  <div className="px-6 py-4">
                    {renderStepContent()}
                  </div>
                  
                  {/* Navigation buttons */}
                  <div className="px-6 py-6 bg-white border-t border-gray-100 flex gap-3 rounded-b-3xl">
                    {currentStep > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handlePrevious}
                        className="flex-1 h-12 border-2 border-gray-200 rounded-xl hover:bg-gray-50 font-semibold"
                      >
                        <ChevronLeft className="w-4 h-4 mr-2" />
                        Anterior
                      </Button>
                    )}
                    
                    {currentStep < totalSteps ? (
                      <Button
                        type="button"
                        onClick={handleNext}
                        className={`flex-1 h-12 font-semibold rounded-xl bg-gradient-to-r ${steps[currentStep - 1].color} hover:opacity-90 text-white shadow-lg`}
                      >
                        Siguiente
                        <ChevronRight className="w-4 h-4 ml-2" />
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        disabled={addProgressMutation.isPending}
                        className="flex-1 h-12 font-bold rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg"
                      >
                        {addProgressMutation.isPending ? (
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Guardando...
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Check className="w-4 h-4" />
                            Guardar progreso
                          </div>
                        )}
                      </Button>
                    )}
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {hasData ? (
            <div className="space-y-6">
              <div className="flex items-center gap-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl">
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-1">Peso actual</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.current} kg</p>
                </div>
                {stats.change !== 0 && (
                  <div className="flex items-center gap-2">
                    {stats.trend === 'up' ? (
                      <TrendingUp className="w-5 h-5 text-orange-500" />
                    ) : stats.trend === 'down' ? (
                      <TrendingDown className="w-5 h-5 text-green-500" />
                    ) : (
                      <Minus className="w-5 h-5 text-gray-500" />
                    )}
                    <div className="text-center">
                      <p className="text-xs text-gray-600">Cambio total</p>
                      <p className={`text-sm font-bold ${
                        stats.trend === 'down' ? 'text-green-600' : 
                        stats.trend === 'up' ? 'text-orange-600' : 
                        'text-gray-600'
                      }`}>
                        {stats.change > 0 ? '+' : ''}{stats.change.toFixed(1)} kg
                      </p>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="h-72 bg-white rounded-2xl p-4 border border-gray-100">
                <Line data={chartData} options={chartOptions} />
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <TrendingUp className="w-10 h-10 text-gray-400" />
              </div>
              <h4 className="text-xl font-bold text-gray-900 mb-3">Comienza tu seguimiento</h4>
              <p className="text-gray-600 mb-6 max-w-sm mx-auto">
                Registra tu progreso para ver tu evolución y alcanzar tus objetivos fitness
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
