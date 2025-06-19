import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress as ProgressBar } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  Trophy, 
  Target, 
  Calendar, 
  TrendingUp, 
  TrendingDown,
  Clock,
  Heart,
  Award,
  CheckCircle2,
  Zap,
  Star,
  Dumbbell,
  Apple,
  Activity,
  BarChart3,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Minus,
  Users,
  Timer,
  Flame,
  Weight,
  PlayCircle,
  PauseCircle,
  Settings,
  Sparkles,
  Calendar as CalendarIcon,
  MoreHorizontal,
  MapPin,
  Crown,
  Diamond,
  Gem,
  Plus,
  Edit3,
  Save,
  X,
  Ruler,
  Scale,
  Muscle,
  Percent,
  User,
  FileText,
  AlertCircle,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff
} from "lucide-react";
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

export default function Progress() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingProgress, setEditingProgress] = useState<any>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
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

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <BarChart3 className="w-8 h-8 text-white" />
          </div>
          <p className="text-white/80 font-medium">Cargando tu progreso VIP...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-800 flex items-center justify-center">
        <div className="text-center p-6">
          <div className="w-16 h-16 bg-gradient-to-br from-red-400 to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-white font-bold text-lg mb-2">Error al cargar datos</h3>
          <p className="text-white/70 mb-4">No se pudieron cargar los datos de progreso</p>
          <Button 
            onClick={() => window.location.reload()}
            className="bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700"
          >
            Intentar de nuevo
          </Button>
        </div>
      </div>
    );
  }

  const { data: progreso = [], isLoading, error } = useQuery({
    queryKey: [`/api/progreso/${user.id}`],
    enabled: !!user.id,
    refetchInterval: 5000,
    retry: 3,
    staleTime: 30000
  });

  if (error) {
    console.error('Error loading progress:', error);
  }

  // Generar fechas disponibles
  const generateAvailableDates = () => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i <= 5; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      dates.push(date.toISOString().split('T')[0]);
    }
    return dates;
  };

  const availableDates = generateAvailableDates();

  // Reset form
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
    setCurrentStep(1);
    setSelectedDate("");
    setIsEditMode(false);
    setEditingProgress(null);
    setShowAdvanced(false);
  };

  // Manejar envío del formulario
  const handleSubmit = async () => {
    try {
      const url = isEditMode ? `/api/progreso/${editingProgress.id}` : '/api/progreso';
      const method = isEditMode ? 'PUT' : 'POST';

      const payload = {
        ...formData,
        fecha: selectedDate,
        ...(isEditMode ? {} : { usuarioId: user.id })
      };

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error('Error al guardar');

      queryClient.invalidateQueries({ queryKey: [`/api/progreso/${user.id}`] });

      toast({
        title: isEditMode ? "Progreso actualizado" : "Progreso registrado",
        description: "Los datos se han guardado correctamente",
      });

      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo guardar el progreso",
        variant: "destructive",
      });
    }
  };

  // Datos para el gráfico
  const chartData = {
    labels: progreso.map((p: any) => new Date(p.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })),
    datasets: [
      {
        label: 'Peso (kg)',
        data: progreso.map((p: any) => parseFloat(p.peso)),
        borderColor: 'rgb(139, 92, 246)',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(139, 92, 246)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#fff',
        bodyColor: '#fff',
        borderColor: 'rgba(139, 92, 246, 0.5)',
        borderWidth: 1,
      }
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(255, 255, 255, 0.1)',
        },
        ticks: {
          color: 'rgba(255, 255, 255, 0.8)',
        }
      },
      y: {
        grid: {
          color: 'rgba(255, 255, 255, 0.1)',
        },
        ticks: {
          color: 'rgba(255, 255, 255, 0.8)',
        }
      }
    }
  };

  // Estadísticas calculadas
  const getStats = () => {
    if (progreso.length === 0) return null;

    const sorted = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const latest = sorted[sorted.length - 1];
    const previous = sorted.length > 1 ? sorted[sorted.length - 2] : null;

    const pesoActual = parseFloat(latest.peso);
    const pesoAnterior = previous ? parseFloat(previous.peso) : pesoActual;
    const cambio = pesoActual - pesoAnterior;

    return {
      pesoActual,
      cambio,
      tendencia: cambio > 0.1 ? 'aumento' : cambio < -0.1 ? 'disminucion' : 'estable',
      registros: progreso.length,
      ultimoRegistro: latest.fecha
    };
  };

  const stats = getStats();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-800 relative overflow-hidden">
      {/* Efectos de fondo VIP */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-blue-500/20 to-cyan-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '4s' }}></div>

        {/* Partículas flotantes */}
        <div className="absolute top-20 left-20 w-2 h-2 bg-white/30 rounded-full animate-bounce"></div>
        <div className="absolute top-40 right-32 w-1 h-1 bg-purple-400/50 rounded-full animate-pulse"></div>
        <div className="absolute bottom-32 left-16 w-3 h-3 bg-cyan-400/40 rounded-full animate-ping"></div>
        <div className="absolute top-60 left-1/3 w-1 h-1 bg-pink-400/60 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-60 right-20 w-2 h-2 bg-emerald-400/40 rounded-full animate-bounce" style={{ animationDelay: '3s' }}></div>
      </div>

      <MobileHeader user={user} />

      <main className="pb-20 relative z-10">
        {/* Header VIP */}
        <section className="px-4 pt-4 pb-6">
          <div className="bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl rounded-3xl p-6 relative overflow-hidden shadow-2xl border border-white/20">
            {/* Efectos de glassmorphism */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-3xl"></div>
            <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/10 via-transparent to-cyan-500/10 rounded-3xl"></div>

            {/* Brillo superior */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"></div>

            <div className="relative z-10">
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1 space-y-3 pr-4">
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold text-white leading-tight drop-shadow-lg">
                      Mi Progreso VIP
                    </h1>
                    <Crown className="w-6 h-6 text-yellow-400 animate-pulse drop-shadow-lg" />
                  </div>
                  <p className="text-white/90 text-sm font-medium leading-relaxed max-w-xs drop-shadow">
                    Rastrea tu evolución física con métricas profesionales
                  </p>
                  {stats && (
                    <p className="text-white/70 text-xs">
                      Último registro: {formatDistanceToNow(new Date(stats.ultimoRegistro), { addSuffix: true, locale: es })}
                    </p>
                  )}
                </div>
                <div className="flex-shrink-0 text-center">
                  <div className="relative">
                    <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600 rounded-3xl flex items-center justify-center mb-3 shadow-2xl transform rotate-3 hover:rotate-0 transition-all duration-500 mx-auto border border-emerald-400/30 hover:scale-110">
                      <BarChart3 className="w-9 h-9 text-white drop-shadow-lg animate-pulse" />
                    </div>
                    {/* Anillo de brillo */}
                    <div className="absolute -inset-2 bg-gradient-to-r from-emerald-400/20 via-green-500/20 to-teal-500/20 rounded-3xl blur-md animate-pulse"></div>
                  </div>
                  <div className="text-xs text-white/70 font-medium mb-1">Registros</div>
                  <div className="text-sm font-bold bg-gradient-to-r from-emerald-400 to-green-500 bg-clip-text text-transparent">
                    {stats ? stats.registros : 0} mediciones
                  </div>
                </div>
              </div>

              {/* Estadísticas principales */}
              {stats && (
                <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className="bg-gradient-to-br from-blue-500/20 via-blue-600/10 to-indigo-600/20 backdrop-blur-sm border border-blue-400/30 rounded-2xl p-4 text-center hover:scale-105 transition-all duration-300 transform hover:-rotate-1 shadow-xl group">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-blue-300/50 group-hover:rotate-12 transition-transform duration-300">
                      <Weight className="w-7 h-7 text-white animate-pulse" />
                    </div>
                    <div className="text-xl font-bold leading-tight mb-2 text-white drop-shadow">
                      {stats.pesoActual}kg
                    </div>
                    <div className="text-xs text-blue-200 font-medium leading-relaxed px-1">Peso Actual</div>
                  </div>

                  <div className={`backdrop-blur-sm border rounded-2xl p-4 text-center hover:scale-105 transition-all duration-300 transform hover:rotate-1 shadow-xl group ${
                    stats.tendencia === 'disminucion' ? 'bg-gradient-to-br from-green-500/20 via-green-600/10 to-emerald-600/20 border-green-400/30' :
                    stats.tendencia === 'aumento' ? 'bg-gradient-to-br from-orange-500/20 via-orange-600/10 to-red-600/20 border-orange-400/30' :
                    'bg-gradient-to-br from-gray-500/20 via-gray-600/10 to-slate-600/20 border-gray-400/30'
                  }`}>
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border group-hover:rotate-12 transition-transform duration-300 ${
                      stats.tendencia === 'disminucion' ? 'bg-gradient-to-br from-green-400 to-emerald-500 border-green-300/50' :
                      stats.tendencia === 'aumento' ? 'bg-gradient-to-br from-orange-400 to-red-500 border-orange-300/50' :
                      'bg-gradient-to-br from-gray-400 to-slate-500 border-gray-300/50'
                    }`}>
                      {stats.tendencia === 'disminucion' ? <TrendingDown className="w-7 h-7 text-white animate-pulse" /> :
                       stats.tendencia === 'aumento' ? <TrendingUp className="w-7 h-7 text-white animate-pulse" /> :
                       <Minus className="w-7 h-7 text-white animate-pulse" />}
                    </div>
                    <div className="text-xl font-bold leading-tight mb-2 text-white drop-shadow">
                      {stats.cambio > 0 ? '+' : ''}{stats.cambio.toFixed(1)}kg
                    </div>
                    <div className={`text-xs font-medium leading-relaxed px-1 ${
                      stats.tendencia === 'disminucion' ? 'text-green-200' :
                      stats.tendencia === 'aumento' ? 'text-orange-200' :
                      'text-gray-200'
                    }`}>Cambio</div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-500/20 via-purple-600/10 to-pink-600/20 backdrop-blur-sm border border-purple-400/30 rounded-2xl p-4 text-center hover:scale-105 transition-all duration-300 transform hover:-rotate-1 shadow-xl group">
                    <div className="w-14 h-14 bg-gradient-to-br from-purple-400 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-purple-300/50 group-hover:rotate-12 transition-transform duration-300">
                      <Trophy className="w-7 h-7 text-white animate-pulse" />
                    </div>
                    <div className="text-xl font-bold leading-tight mb-2 text-white drop-shadow">
                      {stats.registros}
                    </div>
                    <div className="text-xs text-purple-200 font-medium leading-relaxed px-1">Registros</div>
                  </div>
                </div>
              )}

              {/* Botón de nuevo registro */}
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    onClick={resetForm}
                    className="w-full bg-gradient-to-r from-emerald-500 via-green-600 to-teal-700 text-white py-4 rounded-2xl shadow-2xl hover:shadow-emerald-500/40 transform hover:scale-105 transition-all duration-300 border border-emerald-400/30 backdrop-blur-sm hover:-translate-y-1"
                  >
                    <Plus className="w-5 h-5 mr-2 animate-pulse" />
                    Registrar Nuevo Progreso VIP
                    <Sparkles className="w-4 h-4 ml-2 animate-spin" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="dialog-content-mobile bg-gradient-to-br from-slate-900 via-purple-900 to-slate-800 border border-white/20 text-white max-w-lg">
                  <DialogHeader className="pb-4 border-b border-white/20">
                    <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                      <Crown className="w-5 h-5 text-yellow-400" />
                      {isEditMode ? "Editar Progreso VIP" : "Nuevo Progreso VIP"}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="space-y-6 py-4">
                    {/* Paso 1: Fecha */}
                    {currentStep === 1 && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="text-center mb-6">
                          <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                            <CalendarIcon className="w-8 h-8 text-white" />
                          </div>
                          <h3 className="text-lg font-bold text-white mb-2">Selecciona la Fecha</h3>
                          <p className="text-white/70 text-sm">Elige cuándo realizaste las mediciones</p>
                        </div>

                        <div className="space-y-3">
                          <Label className="text-white font-medium">Fecha de registro</Label>
                          <Select value={selectedDate} onValueChange={setSelectedDate}>
                            <SelectTrigger className="bg-white/10 border-white/20 text-white">
                              <SelectValue placeholder="Seleccionar fecha" />
                            </SelectTrigger>
                            <SelectContent>
                              {availableDates.map(date => (
                                <SelectItem key={date} value={date}>
                                  {new Date(date).toLocaleDateString('es-ES', { 
                                    weekday: 'long', 
                                    day: 'numeric', 
                                    month: 'long' 
                                  })}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}

                    {/* Paso 2: Mediciones básicas */}
                    {currentStep === 2 && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="text-center mb-6">
                          <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                            <Scale className="w-8 h-8 text-white" />
                          </div>
                          <h3 className="text-lg font-bold text-white mb-2">Mediciones Principales</h3>
                          <p className="text-white/70 text-sm">Registra tus métricas básicas</p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-white font-medium flex items-center gap-2">
                              <Weight className="w-4 h-4" />
                              Peso (kg) *
                            </Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={formData.peso}
                              onChange={(e) => setFormData({...formData, peso: e.target.value})}
                              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                              placeholder="70.5"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-white font-medium flex items-center gap-2">
                              <Percent className="w-4 h-4" />
                              % Grasa
                            </Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={formData.porcentajeGrasa}
                              onChange={(e) => setFormData({...formData, porcentajeGrasa: e.target.value})}
                              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                              placeholder="15.0"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-white font-medium flex items-center gap-2">
                            <Muscle className="w-4 h-4" />
                            Masa Muscular (kg)
                          </Label>
                          <Input
                            type="number"
                            step="0.1"
                            value={formData.masa_muscular}
                            onChange={(e) => setFormData({...formData, masa_muscular: e.target.value})}
                            className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                            placeholder="60.0"
                          />
                        </div>

                        <div className="flex items-center justify-between pt-4">
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setShowAdvanced(!showAdvanced)}
                            className="text-white/80 hover:text-white"
                          >
                            {showAdvanced ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                            {showAdvanced ? 'Ocultar' : 'Mostrar'} mediciones avanzadas
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Paso 3: Mediciones avanzadas (opcional) */}
                    {currentStep === 3 && showAdvanced && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="text-center mb-6">
                          <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                            <Ruler className="w-8 h-8 text-white" />
                          </div>
                          <h3 className="text-lg font-bold text-white mb-2">Mediciones Avanzadas</h3>
                          <p className="text-white/70 text-sm">Medidas corporales detalladas</p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-white font-medium">Brazo (cm)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={formData.brazo}
                              onChange={(e) => setFormData({...formData, brazo: e.target.value})}
                              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                              placeholder="35.0"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-white font-medium">Pecho (cm)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={formData.pecho}
                              onChange={(e) => setFormData({...formData, pecho: e.target.value})}
                              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                              placeholder="100.0"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-white font-medium">Cintura (cm)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={formData.cintura}
                              onChange={(e) => setFormData({...formData, cintura: e.target.value})}
                              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                              placeholder="80.0"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-white font-medium">Cadera (cm)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={formData.cadera}
                              onChange={(e) => setFormData({...formData, cadera: e.target.value})}
                              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                              placeholder="95.0"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-white font-medium">Muslo (cm)</Label>
                          <Input
                            type="number"
                            step="0.1"
                            value={formData.muslo}
                            onChange={(e) => setFormData({...formData, muslo: e.target.value})}
                            className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                            placeholder="55.0"
                          />
                        </div>
                      </div>
                    )}

                    {/* Paso final: Notas */}
                    {currentStep === (showAdvanced ? 4 : 3) && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="text-center mb-6">
                          <div className="w-16 h-16 bg-gradient-to-br from-orange-400 to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                            <FileText className="w-8 h-8 text-white" />
                          </div>
                          <h3 className="text-lg font-bold text-white mb-2">Notas Adicionales</h3>
                          <p className="text-white/70 text-sm">Agrega observaciones sobre tu progreso</p>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-white font-medium">Notas y observaciones</Label>
                          <Textarea
                            value={formData.notas}
                            onChange={(e) => setFormData({...formData, notas: e.target.value})}
                            className="bg-white/10 border-white/20 text-white placeholder:text-white/50 min-h-[100px]"
                            placeholder="Añade cualquier observación sobre tu entrenamiento, estado de ánimo, etc..."
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Navegación del modal */}
                  <div className="flex items-center justify-between pt-4 border-t border-white/20">
                    <div className="flex items-center gap-2">
                      {currentStep > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => setCurrentStep(currentStep - 1)}
                          className="text-white/80 hover:text-white"
                        >
                          <ChevronLeft className="w-4 h-4 mr-1" />
                          Anterior
                        </Button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Indicadores de paso */}
                      <div className="flex items-center gap-1">
                        {Array.from({ length: showAdvanced ? 4 : 3 }).map((_, i) => (
                          <div
                            key={i}
                            className={`w-2 h-2 rounded-full transition-all duration-300 ${
                              i + 1 === currentStep ? 'bg-purple-400 w-6' : 
                              i + 1 < currentStep ? 'bg-green-400' : 'bg-white/30'
                            }`}
                          />
                        ))}
                      </div>

                      {currentStep < (showAdvanced ? 4 : 3) ? (
                        <Button
                          type="button"
                          onClick={() => setCurrentStep(currentStep + 1)}
                          disabled={currentStep === 1 && !selectedDate || currentStep === 2 && !formData.peso}
                          className="bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700"
                        >
                          Siguiente
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      ) : (
                        <Button
                          onClick={handleSubmit}
                          disabled={!selectedDate || !formData.peso}
                          className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                        >
                          <Save className="w-4 h-4 mr-1" />
                          Guardar Progreso
                        </Button>
                      )}
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </section>

        {/* Gráfico de evolución */}
        {progreso.length > 0 && (
          <section className="px-4 py-4">
            <div className="flex items-center gap-3 mb-4">
              <Diamond className="w-5 h-5 text-cyan-400 animate-pulse" />
              <h3 className="text-lg font-bold text-white drop-shadow-lg">Evolución de Peso VIP</h3>
              <div className="flex-1 h-px bg-gradient-to-r from-cyan-400/50 to-transparent"></div>
            </div>

            <Card className="bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl border border-white/20 shadow-2xl hover:shadow-cyan-500/20 transition-all duration-500 hover:scale-[1.02] vip-card-premium">
              <CardContent className="p-6">
                <div className="h-64 relative">
                  <Line data={chartData} options={chartOptions} />
                </div>
              </CardContent>
            </Card>
          </section>
        )}

        {/* Lista de registros */}
        {progreso.length > 0 && (
          <section className="px-4 py-4">
            <div className="flex items-center gap-3 mb-4">
              <Gem className="w-5 h-5 text-purple-400 animate-pulse" />
              <h3 className="text-lg font-bold text-white drop-shadow-lg">Historial de Registros VIP</h3>
              <div className="flex-1 h-px bg-gradient-to-r from-purple-400/50 to-transparent"></div>
            </div>

            <div className="space-y-4">
              {progreso.map((record: any, index: number) => (
                <Card key={record.id} className="bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl border border-white/20 shadow-xl hover:shadow-purple-500/20 transition-all duration-300 hover:scale-[1.02] vip-card-premium">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                          <span className="text-white font-bold">#{progreso.length - index}</span>
                        </div>
                        <div>
                          <h4 className="text-white font-bold">
                            {new Date(record.fecha).toLocaleDateString('es-ES', { 
                              weekday: 'long', 
                              day: 'numeric', 
                              month: 'long' 
                            })}
                          </h4>
                          <p className="text-white/70 text-sm">
                            {formatDistanceToNow(new Date(record.fecha), { addSuffix: true, locale: es })}
                          </p>
                        </div>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingProgress(record);
                          setFormData({
                            peso: record.peso || "",
                            porcentajeGrasa: record.porcentajeGrasa || "",
                            masa_muscular: record.masa_muscular || "",
                            brazo: record.brazo || "",
                            pecho: record.pecho || "",
                            cintura: record.cintura || "",
                            cadera: record.cadera || "",
                            muslo: record.muslo || "",
                            notas: record.notas || ""
                          });
                          setSelectedDate(record.fecha.split('T')[0]);
                          setIsEditMode(true);
                          setCurrentStep(1);
                          setIsDialogOpen(true);
                        }}
                        className="text-white/60 hover:text-white"
                      >
                        <Edit3 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                      <div className="bg-gradient-to-br from-blue-500/20 to-indigo-500/20 rounded-xl p-3 text-center border border-blue-400/30">
                        <div className="text-xl font-bold text-white">{record.peso}kg</div>
                        <div className="text-xs text-blue-200">Peso</div>
                      </div>

                      {record.porcentajeGrasa && (
                        <div className="bg-gradient-to-br from-orange-500/20 to-red-500/20 rounded-xl p-3 text-center border border-orange-400/30">
                          <div className="text-xl font-bold text-white">{record.porcentajeGrasa}%</div>
                          <div className="text-xs text-orange-200">Grasa</div>
                        </div>
                      )}

                      {record.masa_muscular && (
                        <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 rounded-xl p-3 text-center border border-green-400/30">
                          <div className="text-xl font-bold text-white">{record.masa_muscular}kg</div>
                          <div className="text-xs text-green-200">Músculo</div>
                        </div>
                      )}

                      {record.cintura && (
                        <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl p-3 text-center border border-purple-400/30">
                          <div className="text-xl font-bold text-white">{record.cintura}cm</div>
                          <div className="text-xs text-purple-200">Cintura</div>
                        </div>
                      )}
                    </div>

                    {record.notas && (
                      <div className="bg-gradient-to-r from-white/5 to-white/10 rounded-xl p-4 border border-white/20">
                        <p className="text-white/80 text-sm italic">"{record.notas}"</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Call to action si no hay registros */}
        {progreso.length === 0 && (
          <section className="px-4 py-8">
            <Card className="bg-gradient-to-br from-emerald-500/20 via-green-500/10 to-teal-500/20 backdrop-blur-xl border border-emerald-400/30 shadow-2xl hover:shadow-emerald-500/30 transition-all duration-500 transform hover:-translate-y-2 hover:scale-[1.02]">
              <CardContent className="p-8">
                <div className="text-center py-8">
                  <div className="relative mb-6">
                    <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600 rounded-full flex items-center justify-center mx-auto shadow-2xl border border-emerald-300/50 animate-pulse">
                      <BarChart3 className="w-12 h-12 text-white drop-shadow-lg" />
                    </div>
                    {/* Anillo de brillo */}
                    <div className="absolute -inset-3 bg-gradient-to-r from-emerald-400/20 via-green-500/20 to-teal-500/20 rounded-full blur-lg animate-pulse"></div>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3 drop-shadow-lg">¡Comienza tu Seguimiento VIP!</h3>
                  <p className="text-white/80 mb-6 max-w-sm mx-auto drop-shadow">
                    Registra tu primera medición y comienza a rastrear tu evolución física con métricas profesionales.
                  </p>
                  <Button 
                    onClick={() => {
                      resetForm();
                      setIsDialogOpen(true);
                    }}
                    className="bg-gradient-to-r from-emerald-500 via-green-600 to-teal-700 text-white px-8 py-4 rounded-2xl shadow-2xl hover:shadow-emerald-500/40 transform hover:scale-110 transition-all duration-300 border border-emerald-400/30 backdrop-blur-sm hover:-translate-y-1"
                  >
                    <Plus className="w-5 h-5 mr-2 animate-pulse" />
                    Primer Registro VIP
                    <Sparkles className="w-4 h-4 ml-2 animate-spin" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </section>
        )}
      </main>

      <BottomNavigation currentPath="/user/progress" />
    </div>
  );
}