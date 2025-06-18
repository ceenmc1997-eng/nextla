
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { 
  BarChart3, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  Activity,
  Plus,
  Scale,
  Ruler,
  Target,
  Clock,
  Edit,
  Trash2,
  Save
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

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

// Schema de validación
const progresoSchema = z.object({
  peso: z.string().min(1, "El peso es requerido"),
  porcentajeGrasa: z.string().optional(),
  masaMuscular: z.string().optional(),
  medidas: z.object({
    brazo: z.string().optional(),
    pecho: z.string().optional(),
    cintura: z.string().optional(),
    cadera: z.string().optional(),
    muslo: z.string().optional()
  }).optional(),
  notas: z.string().optional()
});

type ProgresoForm = z.infer<typeof progresoSchema>;

interface ProgresoData {
  id: number;
  usuarioId: number;
  fecha: string;
  peso: string;
  porcentajeGrasa?: string | null;
  masa_muscular?: string | null;
  notas?: string | null;
  medidas?: {
    brazo?: number | null;
    pecho?: number | null;
    cintura?: number | null;
    cadera?: number | null;
    muslo?: number | null;
  } | null;
}

export default function Progress() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [currentPath] = useLocation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProgreso, setEditingProgreso] = useState<ProgresoData | null>(null);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  const form = useForm<ProgresoForm>({
    resolver: zodResolver(progresoSchema),
    defaultValues: {
      peso: "",
      porcentajeGrasa: "",
      masaMuscular: "",
      medidas: {
        brazo: "",
        pecho: "",
        cintura: "",
        cadera: "",
        muslo: ""
      },
      notas: ""
    }
  });

  // Query para obtener progreso del usuario
  const { data: progreso = [], isLoading: loadingProgreso } = useQuery<ProgresoData[]>({
    queryKey: [`/api/progreso/${user.id}`],
    enabled: !!user.id,
    refetchInterval: 30000
  });

  // Mutation para crear nuevo progreso
  const createProgresoMutation = useMutation({
    mutationFn: async (data: ProgresoForm) => {
      const payload = {
        usuarioId: user.id,
        fecha: new Date().toISOString(),
        peso: parseFloat(data.peso),
        porcentajeGrasa: data.porcentajeGrasa ? parseFloat(data.porcentajeGrasa) : null,
        masa_muscular: data.masaMuscular ? parseFloat(data.masaMuscular) : null,
        medidas: data.medidas ? {
          brazo: data.medidas.brazo ? parseFloat(data.medidas.brazo) : null,
          pecho: data.medidas.pecho ? parseFloat(data.medidas.pecho) : null,
          cintura: data.medidas.cintura ? parseFloat(data.medidas.cintura) : null,
          cadera: data.medidas.cadera ? parseFloat(data.medidas.cadera) : null,
          muslo: data.medidas.muslo ? parseFloat(data.medidas.muslo) : null
        } : null,
        notas: data.notas || null
      };

      const response = await fetch("/api/progreso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error("Error al guardar progreso");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/progreso/${user.id}`] });
      setDialogOpen(false);
      form.reset();
      toast({ 
        title: "¡Progreso registrado!", 
        description: "Tu progreso se ha guardado exitosamente." 
      });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Error", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  const onSubmit = (data: ProgresoForm) => {
    createProgresoMutation.mutate(data);
  };

  // Calcular estadísticas
  const getEstadisticas = () => {
    if (progreso.length === 0) return null;

    const progresoOrdenado = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const pesoInicial = parseFloat(progresoOrdenado[0].peso);
    const pesoActual = parseFloat(progresoOrdenado[progresoOrdenado.length - 1].peso);
    const cambioTotal = pesoActual - pesoInicial;

    let tendencia = 'mantenimiento';
    if (Math.abs(cambioTotal) > 0.5) {
      tendencia = cambioTotal > 0 ? 'aumento' : 'disminucion';
    }

    // Calcular duración del seguimiento
    const fechaInicial = new Date(progresoOrdenado[0].fecha);
    const fechaActual = new Date(progresoOrdenado[progresoOrdenado.length - 1].fecha);
    const diasSeguimiento = Math.ceil((fechaActual.getTime() - fechaInicial.getTime()) / (1000 * 60 * 60 * 24));

    return {
      pesoInicial,
      pesoActual,
      cambioTotal,
      tendencia,
      totalRegistros: progreso.length,
      diasSeguimiento: diasSeguimiento > 0 ? diasSeguimiento : 1,
      ultimoRegistro: progresoOrdenado[progresoOrdenado.length - 1].fecha
    };
  };

  const estadisticas = getEstadisticas();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 pb-20">
      <MobileHeader user={user} />

      <main className="px-4 py-6">
        {/* Header con botón de agregar */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Mi Progreso</h1>
            <p className="text-slate-600">Registra y visualiza tu evolución física</p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg hover:shadow-xl">
                <Plus className="w-4 h-4 mr-2" />
                Registrar
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Scale className="w-5 h-5 text-purple-600" />
                  Nuevo Registro de Progreso
                </DialogTitle>
                <DialogDescription>
                  Registra tus mediciones actuales para hacer seguimiento de tu evolución
                </DialogDescription>
              </DialogHeader>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  {/* Peso (obligatorio) */}
                  <FormField
                    control={form.control}
                    name="peso"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Scale className="w-4 h-4" />
                          Peso (kg) *
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="70.5"
                            {...field}
                          />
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
                          <FormLabel>% Grasa corporal</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.1"
                              placeholder="15.0"
                              {...field}
                            />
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
                          <FormLabel>Masa muscular (kg)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.1"
                              placeholder="55.0"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Medidas corporales */}
                  <div className="space-y-3">
                    <Label className="flex items-center gap-2">
                      <Ruler className="w-4 h-4" />
                      Medidas corporales (cm)
                    </Label>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name="medidas.brazo"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Brazo</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.1"
                                placeholder="35.0"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="medidas.pecho"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Pecho</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.1"
                                placeholder="100.0"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="medidas.cintura"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Cintura</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.1"
                                placeholder="80.0"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="medidas.cadera"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Cadera</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.1"
                                placeholder="95.0"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="medidas.muslo"
                        render={({ field }) => (
                          <FormItem className="col-span-2">
                            <FormLabel className="text-sm">Muslo</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.1"
                                placeholder="55.0"
                                {...field}
                              />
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
                        <FormLabel>Notas adicionales</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Cómo te sientes hoy, cambios en la rutina, observaciones..."
                            className="min-h-[80px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <DialogFooter>
                    <Button 
                      type="submit" 
                      disabled={createProgresoMutation.isPending}
                      className="w-full bg-gradient-to-r from-purple-600 to-indigo-600"
                    >
                      {createProgresoMutation.isPending ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Guardando...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Guardar Progreso
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Estadísticas generales */}
        {estadisticas && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-blue-700">{estadisticas.pesoActual}kg</div>
                <div className="text-sm text-blue-600">Peso Actual</div>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <CardContent className="p-4 text-center">
                <div className={`text-2xl font-bold flex items-center justify-center gap-1 ${
                  estadisticas.cambioTotal > 0 ? 'text-orange-700' :
                  estadisticas.cambioTotal < 0 ? 'text-green-700' : 'text-purple-700'
                }`}>
                  {estadisticas.cambioTotal > 0 && <TrendingUp className="w-5 h-5" />}
                  {estadisticas.cambioTotal < 0 && <TrendingDown className="w-5 h-5" />}
                  {estadisticas.cambioTotal === 0 && <Target className="w-5 h-5" />}
                  {estadisticas.cambioTotal > 0 ? '+' : ''}{estadisticas.cambioTotal.toFixed(1)}kg
                </div>
                <div className="text-sm text-purple-600">Cambio Total</div>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-green-700">{estadisticas.totalRegistros}</div>
                <div className="text-sm text-green-600">Registros</div>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-orange-700">{estadisticas.diasSeguimiento}</div>
                <div className="text-sm text-orange-600">Días de Seguimiento</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Contenido principal */}
        <Tabs defaultValue="grafica" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="grafica">Gráfica de Evolución</TabsTrigger>
            <TabsTrigger value="historial">Historial Detallado</TabsTrigger>
          </TabsList>

          {/* Gráfica de evolución */}
          <TabsContent value="grafica">
            {progreso.length > 0 ? (
              <Card className="bg-white/95 backdrop-blur border-0 shadow-xl">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 text-white" />
                    </div>
                    Evolución de tu Progreso
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="h-80 bg-slate-50 rounded-xl p-4 border border-slate-200">
                    {(() => {
                      const sortedData = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());

                      const datasets = [];
                      const labels = sortedData.map(p => new Date(p.fecha).toLocaleDateString('es-ES', { 
                        day: 'numeric',
                        month: 'short'
                      }));

                      // Dataset para peso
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
                        fill: true,
                        yAxisID: 'y'
                      });

                      // Dataset para masa muscular si existe
                      if (sortedData.some(p => p.masa_muscular)) {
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

                      // Dataset para porcentaje de grasa si existe
                      if (sortedData.some(p => p.porcentajeGrasa)) {
                        datasets.push({
                          label: '% Grasa Corporal',
                          data: sortedData.map(p => p.porcentajeGrasa ? parseFloat(p.porcentajeGrasa.toString()) : null),
                          borderColor: '#F59E0B',
                          backgroundColor: 'rgba(245, 158, 11, 0.1)',
                          borderWidth: 3,
                          pointBackgroundColor: '#F59E0B',
                          pointBorderColor: '#FFFFFF',
                          pointBorderWidth: 2,
                          pointRadius: 5,
                          pointHoverRadius: 7,
                          tension: 0.4,
                          fill: false,
                          yAxisID: 'y1'
                        });
                      }

                      const chartData = { labels, datasets };

                      const chartOptions = {
                        responsive: true,
                        maintainAspectRatio: false,
                        interaction: {
                          mode: 'index' as const,
                          intersect: false,
                        },
                        plugins: {
                          legend: {
                            display: true,
                            position: 'top' as const,
                            labels: {
                              usePointStyle: true,
                              pointStyle: 'circle',
                              font: { size: 12, weight: 'bold' },
                              color: '#374151',
                              padding: 20
                            }
                          },
                          tooltip: {
                            backgroundColor: '#1F2937',
                            titleColor: '#F9FAFB',
                            bodyColor: '#F9FAFB',
                            borderColor: '#3B82F6',
                            borderWidth: 1,
                            cornerRadius: 12,
                            displayColors: true,
                            titleFont: { size: 14 },
                            bodyFont: { size: 13 },
                            padding: 12
                          }
                        },
                        scales: {
                          x: {
                            display: true,
                            grid: { display: false },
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
                            grid: { color: '#E2E8F0' },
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
                            display: sortedData.some(p => p.porcentajeGrasa),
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

                      return <Line data={chartData} options={chartOptions} />;
                    })()}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="p-8 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BarChart3 className="w-8 h-8 text-purple-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Sin registros de progreso</h3>
                <p className="text-slate-600 mb-4">
                  Registra tu primera medición para comenzar a visualizar tu evolución.
                </p>
                <Button 
                  onClick={() => setDialogOpen(true)}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Registrar Primera Medición
                </Button>
              </Card>
            )}
          </TabsContent>

          {/* Historial detallado */}
          <TabsContent value="historial">
            {progreso.length > 0 ? (
              <div className="space-y-4">
                {progreso
                  .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                  .map((registro, index) => (
                    <Card key={index} className="bg-white shadow-lg hover:shadow-xl transition-all duration-300">
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                              <span className="text-white font-bold text-sm">{index + 1}</span>
                            </div>
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xl font-bold text-slate-900">{registro.peso}kg</span>
                                <Badge variant="outline" className="text-xs">
                                  <Clock className="w-3 h-3 mr-1" />
                                  {format(new Date(registro.fecha), 'dd/MM/yyyy', { locale: es })}
                                </Badge>
                              </div>
                              <span className="text-sm text-slate-500">
                                {format(new Date(registro.fecha), 'EEEE, dd MMMM yyyy', { locale: es })}
                              </span>
                            </div>
                          </div>
                        </div>

                        {(registro.porcentajeGrasa || registro.masa_muscular) && (
                          <div className="grid grid-cols-2 gap-3 mb-4">
                            {registro.porcentajeGrasa && (
                              <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
                                <p className="text-xs font-medium text-amber-700 mb-1">% Grasa Corporal</p>
                                <p className="text-lg font-bold text-amber-800">{registro.porcentajeGrasa}%</p>
                              </div>
                            )}
                            {registro.masa_muscular && (
                              <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                                <p className="text-xs font-medium text-green-700 mb-1">Masa Muscular</p>
                                <p className="text-lg font-bold text-green-800">{registro.masa_muscular}kg</p>
                              </div>
                            )}
                          </div>
                        )}

                        {registro.medidas && Object.values(registro.medidas).some(v => v !== null) && (
                          <div className="mb-4">
                            <p className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                              <Ruler className="w-4 h-4" />
                              Medidas corporales
                            </p>
                            <div className="grid grid-cols-3 gap-2">
                              {Object.entries(registro.medidas).map(([medida, valor]) => {
                                if (valor === null) return null;
                                return (
                                  <div key={medida} className="bg-slate-100 rounded-lg p-2 text-center">
                                    <p className="text-xs text-slate-600 capitalize mb-1">{medida}</p>
                                    <p className="text-sm font-bold text-slate-900">{valor}cm</p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {registro.notas && (
                          <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                            <p className="text-xs font-medium text-blue-700 mb-1">Notas</p>
                            <p className="text-sm text-blue-800">{registro.notas}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
              </div>
            ) : (
              <Card className="p-8 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-8 h-8 text-slate-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Sin historial</h3>
                <p className="text-slate-600">
                  Aquí aparecerán todos tus registros de progreso ordenados por fecha.
                </p>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <BottomNavigation currentPath={currentPath} />
    </div>
  );
}
