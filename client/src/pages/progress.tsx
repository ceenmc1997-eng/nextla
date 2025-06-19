import { useState, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { format, differenceInDays } from "date-fns";
import { es } from "date-fns/locale";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { 
  Scale, 
  Activity, 
  Calendar, 
  BarChart3, 
  Plus, 
  Edit2, 
  Trash2, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Target
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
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
  Filler
} from 'chart.js';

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

// Schema para el formulario de progreso
const progresoSchema = z.object({
  peso: z.string().min(1, "El peso es requerido")
    .refine((val) => !isNaN(Number(val)) && Number(val) > 0, "Debe ser un número válido mayor a 0"),
  porcentajeGrasa: z.string().optional(),
  masaMuscular: z.string().optional(),
  medidas: z.object({
    pecho: z.string().optional(),
    cintura: z.string().optional(),
    cadera: z.string().optional(),
    brazo: z.string().optional(),
    muslo: z.string().optional(),
  }).optional(),
  notas: z.string().optional()
});

type ProgresoForm = z.infer<typeof progresoSchema>;

interface ProgresoRecord {
  id: number;
  usuarioId: number;
  fecha: string;
  peso: string;
  porcentajeGrasa?: string;
  masaMuscular?: string;
  medidas?: {
    pecho?: string;
    cintura?: string;
    cadera?: string;
    brazo?: string;
    muslo?: string;
  };
  notas?: string;
  fotos: string[];
}

export default function Progress() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ProgresoRecord | null>(null);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (!user.registroCompleto) {
    setLocation("/complete-registration");
    return null;
  }

  if (user.rol === "entrenador") {
    setLocation("/trainer");
    return null;
  }

  // Query para obtener datos de progreso
  const { data: progreso = [], isLoading } = useQuery({
    queryKey: ["/api/progreso", user.id],
    enabled: !!user.id,
    refetchInterval: 5000
  });

  // Mutation para crear progreso
  const createProgresoMutation = useMutation({
    mutationFn: (data: ProgresoForm) => 
      apiRequest("/api/progreso", {
        method: "POST",
        body: { ...data, usuarioId: user.id }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso"] });
      setShowCreateModal(false);
      toast({ title: "Registro creado exitosamente" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error al crear registro", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  // Mutation para actualizar progreso
  const updateProgresoMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ProgresoForm }) => 
      apiRequest(`/api/progreso/${id}`, {
        method: "PUT",
        body: data
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso"] });
      setEditingRecord(null);
      toast({ title: "Registro actualizado exitosamente" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error al actualizar registro", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  // Mutation para eliminar progreso
  const deleteProgresoMutation = useMutation({
    mutationFn: (id: number) => 
      apiRequest(`/api/progreso/${id}`, {
        method: "DELETE"
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso"] });
      toast({ title: "Registro eliminado exitosamente" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error al eliminar registro", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  const form = useForm<ProgresoForm>({
    resolver: zodResolver(progresoSchema),
    defaultValues: {
      peso: "",
      porcentajeGrasa: "",
      masaMuscular: "",
      medidas: {
        pecho: "",
        cintura: "",
        cadera: "",
        brazo: "",
        muslo: "",
      },
      notas: ""
    }
  });

  // Funciones utilitarias para restricciones temporales
  const puedeAgregarNuevoRegistro = () => {
    if (progreso.length === 0) return true;
    
    const sortedRecords = [...progreso].sort((a, b) => 
      new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    );
    const ultimoRegistro = sortedRecords[0];
    const fechaUltimoRegistro = new Date(ultimoRegistro.fecha);
    const hoy = new Date();
    const diasDesdeUltimo = differenceInDays(hoy, fechaUltimoRegistro);
    
    return diasDesdeUltimo >= 15;
  };

  const getDiasRestantesParaNuevoRegistro = () => {
    if (progreso.length === 0) return 0;
    
    const sortedRecords = [...progreso].sort((a, b) => 
      new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    );
    const ultimoRegistro = sortedRecords[0];
    const fechaUltimoRegistro = new Date(ultimoRegistro.fecha);
    const hoy = new Date();
    const diasDesdeUltimo = differenceInDays(hoy, fechaUltimoRegistro);
    
    return Math.max(0, 15 - diasDesdeUltimo);
  };

  const getRegistroMasReciente = () => {
    if (progreso.length === 0) return null;
    
    const sortedRecords = [...progreso].sort((a, b) => 
      new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    );
    return sortedRecords[0];
  };

  const puedeEditarRegistro = (registro: ProgresoRecord) => {
    const registroMasReciente = getRegistroMasReciente();
    return registroMasReciente && registroMasReciente.id === registro.id;
  };

  // Estadísticas calculadas
  const latestRecord = getRegistroMasReciente();
  const weightTrend = useMemo(() => {
    if (progreso.length < 2) return null;
    
    const sortedRecords = [...progreso].sort((a, b) => 
      new Date(a.fecha).getTime() - new Date(b.fecha).getTime()
    );
    
    const firstWeight = parseFloat(sortedRecords[0].peso);
    const lastWeight = parseFloat(sortedRecords[sortedRecords.length - 1].peso);
    const change = lastWeight - firstWeight;
    const percentage = (change / firstWeight) * 100;
    
    return { change, percentage };
  }, [progreso]);

  const onSubmit = (data: ProgresoForm) => {
    if (editingRecord) {
      updateProgresoMutation.mutate({ id: editingRecord.id, data });
    } else {
      createProgresoMutation.mutate(data);
    }
  };

  const handleEdit = (record: ProgresoRecord) => {
    setEditingRecord(record);
    
    // Mapear campos de la base de datos al formulario
    const formData: ProgresoForm = {
      peso: record.peso || "",
      porcentajeGrasa: record.porcentajeGrasa || "",
      masaMuscular: record.masaMuscular || "",
      medidas: {
        pecho: record.medidas?.pecho || "",
        cintura: record.medidas?.cintura || "",
        cadera: record.medidas?.cadera || "",
        brazo: record.medidas?.brazo || "",
        muslo: record.medidas?.muslo || "",
      },
      notas: record.notas || ""
    };
    
    form.reset(formData);
  };

  const handleCloseModal = () => {
    setEditingRecord(null);
    setShowCreateModal(false);
    form.reset({
      peso: "",
      porcentajeGrasa: "",
      masaMuscular: "",
      medidas: {
        pecho: "",
        cintura: "",
        cadera: "",
        brazo: "",
        muslo: "",
      },
      notas: ""
    });
  };

  // Datos para la gráfica
  const chartData = useMemo(() => {
    const sortedData = [...progreso].sort((a, b) => 
      new Date(a.fecha).getTime() - new Date(b.fecha).getTime()
    );

    return {
      labels: sortedData.map(p => format(new Date(p.fecha), 'dd/MM', { locale: es })),
      datasets: [
        {
          label: 'Peso (kg)',
          data: sortedData.map(p => parseFloat(p.peso)),
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.3,
          yAxisID: 'y'
        },
        ...(sortedData.some(p => p.masaMuscular) ? [{
          label: 'Masa Muscular (kg)',
          data: sortedData.map(p => p.masaMuscular ? parseFloat(p.masaMuscular) : null),
          borderColor: '#22c55e',
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          borderWidth: 2,
          fill: false,
          tension: 0.3,
          yAxisID: 'y'
        }] : []),
        ...(sortedData.some(p => p.porcentajeGrasa) ? [{
          label: '% Grasa Corporal',
          data: sortedData.map(p => p.porcentajeGrasa ? parseFloat(p.porcentajeGrasa) : null),
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 2,
          fill: false,
          tension: 0.3,
          yAxisID: 'y1'
        }] : [])
      ]
    };
  }, [progreso]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: '#64748B',
          font: { size: 12 },
          padding: 16
        }
      },
      tooltip: {
        backgroundColor: '#1f2937',
        titleColor: '#f9fafb',
        bodyColor: '#f9fafb',
        borderColor: '#374151',
        borderWidth: 1
      }
    },
    scales: {
      x: {
        grid: { color: '#e2e8f0' },
        ticks: {
          color: '#64748B',
          font: { size: 11 },
          padding: 8
        }
      },
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        grid: { color: '#e2e8f0' },
        ticks: {
          color: '#64748B',
          font: { size: 11 },
          padding: 8
        },
        title: {
          display: true,
          text: 'Peso / Masa Muscular (kg)',
          color: '#64748B',
          font: { size: 12 }
        }
      },
      y1: {
        type: 'linear' as const,
        display: chartData.datasets.some(d => d.yAxisID === 'y1'),
        position: 'right' as const,
        grid: { display: false },
        ticks: {
          color: '#64748B',
          font: { size: 11 },
          padding: 8
        },
        title: {
          display: true,
          text: '% Grasa Corporal',
          color: '#64748B',
          font: { size: 12 }
        }
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header móvil */}
      <MobileHeader 
        title="Progreso" 
        showBack={false} 
      />

      {/* Contenido principal */}
      <div className="px-4 pt-4 space-y-6">
        {/* Estadísticas principales - Estilo consistente con Dietas */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                  <Scale className="w-4 h-4 text-red-600" />
                </div>
                <span className="text-gray-600 text-sm font-medium">Peso Actual</span>
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {latestRecord ? `${latestRecord.peso}kg` : "Sin datos"}
              </div>
              {weightTrend && (
                <div className={`text-xs font-medium flex items-center gap-1 ${
                  weightTrend.change > 0 ? 'text-red-600' : weightTrend.change < 0 ? 'text-green-600' : 'text-gray-500'
                }`}>
                  {weightTrend.change > 0 ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : weightTrend.change < 0 ? (
                    <TrendingDown className="w-3 h-3" />
                  ) : (
                    <Minus className="w-3 h-3" />
                  )}
                  {weightTrend.change !== 0 && (
                    <>
                      {Math.abs(weightTrend.change).toFixed(1)}kg 
                      ({weightTrend.percentage > 0 ? '+' : ''}{weightTrend.percentage.toFixed(1)}%)
                    </>
                  )}
                  {weightTrend.change === 0 && "Sin cambios"}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <BarChart3 className="w-4 h-4 text-blue-600" />
                </div>
                <span className="text-gray-600 text-sm font-medium">Composición</span>
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {latestRecord?.porcentajeGrasa ? `${latestRecord.porcentajeGrasa}%` : "Sin datos"}
              </div>
              <div className="text-xs font-medium text-blue-600">
                Grasa corporal
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <Activity className="w-4 h-4 text-green-600" />
                </div>
                <span className="text-gray-600 text-sm font-medium">Músculo</span>
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {latestRecord?.masaMuscular ? `${latestRecord.masaMuscular}kg` : "Sin datos"}
              </div>
              <div className="text-xs font-medium text-green-600">
                Masa muscular
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-purple-600" />
                </div>
                <span className="text-gray-600 text-sm font-medium">Registros</span>
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {progreso.length}
              </div>
              <div className="text-xs font-medium text-purple-600">
                Total de mediciones
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Botón de crear registro - Estilo consistente */}
        <div className="mb-6">
          {puedeAgregarNuevoRegistro() ? (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-xl h-12 text-base font-semibold transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <Plus className="w-4 h-4 mr-2" />
              {progreso.length === 0 ? "Registrar Primera Medición" : "Nuevo Registro"}
            </Button>
          ) : (
            <div className="bg-gray-100 border border-gray-200 rounded-xl p-4 text-center">
              <p className="text-gray-600 text-sm mb-2">
                Próximo registro disponible en {getDiasRestantesParaNuevoRegistro()} día{getDiasRestantesParaNuevoRegistro() > 1 ? 's' : ''}
              </p>
              <p className="text-xs text-gray-500">
                Los registros están limitados cada 15 días para un seguimiento preciso
              </p>
            </div>
          )}
        </div>

        {/* Contenido principal - Estilo consistente con Dietas */}
        <Card className="bg-white border-gray-200 shadow-sm">
          <Tabs defaultValue="historial" className="h-full">
            <div className="border-b border-gray-200 px-6 py-4">
              <TabsList className="grid w-full grid-cols-2 bg-gray-50 p-1 rounded-xl">
                <TabsTrigger 
                  value="historial" 
                  className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  <Calendar className="w-4 h-4" />
                  Historial
                </TabsTrigger>
                <TabsTrigger 
                  value="grafica" 
                  className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  <BarChart3 className="w-4 h-4" />
                  Gráfica
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Tab de Gráfica */}
            <TabsContent value="grafica" className="p-0 m-0">
              {progreso.length > 0 ? (
                <div className="p-6">
                  <div className="h-80">
                    <Line data={chartData} options={chartOptions} />
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center">
                  <div className="py-12">
                    <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Sin datos para mostrar</h3>
                    <p className="text-gray-600 mb-4">Agrega tu primera medición para ver gráficas de progreso</p>
                    <Button
                      onClick={() => setShowCreateModal(true)}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Registrar Primera Medición
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* Tab de Historial */}
            <TabsContent value="historial" className="p-0 m-0">
              {progreso.length > 0 ? (
                <div className="max-h-[500px] overflow-y-auto px-6 py-4 space-y-4">
                  {progreso
                    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                    .map((registro, index) => (
                      <div key={index} className="bg-gray-50 rounded-xl border border-gray-200 p-4 hover:shadow-sm transition-shadow duration-200">
                        {/* Header del registro */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                              <span className="text-sm font-bold text-purple-600">{index + 1}</span>
                            </div>
                            <div>
                              {(() => {
                                const isIncomplete = !registro.porcentajeGrasa && !registro.masaMuscular && 
                                                  (!registro.medidas || Object.values(registro.medidas).every(v => !v)) && 
                                                  !registro.notas;
                                return (
                                  <div className="mb-1">
                                    <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-md tracking-wider uppercase ${
                                      isIncomplete 
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}>
                                      {isIncomplete ? 'INCOMPLETO' : 'COMPLETO'}
                                    </span>
                                  </div>
                                );
                              })()}
                              <div className="text-lg font-bold text-gray-900">{registro.peso}kg</div>
                              <div className="text-gray-500 text-xs">Peso corporal</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-right mr-2">
                              <div className="text-sm font-semibold text-gray-900">
                                {format(new Date(registro.fecha), 'dd/MM/yyyy', { locale: es })}
                              </div>
                              <div className="text-xs text-gray-500">
                                {format(new Date(registro.fecha), 'EEEE', { locale: es })}
                              </div>
                            </div>
                            {puedeEditarRegistro(registro) && (
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEdit(registro)}
                                  className="h-8 w-8 p-0 hover:bg-blue-100"
                                >
                                  <Edit2 className="w-4 h-4 text-blue-600" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 hover:bg-red-100"
                                    >
                                      <Trash2 className="w-4 h-4 text-red-600" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>¿Eliminar registro?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Esta acción no se puede deshacer. El registro del {format(new Date(registro.fecha), 'dd/MM/yyyy', { locale: es })} será eliminado permanentemente.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => deleteProgresoMutation.mutate(registro.id)}
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        Eliminar
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Datos del registro */}
                        <div className="grid grid-cols-2 gap-4">
                          {registro.porcentajeGrasa && (
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center">
                                <BarChart3 className="w-3 h-3 text-blue-600" />
                              </div>
                              <div>
                                <div className="text-sm font-semibold text-gray-900">{registro.porcentajeGrasa}%</div>
                                <div className="text-xs text-gray-500">Grasa corporal</div>
                              </div>
                            </div>
                          )}
                          
                          {registro.masaMuscular && (
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 bg-green-100 rounded-lg flex items-center justify-center">
                                <Activity className="w-3 h-3 text-green-600" />
                              </div>
                              <div>
                                <div className="text-sm font-semibold text-gray-900">{registro.masaMuscular}kg</div>
                                <div className="text-xs text-gray-500">Masa muscular</div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Medidas corporales */}
                        {registro.medidas && Object.values(registro.medidas).some(v => v) && (
                          <div className="mt-4 p-3 bg-white rounded-lg border border-gray-100">
                            <h4 className="text-sm font-semibold text-gray-900 mb-2">Medidas corporales</h4>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              {registro.medidas.pecho && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Pecho:</span>
                                  <span className="font-medium">{registro.medidas.pecho} cm</span>
                                </div>
                              )}
                              {registro.medidas.cintura && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Cintura:</span>
                                  <span className="font-medium">{registro.medidas.cintura} cm</span>
                                </div>
                              )}
                              {registro.medidas.cadera && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Cadera:</span>
                                  <span className="font-medium">{registro.medidas.cadera} cm</span>
                                </div>
                              )}
                              {registro.medidas.brazo && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Brazo:</span>
                                  <span className="font-medium">{registro.medidas.brazo} cm</span>
                                </div>
                              )}
                              {registro.medidas.muslo && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Muslo:</span>
                                  <span className="font-medium">{registro.medidas.muslo} cm</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Notas */}
                        {registro.notas && (
                          <div className="mt-4 p-3 bg-white rounded-lg border border-gray-100">
                            <h4 className="text-sm font-semibold text-gray-900 mb-1">Notas</h4>
                            <p className="text-sm text-gray-600">{registro.notas}</p>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              ) : (
                <div className="p-6 text-center">
                  <div className="py-12">
                    <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Sin registros de progreso</h3>
                    <p className="text-gray-600 mb-4">Comienza a registrar tu progreso para ver tu evolución</p>
                    <Button
                      onClick={() => setShowCreateModal(true)}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Registrar Primera Medición
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      {/* Modal de crear/editar registro */}
      <Dialog open={showCreateModal || !!editingRecord} onOpenChange={handleCloseModal}>
        <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingRecord ? "Editar Registro" : "Nuevo Registro de Progreso"}
            </DialogTitle>
            <DialogDescription>
              {editingRecord ? "Modifica los datos de tu registro." : "Registra tus mediciones actuales."}
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {/* Peso (requerido) */}
              <FormField
                control={form.control}
                name="peso"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Peso (kg) *</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej: 70.5" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Composición corporal */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="porcentajeGrasa"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>% Grasa Corporal</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: 15.2" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="masaMuscular"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Masa Muscular (kg)</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: 55.8" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Medidas corporales */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Medidas corporales (cm)</Label>
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="medidas.pecho"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Pecho</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: 95" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="medidas.cintura"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Cintura</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: 80" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="medidas.cadera"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Cadera</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: 90" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="medidas.brazo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Brazo</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: 35" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="medidas.muslo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Muslo</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: 55" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Notas */}
              <FormField
                control={form.control}
                name="notas"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notas</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Notas adicionales sobre tu progreso..." 
                        className="resize-none" 
                        rows={3}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={handleCloseModal}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                  disabled={createProgresoMutation.isPending || updateProgresoMutation.isPending}
                >
                  {editingRecord ? "Actualizar" : "Guardar"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <BottomNavigation />
    </div>
  );
}