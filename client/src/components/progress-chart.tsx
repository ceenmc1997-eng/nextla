import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Plus, TrendingUp, TrendingDown, Minus, ChevronLeft, ChevronRight, Check, User, Activity, Ruler, StickyNote, Clock } from "lucide-react";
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
        const token = localStorage.getItem("token");
        const res = await fetch(`/api/progreso/${userId}`, {
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });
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

  // Check if there's already a progress entry for a specific date
  const getProgressForDate = (dateStr: string) => {
    if (!progreso || !Array.isArray(progreso)) return null;
    return progreso.find(p => p.fecha === dateStr);
  };

  // Get progress for today
  const getTodayProgress = () => {
    const today = new Date().toISOString().split('T')[0];
    return getProgressForDate(today);
  };

  // Check if we can edit progress for the last 5 days
  const canEditRecentProgress = () => {
    if (!progreso || !Array.isArray(progreso)) return false;
    
    const last5Days = Array.from({ length: 5 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      return date.toISOString().split('T')[0];
    });

    return progreso.some(p => last5Days.includes(p.fecha));
  };

  // Get the most recent progress entry from the last 5 days
  const getRecentEditableProgress = () => {
    if (!progreso || !Array.isArray(progreso)) return null;
    
    const last5Days = Array.from({ length: 5 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      return date.toISOString().split('T')[0];
    });

    const recentProgress = progreso.filter(p => last5Days.includes(p.fecha));
    if (recentProgress.length === 0) return null;

    // Return the most recent one
    return recentProgress.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())[0];
  };

  // Check if user can add new progress (15 days since last entry)
  const canAddNewProgress = () => {
    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) return true;

    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysDifference = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));

    return daysDifference >= 15;
  };

  const todayProgress = getTodayProgress();
  const recentEditableProgress = getRecentEditableProgress();
  const canAdd = canAddNewProgress();
  const canEditRecent = canEditRecentProgress();
  
  // Show add new progress button if 15 days have passed and no today's progress
  const shouldShowAddNewButton = canAdd && !todayProgress;
  
  const daysUntilNext = () => {
    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) return 0;

    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysDifference = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));

    return Math.max(0, 15 - daysDifference);
  };

  const [editingProgress, setEditingProgress] = useState<any>(null);

  const addProgressMutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        const token = localStorage.getItem("token");
        const endpoint = editingProgress ? `/api/progreso/${editingProgress.id}` : "/api/progreso";
        const method = editingProgress ? "PUT" : "POST";
        const res = await fetch(endpoint, {
          method,
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(data)
        });
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return await res.json();
      } catch (error) {
        console.error("Error saving progress:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso", userId] });
      setIsDialogOpen(false);
      setCurrentStep(1);
      setEditingProgress(null);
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
        title: editingProgress ? "✅ Progreso actualizado" : "✅ Progreso registrado",
        description: editingProgress ? "Tu progreso ha sido actualizado exitosamente." : "Tu progreso ha sido guardado exitosamente."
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

  const deleteProgressMutation = useMutation({
    mutationFn: async (progressId: number) => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`/api/progreso/${progressId}`, {
          method: "DELETE",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return await res.json();
      } catch (error) {
        console.error("Error deleting progress:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso", userId] });
      toast({
        title: "✅ Progreso eliminado",
        description: "El registro de progreso ha sido eliminado exitosamente."
      });
    },
    onError: (error) => {
      console.error("Delete error:", error);
      toast({
        title: "❌ Error",
        description: "No se pudo eliminar el progreso. Inténtalo de nuevo.",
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

  // Load existing progress data when editing
  useEffect(() => {
    if (editingProgress && isDialogOpen) {
      setFormData({
        peso: editingProgress.peso?.toString() || "",
        porcentajeGrasa: editingProgress.porcentajeGrasa?.toString() || "",
        masa_muscular: editingProgress.masa_muscular?.toString() || "",
        brazo: editingProgress.medidas?.brazo?.toString() || "",
        pecho: editingProgress.medidas?.pecho?.toString() || "",
        cintura: editingProgress.medidas?.cintura?.toString() || "",
        cadera: editingProgress.medidas?.cadera?.toString() || "",
        muslo: editingProgress.medidas?.muslo?.toString() || "",
        notas: editingProgress.notas || "",
        fecha: editingProgress.fecha
      });
    } else if (!editingProgress && isDialogOpen) {
      // Reset form for new progress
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
    }
  }, [editingProgress, isDialogOpen]);

  const handleNext = () => {
    if (currentStep === 1) {
      if (!formData.peso || formData.peso.trim() === "") {
        toast({
          title: "⚠️ Campo requerido",
          description: "El peso es obligatorio para continuar.",
          variant: "destructive"
        });
        return;
      }

      const pesoNum = parseFloat(formData.peso);
      if (isNaN(pesoNum) || pesoNum <= 0) {
        toast({
          title: "⚠️ Error de validación",
          description: "El peso debe ser un número válido mayor que 0.",
          variant: "destructive"
        });
        return;
      }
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

    if (!formData.peso || formData.peso.trim() === "") {
      toast({
        title: "⚠️ Error de validación",
        description: "El peso es obligatorio.",
        variant: "destructive"
      });
      return;
    }

    // Validate peso is a valid number
    const pesoNum = parseFloat(formData.peso);
    if (isNaN(pesoNum) || pesoNum <= 0) {
      toast({
        title: "⚠️ Error de validación",
        description: "El peso debe ser un número válido mayor que 0.",
        variant: "destructive"
      });
      return;
    }

    const medidas = {
      brazo: formData.brazo && formData.brazo.trim() !== "" ? formData.brazo : null,
      pecho: formData.pecho && formData.pecho.trim() !== "" ? formData.pecho : null,
      cintura: formData.cintura && formData.cintura.trim() !== "" ? formData.cintura : null,
      cadera: formData.cadera && formData.cadera.trim() !== "" ? formData.cadera : null,
      muslo: formData.muslo && formData.muslo.trim() !== "" ? formData.muslo : null
    };

    const progressData = {
      usuarioId: userId,
      peso: formData.peso,
      porcentajeGrasa: formData.porcentajeGrasa && formData.porcentajeGrasa.trim() !== "" ? formData.porcentajeGrasa : null,
      masa_muscular: formData.masa_muscular && formData.masa_muscular.trim() !== "" ? formData.masa_muscular : null,
      medidas: medidas,
      notas: formData.notas && formData.notas.trim() !== "" ? formData.notas : null,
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
                <Label className="text-sm font-semibold text-gray-700 mb-4 block flex items-center gap-2">
                  📅 Selecciona el día del registro
                </Label>

                {/* Circular day selector */}
                <div className="mb-6 px-2">
                  <div className="grid grid-cols-3 gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl shadow-inner border border-blue-100 max-w-sm mx-auto">
                    {Array.from({ length: 6 }, (_, i) => {
                      const date = new Date();
                      date.setDate(date.getDate() - i);
                      const dateStr = date.toISOString().split('T')[0];
                      const dayName = date.toLocaleDateString('es-ES', { weekday: 'short' });
                      const dayNumber = date.getDate();
                      const isSelected = formData.fecha === dateStr;
                      const isToday = i === 0;
                      const isDisabled = editingProgress && editingProgress.fecha !== dateStr;

                      return (
                        <div key={dateStr} className="relative flex justify-center">
                          <button
                            type="button"
                            onClick={() => !isDisabled && setFormData({...formData, fecha: dateStr})}
                            disabled={isDisabled}
                            className={`relative flex flex-col items-center justify-center w-16 h-16 rounded-full transition-all duration-300 font-semibold group ${
                              isDisabled
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-2 border-gray-200'
                                : isSelected
                                ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg transform scale-105 ring-2 ring-blue-200'
                                : 'bg-white text-gray-700 hover:bg-gradient-to-br hover:from-blue-50 hover:to-indigo-50 border-2 border-gray-200 hover:border-blue-300 hover:shadow-md hover:scale-105'
                            }`}
                          >
                            <span className={`text-xs font-medium transition-all ${
                              isSelected ? 'text-blue-100' : 'text-gray-500 group-hover:text-blue-600'
                            }`}>
                              {dayName.slice(0, 3).toUpperCase()}
                            </span>
                            <span className={`text-base font-bold transition-all ${
                              isSelected ? 'text-white' : 'text-gray-900 group-hover:text-blue-700'
                            }`}>
                              {dayNumber}
                            </span>
                          </button>

                          {/* Today indicator */}
                          {isToday && (
                            <div className="absolute -top-1 -right-1">
                              <div className={`w-2.5 h-2.5 rounded-full ${
                                isSelected ? 'bg-yellow-300' : 'bg-blue-500'
                              } shadow-md border border-white animate-pulse`} />
                            </div>
                          )}

                          {/* Selection indicator */}
                          {isSelected && (
                            <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2">
                              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full shadow-sm" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="text-center">
                  <p className="text-sm text-gray-600">
                    Fecha seleccionada: <span className="font-semibold text-blue-600">
                      {new Date(formData.fecha).toLocaleDateString('es-ES', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </span>
                  </p>
                </div>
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
                  className="h-12 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-0 transition-all bg-gray-50 text-center text-base font-semibold"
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
                    className="h-12 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-0 transition-all bg-gray-50 text-center text-base"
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
                    className="h-12 border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-0 transition-all bg-gray-50 text-center text-base"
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
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="cintura" className="text-sm font-semibold text-gray-700 mb-2 block flex items-center gap-2">
                      📏 Cintura
                    </Label>
                    <Input
                      id="cintura"
                      type="number"
                      step="0.1"
                      placeholder="cm"
                      value={formData.cintura}
                      onChange={(e) => setFormData({...formData, cintura: e.target.value})}
                      className="h-12 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-all bg-gray-50 text-center text-base"
                    />
                  </div>

                  <div>
                    <Label htmlFor="brazo" className="text-sm font-semibold text-gray-700 mb-2 block flex items-center gap-2">
                      💪 Brazo
                    </Label>
                    <Input
                      id="brazo"
                      type="number"
                      step="0.1"
                      placeholder="cm"
                      value={formData.brazo}
                      onChange={(e) => setFormData({...formData, brazo: e.target.value})}
                      className="h-12 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-all bg-gray-50 text-center text-base"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="pecho" className="text-sm font-semibold text-gray-700 mb-2 block flex items-center gap-2">
                      🫁 Pecho
                    </Label>
                    <Input
                      id="pecho"
                      type="number"
                      step="0.1"
                      placeholder="cm"
                      value={formData.pecho}
                      onChange={(e) => setFormData({...formData, pecho: e.target.value})}
                      className="h-12 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-all bg-gray-50 text-center text-base"
                    />
                  </div>

                  <div>
                    <Label htmlFor="cadera" className="text-sm font-semibold text-gray-700 mb-2 block flex items-center gap-2">
                      🍑 Cadera
                    </Label>
                    <Input
                      id="cadera"
                      type="number"
                      step="0.1"
                      placeholder="cm"
                      value={formData.cadera}
                      onChange={(e) => setFormData({...formData, cadera: e.target.value})}
                      className="h-12 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-all bg-gray-50 text-center text-base"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="muslo" className="text-sm font-semibold text-gray-700 mb-2 block flex items-center gap-2">
                    🦵 Muslo
                  </Label>
                  <Input
                    id="muslo"
                    type="number"
                    step="0.1"
                    placeholder="cm"
                    value={formData.muslo}
                    onChange={(e) => setFormData({...formData, muslo: e.target.value})}
                    className="h-12 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-all bg-gray-50 text-center text-base"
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
          {/* Header Section */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Mi Progreso</h3>
                {hasData && (
                  <p className="text-sm text-gray-600 mt-1">
                    {progreso.length} registro{progreso.length !== 1 ? 's' : ''} guardado{progreso.length !== 1 ? 's' : ''}
                  </p>
                )}
              </div>
            </div>

            {/* Professional Status and Actions Section */}
            <div className="space-y-4">
              {/* Today's progress status or recent progress editing */}
              {todayProgress ? (
                <div className="bg-gradient-to-r from-emerald-50 via-green-50 to-teal-50 border border-emerald-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-emerald-500 to-green-600 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                        <Check className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-emerald-900 text-base sm:text-lg">Progreso registrado</p>
                        <p className="text-xs sm:text-sm text-emerald-700 font-medium break-words">
                          Hoy - {new Date(todayProgress.fecha).toLocaleDateString('es-ES', { 
                            weekday: 'short', 
                            month: 'short', 
                            day: 'numeric' 
                          })} • Peso: {todayProgress.peso} kg
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                          <Button 
                            size="sm"
                            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg font-semibold px-3 py-2 text-xs sm:text-sm"
                            onClick={() => {
                              setEditingProgress(todayProgress);
                            }}
                          >
                            <Ruler className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            Editar
                          </Button>
                        </DialogTrigger>

                  <DialogContent className="w-[95vw] max-w-lg mx-auto h-[90vh] rounded-3xl border-0 shadow-2xl bg-gray-50 flex flex-col overflow-hidden">
                          <DialogHeader className="text-center py-6 bg-white rounded-t-3xl border-b border-gray-100 flex-shrink-0">
                            <DialogTitle className="text-2xl font-bold text-gray-900 mb-2">
                              Editar Progreso de Hoy
                            </DialogTitle>
                            <p className="text-gray-600 text-sm mb-4">
                              Paso {currentStep} de {totalSteps}
                            </p>
                            <Progress value={progressPercent} className="h-2" />
                          </DialogHeader>

                          {/* Steps indicator */}
                          <div className="px-6 py-4 bg-white flex-shrink-0">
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

                          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
                            <div className="flex-1 overflow-y-auto px-6 py-4">
                              {renderStepContent()}
                            </div>

                            {/* Navigation buttons */}
                            <div className="px-6 py-6 bg-white border-t border-gray-100 flex gap-3 rounded-b-3xl flex-shrink-0">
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
                                      Actualizando...
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <Check className="w-4 h-4" />
                                      Actualizar progreso
                                    </div>
                                  )}
                                </Button>
                              )}
                            </div>
                          </form>
                        </DialogContent>
                      </Dialog>
                      
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
                        onClick={() => {
                          if (window.confirm("¿Estás seguro de que quieres eliminar el registro de progreso de hoy?\n\nEsta acción no se puede deshacer.")) {
                            deleteProgressMutation.mutate(todayProgress.id);
                          }
                        }}
                        disabled={deleteProgressMutation.isPending}
                      >
                        {deleteProgressMutation.isPending ? (
                          <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <Minus className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : canEditRecent && recentEditableProgress ? (
                <div className="bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border border-amber-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                        <Ruler className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-amber-900 text-base sm:text-lg">Progreso disponible para editar</p>
                        <p className="text-xs sm:text-sm text-amber-700 font-medium break-words">
                          {new Date(recentEditableProgress.fecha).toLocaleDateString('es-ES', { 
                            weekday: 'long', 
                            month: 'short', 
                            day: 'numeric' 
                          })} • Peso: {recentEditableProgress.peso} kg
                        </p>
                        <p className="text-xs text-amber-600 mt-1">
                          Puedes editar progresos de los últimos 5 días
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                          <Button 
                            size="sm"
                            className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-lg font-semibold px-3 py-2 text-xs sm:text-sm"
                            onClick={() => {
                              setEditingProgress(recentEditableProgress);
                            }}
                          >
                            <Ruler className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            Editar
                          </Button>
                        </DialogTrigger>
                        
                        <DialogContent className="w-[95vw] max-w-lg mx-auto h-[90vh] rounded-3xl border-0 shadow-2xl bg-gray-50 flex flex-col overflow-hidden">
                          <DialogHeader className="text-center py-6 bg-white rounded-t-3xl border-b border-gray-100 flex-shrink-0">
                            <DialogTitle className="text-2xl font-bold text-gray-900 mb-2">
                              Editar Progreso
                            </DialogTitle>
                            <p className="text-gray-600 text-sm mb-4">
                              Paso {currentStep} de {totalSteps}
                            </p>
                            <Progress value={progressPercent} className="h-2" />
                          </DialogHeader>

                          {/* Steps indicator */}
                          <div className="px-6 py-4 bg-white flex-shrink-0">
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

                          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
                            <div className="flex-1 overflow-y-auto px-6 py-4">
                              {renderStepContent()}
                            </div>

                            {/* Navigation buttons */}
                            <div className="px-6 py-6 bg-white border-t border-gray-100 flex gap-3 rounded-b-3xl flex-shrink-0">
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
                                  className="flex-1 h-12 font-bold rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-lg"
                                >
                                  {addProgressMutation.isPending ? (
                                    <div className="flex items-center gap-2">
                                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                      Actualizando...
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <Check className="w-4 h-4" />
                                      Actualizar progreso
                                    </div>
                                  )}
                                </Button>
                              )}
                            </div>
                          </form>
                        </DialogContent>
                      </Dialog>
                      
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
                        onClick={() => {
                          if (window.confirm("¿Estás seguro de que quieres eliminar este registro de progreso?\n\nEsta acción no se puede deshacer.")) {
                            deleteProgressMutation.mutate(recentEditableProgress.id);
                          }
                        }}
                        disabled={deleteProgressMutation.isPending}
                      >
                        {deleteProgressMutation.isPending ? (
                          <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <Minus className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : shouldShowAddNewButton ? (
                <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border border-blue-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                        <Plus className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-blue-900 text-base sm:text-lg">¡Tiempo de nuevo progreso!</p>
                        <p className="text-xs sm:text-sm text-blue-700 font-medium break-words">
                          Han pasado 15 días, puedes registrar un nuevo progreso
                        </p>
                        <p className="text-xs text-blue-600 mt-1">
                          Registra tus nuevas medidas y continúa tu evolución
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-center sm:justify-end">
                      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                          <Button 
                            size="default"
                            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg font-semibold px-4 py-3 text-sm"
                            onClick={() => {
                              setEditingProgress(null);
                            }}
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Nuevo progreso
                          </Button>
                        </DialogTrigger>
                        
                        <DialogContent className="w-[95vw] max-w-lg mx-auto h-[90vh] rounded-3xl border-0 shadow-2xl bg-gray-50 flex flex-col overflow-hidden">
                          <DialogHeader className="text-center py-6 bg-white rounded-t-3xl border-b border-gray-100 flex-shrink-0">
                            <DialogTitle className="text-2xl font-bold text-gray-900 mb-2">
                              Nuevo Registro de Progreso
                            </DialogTitle>
                            <p className="text-gray-600 text-sm mb-4">
                              Paso {currentStep} de {totalSteps}
                            </p>
                            <Progress value={progressPercent} className="h-2" />
                          </DialogHeader>

                          {/* Steps indicator */}
                          <div className="px-6 py-4 bg-white flex-shrink-0">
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

                          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
                            <div className="flex-1 overflow-y-auto px-6 py-4">
                              {renderStepContent()}
                            </div>

                            {/* Navigation buttons */}
                            <div className="px-6 py-6 bg-white border-t border-gray-100 flex gap-3 rounded-b-3xl flex-shrink-0">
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
                  </div>
                </div>
              ) : !canAdd ? (
                <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-yellow-50 border border-amber-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                        <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-amber-900 text-base sm:text-lg">Progreso en espera</p>
                        <p className="text-xs sm:text-sm text-amber-700 font-medium break-words">
                          Próximo registro disponible en {daysUntilNext()} día{daysUntilNext() !== 1 ? 's' : ''}
                        </p>
                        <p className="text-xs text-amber-600 mt-1">
                          Recomendamos esperar 15 días entre registros para obtener mejores resultados
                        </p>
                      </div>
                    </div>
                    <div className="text-center sm:text-right">
                      <div className="text-xl sm:text-2xl font-bold text-amber-700">{daysUntilNext()}</div>
                      <div className="text-xs text-amber-600 font-medium">días restantes</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border border-blue-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                        <Plus className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-blue-900 text-base sm:text-lg">¡Momento perfecto!</p>
                        <p className="text-xs sm:text-sm text-blue-700 font-medium break-words">
                          Ya puedes registrar tu progreso de hoy
                        </p>
                        <p className="text-xs text-blue-600 mt-1">
                          Registra tus medidas y observa tu evolución
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-center sm:justify-end">
                      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                          <Button 
                            size="default"
                            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg font-semibold px-4 py-3 text-sm"
                            onClick={() => {
                              setEditingProgress(null);
                            }}
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Registrar progreso
                          </Button>
                        </DialogTrigger>
                      
                      <DialogContent className="w-[95vw] max-w-lg mx-auto h-[90vh] rounded-3xl border-0 shadow-2xl bg-gray-50 flex flex-col overflow-hidden">
                        <DialogHeader className="text-center py-6 bg-white rounded-t-3xl border-b border-gray-100 flex-shrink-0">
                          <DialogTitle className="text-2xl font-bold text-gray-900 mb-2">
                            {editingProgress ? 'Editar Progreso' : 'Registro de Progreso'}
                          </DialogTitle>
                          <p className="text-gray-600 text-sm mb-4">
                            Paso {currentStep} de {totalSteps}
                          </p>
                          <Progress value={progressPercent} className="h-2" />
                        </DialogHeader>

                        {/* Steps indicator */}
                        <div className="px-6 py-4 bg-white flex-shrink-0">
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

                        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
                          <div className="flex-1 overflow-y-auto px-6 py-4">
                            {renderStepContent()}
                          </div>

                          {/* Navigation buttons */}
                          <div className="px-6 py-6 bg-white border-t border-gray-100 flex gap-3 rounded-b-3xl flex-shrink-0">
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
                </div>
              )}
            </div>
          </div>

          {hasData ? (
            <div className="space-y-6">
              {/* Compact Progress Statistics */}
              <div className="grid grid-cols-3 gap-3">
                {/* Current Weight - Smaller */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-3 border border-blue-200 shadow-sm">
                  <div className="text-center">
                    <p className="text-xs text-blue-700 mb-1 font-medium">Peso Actual</p>
                    <p className="text-lg font-bold text-blue-900">{stats.current} kg</p>
                    <p className="text-xs text-blue-600 mt-1">
                      {todayProgress ? 'Hoy' : 'Último'}
                    </p>
                  </div>
                </div>

                {/* Initial Weight - Smaller */}
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-3 border border-purple-200 shadow-sm">
                  <div className="text-center">
                    <p className="text-xs text-purple-700 mb-1 font-medium">Peso Inicial</p>
                    <p className="text-lg font-bold text-purple-900">{stats.initial} kg</p>
                    <p className="text-xs text-purple-600 mt-1">
                      Inicio
                    </p>
                  </div>
                </div>

                {/* Percentage Change - New Third Card */}
                <div className={`bg-gradient-to-br rounded-xl p-3 border shadow-sm ${
                  stats.trend === 'down' 
                    ? 'from-emerald-50 to-green-100 border-emerald-200' 
                    : stats.trend === 'up'
                    ? 'from-amber-50 to-orange-100 border-amber-200'
                    : 'from-slate-50 to-gray-100 border-slate-200'
                }`}>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      {stats.trend === 'up' ? (
                        <TrendingUp className="w-3 h-3 text-amber-600" />
                      ) : stats.trend === 'down' ? (
                        <TrendingDown className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Minus className="w-3 h-3 text-slate-600" />
                      )}
                      <p className={`text-xs font-medium ${
                        stats.trend === 'down' ? 'text-emerald-700' : 
                        stats.trend === 'up' ? 'text-amber-700' : 
                        'text-slate-700'
                      }`}>
                        % Cambio
                      </p>
                    </div>
                    <p className={`text-lg font-bold ${
                      stats.trend === 'down' ? 'text-emerald-900' : 
                      stats.trend === 'up' ? 'text-amber-900' : 
                      'text-slate-900'
                    }`}>
                      {stats.initial > 0 ? `${stats.change > 0 ? '+' : ''}${((stats.change / stats.initial) * 100).toFixed(1)}%` : '0.0%'}
                    </p>
                    <p className={`text-xs mt-1 ${
                      stats.trend === 'down' ? 'text-emerald-600' : 
                      stats.trend === 'up' ? 'text-amber-600' : 
                      'text-slate-600'
                    }`}>
                      {stats.change > 0 ? 'Ganancia' : stats.change < 0 ? 'Pérdida' : 'Estable'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Additional Change Summary Card */}
              <div className={`bg-gradient-to-r rounded-xl p-4 border shadow-sm ${
                stats.trend === 'down' 
                  ? 'from-green-50 to-emerald-50 border-green-200' 
                  : stats.trend === 'up'
                  ? 'from-orange-50 to-amber-50 border-orange-200'
                  : 'from-gray-50 to-slate-50 border-gray-200'
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shadow-md flex-shrink-0 ${
                      stats.trend === 'down' 
                        ? 'bg-gradient-to-br from-green-500 to-emerald-600' 
                        : stats.trend === 'up'
                        ? 'bg-gradient-to-br from-orange-500 to-amber-600'
                        : 'bg-gradient-to-br from-gray-500 to-slate-600'
                    }`}>
                      {stats.trend === 'up' ? (
                        <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      ) : stats.trend === 'down' ? (
                        <TrendingDown className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      ) : (
                        <Minus className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className={`font-bold text-base sm:text-lg break-words ${
                        stats.trend === 'down' ? 'text-green-900' : 
                        stats.trend === 'up' ? 'text-amber-900' : 
                        'text-gray-900'
                      }`}>
                        {stats.change > 0 ? '+' : ''}{stats.change.toFixed(1)} kg desde el inicio
                      </p>
                      <p className={`text-xs sm:text-sm break-words ${
                        stats.trend === 'down' ? 'text-green-700' : 
                        stats.trend === 'up' ? 'text-amber-700' : 
                        'text-gray-700'
                      }`}>
                        {stats.trend === 'down' ? '¡Excelente progreso en pérdida de peso!' : 
                         stats.trend === 'up' ? '¡Progreso constante en ganancia de peso!' : 
                         'Peso estable, mantén el buen trabajo'}
                      </p>
                    </div>
                  </div>
                  <div className="text-center sm:text-right">
                    <div className={`text-xl sm:text-2xl font-bold ${
                      stats.trend === 'down' ? 'text-green-700' : 
                      stats.trend === 'up' ? 'text-amber-700' : 
                      'text-gray-700'
                    }`}>
                      {progreso.length}
                    </div>
                    <div className={`text-xs font-medium ${
                      stats.trend === 'down' ? 'text-green-600' : 
                      stats.trend === 'up' ? 'text-amber-600' : 
                      'text-gray-600'
                    }`}>
                      registro{progreso.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Chart */}
              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold text-gray-900">Evolución del Peso</h4>
                  <div className="text-sm text-gray-500">
                    {progreso.length} punto{progreso.length !== 1 ? 's' : ''} de datos
                  </div>
                </div>
                <div className="h-72">
                  <Line data={chartData} options={chartOptions} />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                <TrendingUp className="w-12 h-12 text-blue-500" />
              </div>
              <h4 className="text-2xl font-bold text-gray-900 mb-3">¡Comienza tu transformación!</h4>
              <p className="text-gray-600 mb-6 max-w-md mx-auto leading-relaxed">
                Registra tu primer progreso para comenzar a monitorear tu evolución y alcanzar tus objetivos fitness de manera efectiva.
              </p>
              <div className="bg-blue-50 rounded-xl p-4 max-w-sm mx-auto border border-blue-200">
                <p className="text-sm text-blue-700">
                  💡 <strong>Tip:</strong> Registra tu progreso cada 15 días para obtener un seguimiento óptimo.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}