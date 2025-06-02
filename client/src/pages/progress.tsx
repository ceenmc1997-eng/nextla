
import { useAuth } from "@/hooks/use-auth";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Activity, BarChart3, TrendingUp, Calendar, Edit } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { es } from "date-fns/locale";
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
} from 'chart.js';
import { Line } from 'react-chartjs-2';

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

interface ProgresoData {
  id: number;
  usuarioId: number;
  fecha: string;
  peso: string;
  porcentajeGrasa?: string | null;
  masa_muscular?: string | null;
  notas?: string | null;
  medidas?: {
    pecho?: number | null;
    cintura?: number | null;
    cadera?: number | null;
    brazo?: number | null;
    muslo?: number | null;
  } | null;
}

export default function Progress() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [currentPath] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingProgress, setEditingProgress] = useState<ProgresoData | null>(null);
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

  if (!user) {
    setLocation("/auth");
    return null;
  }

  // Obtener progreso del usuario
  const { data: progreso = [], isLoading } = useQuery<ProgresoData[]>({
    queryKey: [`/api/progreso/${user.id}`],
    enabled: !!user?.id
  });

  const hasData = progreso && Array.isArray(progreso) && progreso.length > 0;

  // Generar fechas disponibles (hoy y 5 días anteriores)
  const generateAvailableDates = () => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 6; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      dates.push(date.toISOString().split('T')[0]);
    }
    return dates;
  };

  const availableDates = generateAvailableDates();

  // Verificar si se puede agregar progreso nuevo
  const canAddNewProgress = () => {
    if (!hasData) return true;
    
    const today = new Date().toISOString().split('T')[0];
    const hasProgressToday = progreso.some(p => {
      const progressDate = new Date(p.fecha).toISOString().split('T')[0];
      return progressDate === today;
    });
    
    return !hasProgressToday;
  };

  // Verificar si se puede editar el progreso reciente
  const canEditRecent = () => {
    if (!hasData) return false;
    
    const sortedProgress = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgress = sortedProgress[0];
    const lastProgressDate = new Date(lastProgress.fecha);
    const today = new Date();
    
    // Permitir editar si es del mismo día
    const daysDiff = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysDiff === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.peso && currentStep === 1) {
      toast({
        title: "Error",
        description: "El peso es requerido",
        variant: "destructive"
      });
      return;
    }

    try {
      const dataToSend = {
        peso: formData.peso || null,
        porcentajeGrasa: formData.porcentajeGrasa || null,
        masa_muscular: formData.masa_muscular || null,
        notas: formData.notas || null,
        medidas: {
          pecho: formData.pecho ? parseFloat(formData.pecho) : null,
          cintura: formData.cintura ? parseFloat(formData.cintura) : null,
          cadera: formData.cadera ? parseFloat(formData.cadera) : null,
          brazo: formData.brazo ? parseFloat(formData.brazo) : null,
          muslo: formData.muslo ? parseFloat(formData.muslo) : null,
        },
        fecha: selectedDate || new Date().toISOString().split('T')[0]
      };

      const url = isEditMode ? `/api/progreso/${editingProgress?.id}` : '/api/progreso';
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(dataToSend)
      });

      if (!response.ok) {
        throw new Error('Error al guardar el progreso');
      }

      toast({
        title: "Éxito",
        description: isEditMode ? "Progreso actualizado correctamente" : "Progreso registrado correctamente"
      });

      queryClient.invalidateQueries({ queryKey: [`/api/progreso/${user.id}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats", user.id] });
      
      setIsDialogOpen(false);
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

    } catch (error) {
      toast({
        title: "Error",
        description: "Hubo un problema al guardar el progreso",
        variant: "destructive"
      });
    }
  };

  const editRecentProgress = () => {
    if (!hasData) return;
    
    const sortedProgress = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgress = sortedProgress[0];
    
    setEditingProgress(lastProgress);
    setIsEditMode(true);
    setFormData({
      peso: lastProgress.peso || "",
      porcentajeGrasa: lastProgress.porcentajeGrasa || "",
      masa_muscular: lastProgress.masa_muscular || "",
      brazo: lastProgress.medidas?.brazo?.toString() || "",
      pecho: lastProgress.medidas?.pecho?.toString() || "",
      cintura: lastProgress.medidas?.cintura?.toString() || "",
      cadera: lastProgress.medidas?.cadera?.toString() || "",
      muslo: lastProgress.medidas?.muslo?.toString() || "",
      notas: lastProgress.notas || ""
    });
    setSelectedDate(new Date(lastProgress.fecha).toISOString().split('T')[0]);
    setIsDialogOpen(true);
  };

  // Configuración de la gráfica principal
  const chartData = hasData ? {
    labels: [...progreso]
      .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
      .map(p => format(new Date(p.fecha), 'dd/MM', { locale: es })),
    datasets: [
      {
        label: 'Peso (kg)',
        data: [...progreso]
          .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
          .map(p => parseFloat(p.peso)),
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        pointBackgroundColor: '#3B82F6',
        pointBorderColor: '#1E40AF',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        tension: 0.3,
        fill: true
      }
    ]
  } : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: 'white',
        bodyColor: 'white',
        borderColor: '#3B82F6',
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 pb-20">
      <MobileHeader user={user} />

      <div className="px-4 py-6 space-y-6">
        {/* Resumen estadístico */}
        {hasData && (
          <Card className="bg-white border-slate-200 shadow-lg">
            <CardContent className="p-4">
              {(() => {
                const progresoOrdenado = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
                const pesoInicial = parseFloat(progresoOrdenado[0].peso);
                const pesoActual = parseFloat(progresoOrdenado[progresoOrdenado.length - 1].peso);
                const cambioTotal = pesoActual - pesoInicial;
                
                let tendencia = 'mantenimiento';
                if (Math.abs(cambioTotal) > 0.5) {
                  tendencia = cambioTotal > 0 ? 'aumento' : 'disminucion';
                }

                const ultimaActualizacion = progresoOrdenado[progresoOrdenado.length - 1].fecha;

                return (
                  <div className="space-y-4">
                    <div className="text-center">
                      <h3 className="text-lg font-bold text-slate-900 mb-2">Tu Progreso Actual</h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-blue-600">{pesoActual}kg</p>
                          <p className="text-xs text-slate-600">Peso actual</p>
                        </div>
                        <div className="text-center">
                          <p className={`text-2xl font-bold ${cambioTotal >= 0 ? 'text-orange-600' : 'text-green-600'}`}>
                            {cambioTotal >= 0 ? '+' : ''}{cambioTotal.toFixed(1)}kg
                          </p>
                          <p className="text-xs text-slate-600">Cambio total</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-purple-600">{progreso.length}</p>
                          <p className="text-xs text-slate-600">Registros</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-slate-50 rounded-lg p-3 text-center">
                      <p className="text-sm text-slate-600">
                        Última actualización: {format(new Date(ultimaActualizacion), 'dd/MM/yyyy', { locale: es })}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        )}

        {/* Gráfica principal de peso */}
        <Card className="bg-white border-slate-200 shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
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
              <div className="h-64 flex items-center justify-center text-slate-500">
                <div className="text-center">
                  <Activity className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                  <p className="font-medium text-slate-600">Sin datos para mostrar</p>
                  <p className="text-sm text-slate-500">Registra tu peso para ver la evolución</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gráfica completa del historial */}
        {hasData && (
          <Card className="bg-white border-slate-200 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-500" />
                Evolución Completa de tu Progreso
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {(() => {
                  const sortedData = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
                  
                  // Verificar qué tipos de datos están disponibles
                  const hasPeso = sortedData.some(p => p.peso);
                  const hasGrasa = sortedData.some(p => p.porcentajeGrasa);
                  const hasMusculo = sortedData.some(p => p.masa_muscular);
                  const hasMedidas = sortedData.some(p => p.medidas && Object.values(p.medidas).some(v => v !== null));

                  const datasets = [];
                  
                  if (hasPeso) {
                    datasets.push({
                      label: 'Peso (kg)',
                      data: sortedData.map(p => parseFloat(p.peso.toString())),
                      borderColor: '#3B82F6',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      borderWidth: 3,
                      pointBackgroundColor: '#3B82F6',
                      pointBorderColor: '#FFFFFF',
                      pointBorderWidth: 2,
                      pointRadius: 5,
                      pointHoverRadius: 7,
                      tension: 0.4,
                      fill: false,
                      yAxisID: 'y'
                    });
                  }
                  
                  if (hasGrasa) {
                    datasets.push({
                      label: '% Grasa Corporal',
                      data: sortedData.map(p => p.porcentajeGrasa ? parseFloat(p.porcentajeGrasa.toString()) : null),
                      borderColor: '#EF4444',
                      backgroundColor: 'rgba(239, 68, 68, 0.1)',
                      borderWidth: 3,
                      pointBackgroundColor: '#EF4444',
                      pointBorderColor: '#FFFFFF',
                      pointBorderWidth: 2,
                      pointRadius: 5,
                      pointHoverRadius: 7,
                      tension: 0.4,
                      fill: false,
                      yAxisID: 'y1'
                    });
                  }
                  
                  if (hasMusculo) {
                    datasets.push({
                      label: 'Masa Muscular (kg)',
                      data: sortedData.map(p => p.masa_muscular ? parseFloat(p.masa_muscular.toString()) : null),
                      borderColor: '#10B981',
                      backgroundColor: 'rgba(16, 185, 129, 0.1)',
                      borderWidth: 3,
                      pointBackgroundColor: '#10B981',
                      pointBorderColor: '#FFFFFF',
                      pointBorderWidth: 2,
                      pointRadius: 5,
                      pointHoverRadius: 7,
                      tension: 0.4,
                      fill: false,
                      yAxisID: 'y'
                    });
                  }

                  const chartData = {
                    labels: sortedData.map(p => format(new Date(p.fecha), 'dd/MM', { locale: es })),
                    datasets
                  };

                  const chartOptions = {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                      mode: 'index' as const,
                      intersect: false,
                    },
                    plugins: {
                      legend: {
                        position: 'bottom' as const,
                        labels: {
                          usePointStyle: true,
                          padding: 15,
                          font: {
                            size: 12
                          }
                        }
                      },
                      tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: 'white',
                        bodyColor: 'white',
                        borderColor: '#3B82F6',
                        borderWidth: 1
                      }
                    },
                    scales: {
                      x: {
                        grid: {
                          display: false
                        },
                        ticks: {
                          color: '#6B7280'
                        }
                      },
                      y: {
                        type: 'linear' as const,
                        display: true,
                        position: 'left' as const,
                        grid: {
                          color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                          color: '#6B7280'
                        }
                      },
                      y1: {
                        type: 'linear' as const,
                        display: hasGrasa,
                        position: 'right' as const,
                        grid: {
                          drawOnChartArea: false,
                        },
                        ticks: {
                          color: '#6B7280'
                        }
                      }
                    }
                  };

                  return <Line data={chartData} options={chartOptions} />;
                })()}
              </div>
              
              {/* Leyenda personalizada y estadísticas */}
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap gap-3 justify-center text-xs">
                  {(() => {
                    const sortedData = [...progreso];
                    const indicators = [];
                    
                    if (sortedData.some(p => p.peso)) {
                      indicators.push(
                        <div key="peso" className="flex items-center space-x-2 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                          <span className="text-blue-700 font-medium">Peso</span>
                        </div>
                      );
                    }
                    
                    if (sortedData.some(p => p.masa_muscular)) {
                      indicators.push(
                        <div key="musculo" className="flex items-center space-x-2 bg-green-50 px-3 py-1 rounded-full border border-green-200">
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                          <span className="text-green-700 font-medium">Masa Muscular</span>
                        </div>
                      );
                    }
                    
                    if (sortedData.some(p => p.porcentajeGrasa)) {
                      indicators.push(
                        <div key="grasa" className="flex items-center space-x-2 bg-red-50 px-3 py-1 rounded-full border border-red-200">
                          <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                          <span className="text-red-700 font-medium">% Grasa</span>
                        </div>
                      );
                    }
                    
                    return indicators;
                  })()}
                </div>
                
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="text-center">
                      <p className="text-slate-500 mb-1 font-medium">Total de registros</p>
                      <p className="text-lg font-bold text-slate-900">{progreso.length}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-slate-500 mb-1 font-medium">Período de seguimiento</p>
                      <p className="text-lg font-bold text-slate-900">
                        {(() => {
                          const sorted = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
                          const firstDate = new Date(sorted[0].fecha);
                          const lastDate = new Date(sorted[sorted.length - 1].fecha);
                          const daysDiff = Math.ceil((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24));
                          return daysDiff + 1;
                        })()} días
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Historial detallado */}
        {hasData && (
          <Card className="bg-white border-slate-200 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-purple-500" />
                Historial Detallado
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[...progreso]
                  .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                  .map((registro, index) => (
                    <div key={registro.id} className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                      <div className="flex justify-between items-start mb-2">
                        <p className="font-semibold text-slate-900">
                          {format(new Date(registro.fecha), 'dd MMMM yyyy', { locale: es })}
                        </p>
                        <span className="text-xs text-slate-500">#{progreso.length - index}</span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-slate-600">Peso:</span>
                          <span className="ml-2 font-medium text-slate-900">{registro.peso} kg</span>
                        </div>
                        
                        {registro.porcentajeGrasa && (
                          <div>
                            <span className="text-slate-600">% Grasa:</span>
                            <span className="ml-2 font-medium text-slate-900">{registro.porcentajeGrasa}%</span>
                          </div>
                        )}
                        
                        {registro.masa_muscular && (
                          <div>
                            <span className="text-slate-600">Masa Muscular:</span>
                            <span className="ml-2 font-medium text-slate-900">{registro.masa_muscular} kg</span>
                          </div>
                        )}
                        
                        {registro.medidas && Object.values(registro.medidas).some(v => v !== null) && (
                          <div className="col-span-2">
                            <span className="text-slate-600">Medidas:</span>
                            <div className="ml-2 flex flex-wrap gap-2 mt-1">
                              {Object.entries(registro.medidas).map(([parte, valor]) => valor && (
                                <span key={parte} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                  {parte}: {valor}cm
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {registro.notas && (
                        <div className="mt-2 p-2 bg-yellow-50 rounded-md border border-yellow-200">
                          <p className="text-xs text-yellow-800">
                            <strong>Nota:</strong> {registro.notas}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Botones de acción */}
        <div className="space-y-3">
          {canAddNewProgress() && (
            <Button 
              onClick={() => {
                setIsEditMode(false);
                setEditingProgress(null);
                setIsDialogOpen(true);
              }}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white shadow-lg h-14 rounded-2xl font-semibold"
            >
              <Plus className="w-5 h-5 mr-2" />
              Registrar Nuevo Progreso
            </Button>
          )}

          {canEditRecent() && (
            <Button 
              onClick={editRecentProgress}
              variant="outline"
              className="w-full border-slate-300 text-slate-700 shadow-lg h-12 rounded-2xl font-semibold"
            >
              <Edit className="w-4 h-4 mr-2" />
              Editar Progreso Reciente
            </Button>
          )}
        </div>
      </div>

      {/* Dialog para agregar/editar progreso */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isEditMode ? "Editar Progreso" : "Registrar Progreso"}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {currentStep === 1 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="fecha">Fecha</Label>
                  <Input
                    id="fecha"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="peso">Peso (kg) *</Label>
                  <Input
                    id="peso"
                    type="number"
                    step="0.1"
                    value={formData.peso}
                    onChange={(e) => setFormData(prev => ({ ...prev, peso: e.target.value }))}
                    placeholder="Ej: 70.5"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="porcentajeGrasa">Porcentaje de Grasa (%)</Label>
                  <Input
                    id="porcentajeGrasa"
                    type="number"
                    step="0.1"
                    value={formData.porcentajeGrasa}
                    onChange={(e) => setFormData(prev => ({ ...prev, porcentajeGrasa: e.target.value }))}
                    placeholder="Ej: 15.5"
                  />
                </div>
                
                <div>
                  <Label htmlFor="masa_muscular">Masa Muscular (kg)</Label>
                  <Input
                    id="masa_muscular"
                    type="number"
                    step="0.1"
                    value={formData.masa_muscular}
                    onChange={(e) => setFormData(prev => ({ ...prev, masa_muscular: e.target.value }))}
                    placeholder="Ej: 45.2"
                  />
                </div>
                
                <div className="flex gap-2">
                  <Button type="button" onClick={() => setCurrentStep(2)} variant="outline" className="flex-1">
                    Medidas →
                  </Button>
                  <Button type="submit" className="flex-1">Guardar</Button>
                </div>
              </div>
            )}
            
            {currentStep === 2 && (
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Medidas Corporales (cm)</h4>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="pecho">Pecho</Label>
                    <Input
                      id="pecho"
                      type="number"
                      step="0.1"
                      value={formData.pecho}
                      onChange={(e) => setFormData(prev => ({ ...prev, pecho: e.target.value }))}
                      placeholder="Ej: 95.5"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="cintura">Cintura</Label>
                    <Input
                      id="cintura"
                      type="number"
                      step="0.1"
                      value={formData.cintura}
                      onChange={(e) => setFormData(prev => ({ ...prev, cintura: e.target.value }))}
                      placeholder="Ej: 80.2"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="cadera">Cadera</Label>
                    <Input
                      id="cadera"
                      type="number"
                      step="0.1"
                      value={formData.cadera}
                      onChange={(e) => setFormData(prev => ({ ...prev, cadera: e.target.value }))}
                      placeholder="Ej: 95.0"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="brazo">Brazo</Label>
                    <Input
                      id="brazo"
                      type="number"
                      step="0.1"
                      value={formData.brazo}
                      onChange={(e) => setFormData(prev => ({ ...prev, brazo: e.target.value }))}
                      placeholder="Ej: 32.5"
                    />
                  </div>
                  
                  <div className="col-span-2">
                    <Label htmlFor="muslo">Muslo</Label>
                    <Input
                      id="muslo"
                      type="number"
                      step="0.1"
                      value={formData.muslo}
                      onChange={(e) => setFormData(prev => ({ ...prev, muslo: e.target.value }))}
                      placeholder="Ej: 55.0"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="notas">Notas</Label>
                  <Textarea
                    id="notas"
                    value={formData.notas}
                    onChange={(e) => setFormData(prev => ({ ...prev, notas: e.target.value }))}
                    placeholder="Observaciones adicionales..."
                    rows={3}
                  />
                </div>
                
                <div className="flex gap-2">
                  <Button type="button" onClick={() => setCurrentStep(1)} variant="outline" className="flex-1">
                    ← Atrás
                  </Button>
                  <Button type="submit" className="flex-1">Guardar</Button>
                </div>
              </div>
            )}
          </form>
        </DialogContent>
      </Dialog>

      <BottomNavigation currentPath={currentPath} />
    </div>
  );
}
