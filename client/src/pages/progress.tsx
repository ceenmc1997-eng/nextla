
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from "@/components/ui/dialog";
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
  Save,
  X,
  Timer,
  Zap,
  CheckCircle2,
  AlertCircle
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
  peso: z.union([z.string(), z.number()]).transform(val => String(val)).refine(val => val.length > 0, "El peso es requerido"),
  porcentajeGrasa: z.union([z.string(), z.number()]).transform(val => val ? String(val) : "").optional(),
  masaMuscular: z.union([z.string(), z.number()]).transform(val => val ? String(val) : "").optional(),
  medidas: z.object({
    brazo: z.union([z.string(), z.number()]).transform(val => val ? String(val) : "").optional(),
    pecho: z.union([z.string(), z.number()]).transform(val => val ? String(val) : "").optional(),
    cintura: z.union([z.string(), z.number()]).transform(val => val ? String(val) : "").optional(),
    cadera: z.union([z.string(), z.number()]).transform(val => val ? String(val) : "").optional(),
    muslo: z.union([z.string(), z.number()]).transform(val => val ? String(val) : "").optional()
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
  masaMuscular?: number | null;
  notas?: string | null;
  medidas?: {
    brazo?: number | string | null;
    pecho?: number | string | null;
    cintura?: number | string | null;
    cadera?: number | string | null;
    muslo?: number | string | null;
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
        fecha: new Date(),
        peso: String(data.peso),
        porcentajeGrasa: data.porcentajeGrasa ? String(data.porcentajeGrasa) : null,
        masa_muscular: data.masaMuscular ? String(data.masaMuscular) : null,
        medidas: data.medidas ? {
          brazo: data.medidas.brazo ? String(data.medidas.brazo) : null,
          pecho: data.medidas.pecho ? String(data.medidas.pecho) : null,
          cintura: data.medidas.cintura ? String(data.medidas.cintura) : null,
          cadera: data.medidas.cadera ? String(data.medidas.cadera) : null,
          muslo: data.medidas.muslo ? String(data.medidas.muslo) : null
        } : null,
        fotos: [],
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
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/progreso/${user.id}`] });
      
      setDialogOpen(false);
      setEditingProgreso(null);
      form.reset();
      
      const formData = form.getValues();
      const isIncomplete = !formData.porcentajeGrasa && !formData.masaMuscular && 
                          (!formData.medidas || Object.values(formData.medidas).every(v => !v)) && 
                          !formData.notas;
      
      if (isIncomplete) {
        toast({ 
          title: "✅ Progreso registrado", 
          description: "💡 Completa más datos (composición corporal, medidas) para estadísticas más precisas.",
          duration: 6000,
          variant: "default"
        });
      } else {
        toast({ 
          title: "🎉 ¡Progreso completo registrado!", 
          description: "Datos completos guardados para análisis detallado.",
          duration: 4000
        });
      }
    },
    onError: (error: Error) => {
      toast({ 
        title: "Error", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  // Mutation para actualizar progreso
  const updateProgresoMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: ProgresoForm }) => {
      const payload = {
        usuarioId: user.id,
        peso: String(data.peso),
        porcentajeGrasa: data.porcentajeGrasa ? String(data.porcentajeGrasa) : null,
        masa_muscular: data.masaMuscular ? String(data.masaMuscular) : null,
        medidas: data.medidas ? {
          brazo: data.medidas.brazo ? String(data.medidas.brazo) : null,
          pecho: data.medidas.pecho ? String(data.medidas.pecho) : null,
          cintura: data.medidas.cintura ? String(data.medidas.cintura) : null,
          cadera: data.medidas.cadera ? String(data.medidas.cadera) : null,
          muslo: data.medidas.muslo ? String(data.medidas.muslo) : null
        } : null,
        fotos: [],
        notas: data.notas || null
      };

      const response = await fetch(`/api/progreso/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error("Error al actualizar progreso");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/progreso/${user.id}`] });
      
      setDialogOpen(false);
      setEditingProgreso(null);
      form.reset();
      
      toast({ 
        title: "¡Progreso actualizado!", 
        description: "Los cambios se han guardado exitosamente.",
        duration: 3000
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

  // Mutation para eliminar progreso
  const deleteProgresoMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/progreso/${id}`, {
        method: "DELETE",
        credentials: "include"
      });

      if (!response.ok) throw new Error("Error al eliminar progreso");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/progreso/${user.id}`] });
      toast({ 
        title: "¡Registro eliminado!", 
        description: "El progreso se ha eliminado correctamente." 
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
    if (editingProgreso) {
      updateProgresoMutation.mutate({ id: editingProgreso.id, data });
    } else {
      createProgresoMutation.mutate(data);
    }
  };

  // Función para editar progreso
  const handleEdit = (record: ProgresoData) => {
    setEditingProgreso(record);
    
    const formData = {
      peso: record.peso ? String(record.peso) : "",
      porcentajeGrasa: record.porcentajeGrasa ? String(record.porcentajeGrasa) : "",
      masaMuscular: record.masaMuscular ? String(record.masaMuscular) : (record.masa_muscular ? String(record.masa_muscular) : ""),
      notas: record.notas || "",
      medidas: {
        brazo: record.medidas?.brazo ? String(record.medidas.brazo) : "",
        pecho: record.medidas?.pecho ? String(record.medidas.pecho) : "",
        cintura: record.medidas?.cintura ? String(record.medidas.cintura) : "",
        cadera: record.medidas?.cadera ? String(record.medidas.cadera) : "",
        muslo: record.medidas?.muslo ? String(record.medidas.muslo) : ""
      }
    };
    
    setDialogOpen(true);
    
    setTimeout(() => {
      form.reset(formData);
    }, 100);
  };

  // Función para eliminar progreso
  const handleDelete = (id: number) => {
    if (confirm("¿Estás seguro de que deseas eliminar este registro de progreso?")) {
      deleteProgresoMutation.mutate(id);
    }
  };

  // Lógica de restricciones temporales para registros
  const getRegistroMasReciente = () => {
    if (progreso.length === 0) return null;
    return progreso.reduce((latest, current) => 
      new Date(current.fecha) > new Date(latest.fecha) ? current : latest
    );
  };

  const puedeAgregarNuevoRegistro = () => {
    const ultimoRegistro = getRegistroMasReciente();
    if (!ultimoRegistro) return true;
    
    const fechaUltimoRegistro = new Date(ultimoRegistro.fecha);
    const fechaActual = new Date();
    const diasTranscurridos = Math.floor((fechaActual.getTime() - fechaUltimoRegistro.getTime()) / (1000 * 60 * 60 * 24));
    
    return diasTranscurridos >= 15;
  };

  const puedeEditarRegistro = (registro: ProgresoData) => {
    const ultimoRegistro = getRegistroMasReciente();
    return ultimoRegistro && registro.id === ultimoRegistro.id;
  };

  const puedeEliminarRegistro = (registro: ProgresoData) => {
    const ultimoRegistro = getRegistroMasReciente();
    return ultimoRegistro && registro.id === ultimoRegistro.id;
  };

  const getDiasRestantesParaNuevoRegistro = () => {
    const ultimoRegistro = getRegistroMasReciente();
    if (!ultimoRegistro) return 0;
    
    const fechaUltimoRegistro = new Date(ultimoRegistro.fecha);
    const fechaActual = new Date();
    const diasTranscurridos = Math.floor((fechaActual.getTime() - fechaUltimoRegistro.getTime()) / (1000 * 60 * 60 * 24));
    
    return Math.max(0, 15 - diasTranscurridos);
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 pb-20">
      <MobileHeader user={user} />

      {/* Header moderno optimizado para móvil */}
      <div className="relative bg-gradient-to-br from-indigo-600 via-purple-700 to-blue-800 text-white overflow-hidden">
        {/* Efectos de fondo animados - reducidos para móvil */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-32 h-32 md:w-72 md:h-72 bg-white/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-0 w-48 h-48 md:w-96 md:h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-24 h-24 md:w-64 md:h-64 bg-blue-400/10 rounded-full blur-2xl animate-pulse delay-500"></div>
        </div>

        {/* Patrón geométrico de fondo - simplificado para móvil */}
        <div className="absolute inset-0 opacity-10 hidden md:block">
          <div className="absolute top-10 left-10 w-20 h-20 border border-white/30 rotate-45 animate-spin-slow"></div>
          <div className="absolute top-20 right-20 w-16 h-16 border border-white/20 rotate-12 animate-pulse"></div>
          <div className="absolute bottom-20 left-20 w-12 h-12 bg-white/20 rounded-full animate-bounce"></div>
        </div>

        <div className="relative z-10 px-4 py-6 md:px-6 md:py-8">
          <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-white/20 rounded-xl md:rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/30 shadow-xl">
                  <BarChart3 className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl md:text-3xl font-bold mb-1 text-white">Mi Progreso</h1>
                  <p className="text-blue-100 text-xs md:text-sm">Registra y visualiza tu evolución física</p>
                </div>
              </div>

              {/* Estadísticas rápidas en header - optimizadas para móvil */}
              {estadisticas && (
                <div className="grid grid-cols-3 gap-2 md:gap-3 mt-4 md:mt-6">
                  <div className="bg-white/15 backdrop-blur-sm rounded-lg md:rounded-xl p-2 md:p-3 border border-white/20">
                    <div className="text-lg md:text-2xl font-bold text-white">{estadisticas.pesoActual}kg</div>
                    <div className="text-blue-100 text-xs">Peso actual</div>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm rounded-lg md:rounded-xl p-2 md:p-3 border border-white/20">
                    <div className="flex items-center gap-1">
                      {estadisticas.cambioTotal > 0 ? (
                        <TrendingUp className="w-3 h-3 md:w-4 md:h-4 text-orange-300" />
                      ) : estadisticas.cambioTotal < 0 ? (
                        <TrendingDown className="w-3 h-3 md:w-4 md:h-4 text-green-300" />
                      ) : (
                        <Target className="w-3 h-3 md:w-4 md:h-4 text-blue-300" />
                      )}
                      <div className="text-sm md:text-xl font-bold text-white">
                        {estadisticas.cambioTotal > 0 ? '+' : ''}{estadisticas.cambioTotal.toFixed(1)}kg
                      </div>
                    </div>
                    <div className="text-blue-100 text-xs">Cambio total</div>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm rounded-lg md:rounded-xl p-2 md:p-3 border border-white/20">
                    <div className="text-lg md:text-2xl font-bold text-white">{estadisticas.totalRegistros}</div>
                    <div className="text-blue-100 text-xs">Registros</div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="mt-4 md:mt-0 w-full md:w-auto">
              <Dialog open={dialogOpen} onOpenChange={(open) => {
                setDialogOpen(open);
                if (!open) {
                  setEditingProgreso(null);
                  form.reset({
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
                  });
                }
              }}>
                <DialogTrigger asChild>
                  <Button 
                    className={`relative group overflow-hidden w-full md:w-auto ${
                      puedeAgregarNuevoRegistro() 
                        ? 'bg-white/20 hover:bg-white/30 border border-white/40 backdrop-blur-sm text-white shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300' 
                        : 'bg-white/10 text-white/60 cursor-not-allowed border border-white/20'
                    } rounded-xl md:rounded-2xl px-4 py-3 md:px-6 md:py-3`}
                    disabled={!puedeAgregarNuevoRegistro()}
                    onClick={() => {
                      if (!puedeAgregarNuevoRegistro()) {
                        const diasRestantes = getDiasRestantesParaNuevoRegistro();
                        toast({
                          title: "⏰ Registro restringido",
                          description: `Puedes agregar un nuevo registro en ${diasRestantes} día${diasRestantes > 1 ? 's' : ''}. Los registros se permiten cada 15 días.`,
                          duration: 5000,
                          variant: "destructive"
                        });
                        return;
                      }
                      
                      setEditingProgreso(null);
                      form.reset({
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
                      });
                    }}
                  >
                    {puedeAgregarNuevoRegistro() && (
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 group-hover:animate-shimmer"></div>
                    )}
                    <div className="relative flex items-center justify-center gap-2">
                      <Plus className="w-4 h-4 md:w-5 md:h-5" />
                      <span className="font-semibold text-sm md:text-base">
                        {puedeAgregarNuevoRegistro() ? 'Registrar' : `Esperar ${getDiasRestantesParaNuevoRegistro()}d`}
                      </span>
                    </div>
                  </Button>
                </DialogTrigger>
              <DialogContent className="w-screen h-screen max-w-none max-h-none rounded-none border-0 p-0 bg-white overflow-hidden flex flex-col">
                {/* Header del modal mejorado */}
                <div className="relative bg-gradient-to-r from-indigo-600 via-purple-700 to-blue-800 text-white flex-shrink-0">
                  <div className="absolute inset-0">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-400/20 rounded-full blur-xl"></div>
                  </div>
                  
                  <div className="relative z-10 px-6 py-8 safe-area-top">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/30 shadow-xl flex-shrink-0">
                          <Scale className="w-7 h-7 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h1 className="text-2xl font-bold text-white mb-1 truncate">
                            {editingProgreso ? "Editar Progreso" : "Nuevo Registro"}
                          </h1>
                          <p className="text-blue-100 text-sm truncate">
                            {editingProgreso ? "Actualiza tu información" : "Registra tu progreso actual"}
                          </p>
                        </div>
                      </div>
                      <DialogClose asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-12 w-12 p-0 text-white hover:bg-white/20 rounded-2xl flex-shrink-0 ml-4 transition-all duration-200 hover:scale-110"
                        >
                          <X className="w-6 h-6" />
                        </Button>
                      </DialogClose>
                    </div>
                  </div>
                  
                  <div className="absolute bottom-0 left-0 right-0 h-4 bg-white" style={{
                    clipPath: 'polygon(0 100%, 100% 100%, 100% 0, 0 70%)'
                  }}></div>
                </div>

                {/* Contenido del formulario mejorado */}
                <div className="flex-1 overflow-y-auto bg-gradient-to-br from-slate-50 to-blue-50/30 touch-scroll">
                  <Form {...form}>
                    <form id="progress-form" onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-8">
                      
                      {/* Peso Corporal - Sección Principal mejorada */}
                      <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100 transform hover:scale-[1.02] transition-all duration-300 hover:shadow-2xl">
                        <div className="flex items-center gap-4 mb-8">
                          <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-xl transform hover:rotate-12 transition-all duration-300">
                            <Scale className="w-7 h-7 text-white" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-bold text-gray-900 text-xl mb-1">Peso Corporal</h3>
                            <p className="text-gray-500 text-sm">Información requerida para tu seguimiento</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                            <Badge className="bg-red-100 text-red-700 border-red-200 font-semibold">
                              Requerido
                            </Badge>
                          </div>
                        </div>
                        
                        <FormField
                          control={form.control}
                          name="peso"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <div className="relative group">
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="70.5"
                                    className="h-20 text-4xl font-bold text-center bg-gradient-to-r from-gray-50 to-blue-50/50 border-3 border-gray-200 focus:border-blue-500 focus:bg-white rounded-2xl transition-all duration-300 hover:shadow-lg focus:shadow-xl group-hover:border-blue-300"
                                    {...field}
                                  />
                                  <div className="absolute right-6 top-1/2 transform -translate-y-1/2 text-gray-400 font-bold text-xl bg-white/80 px-3 py-1 rounded-xl shadow-sm">
                                    kg
                                  </div>
                                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Composición Corporal mejorada */}
                      <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100 transform hover:scale-[1.02] transition-all duration-300 hover:shadow-2xl">
                        <div className="flex items-center gap-4 mb-8">
                          <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center shadow-xl transform hover:rotate-12 transition-all duration-300">
                            <Activity className="w-7 h-7 text-white" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-bold text-gray-900 text-xl mb-1">Composición Corporal</h3>
                            <p className="text-gray-500 text-sm">Datos opcionales de bioimpedancia</p>
                          </div>
                          <Badge variant="outline" className="border-gray-300 text-gray-600 bg-gray-50 font-semibold">
                            Opcional
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <FormField
                            control={form.control}
                            name="porcentajeGrasa"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-sm font-bold text-gray-700 mb-3 block flex items-center gap-2">
                                  <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                                  Porcentaje de Grasa
                                </FormLabel>
                                <FormControl>
                                  <div className="relative group">
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="15.0"
                                      className="h-14 bg-gradient-to-r from-gray-50 to-orange-50/50 border-2 border-gray-200 focus:border-emerald-500 focus:bg-white rounded-xl transition-all duration-300 pr-12 text-lg font-semibold hover:shadow-md focus:shadow-lg"
                                      {...field}
                                    />
                                    <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 font-bold bg-white/80 px-2 py-1 rounded-lg text-sm">
                                      %
                                    </div>
                                  </div>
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
                                <FormLabel className="text-sm font-bold text-gray-700 mb-3 block flex items-center gap-2">
                                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                                  Masa Muscular
                                </FormLabel>
                                <FormControl>
                                  <div className="relative group">
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="55.0"
                                      className="h-14 bg-gradient-to-r from-gray-50 to-green-50/50 border-2 border-gray-200 focus:border-emerald-500 focus:bg-white rounded-xl transition-all duration-300 pr-12 text-lg font-semibold hover:shadow-md focus:shadow-lg"
                                      {...field}
                                    />
                                    <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 font-bold bg-white/80 px-2 py-1 rounded-lg text-sm">
                                      kg
                                    </div>
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>

                      {/* Medidas Corporales mejoradas */}
                      <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100 transform hover:scale-[1.02] transition-all duration-300 hover:shadow-2xl">
                        <div className="flex items-center gap-4 mb-8">
                          <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl flex items-center justify-center shadow-xl transform hover:rotate-12 transition-all duration-300">
                            <Ruler className="w-7 h-7 text-white" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-bold text-gray-900 text-xl mb-1">Medidas Corporales</h3>
                            <p className="text-gray-500 text-sm">Mediciones con cinta métrica</p>
                          </div>
                          <Badge variant="outline" className="border-gray-300 text-gray-600 bg-gray-50 font-semibold">
                            Opcional
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {[
                            { name: 'brazo', label: 'Brazo', placeholder: '35.0', color: 'blue' },
                            { name: 'pecho', label: 'Pecho', placeholder: '100.0', color: 'purple' },
                            { name: 'cintura', label: 'Cintura', placeholder: '80.0', color: 'pink' },
                            { name: 'cadera', label: 'Cadera', placeholder: '95.0', color: 'indigo' }
                          ].map((medida) => (
                            <FormField
                              key={medida.name}
                              control={form.control}
                              name={`medidas.${medida.name}` as any}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-sm font-bold text-gray-700 mb-3 block flex items-center gap-2">
                                    <div className={`w-3 h-3 bg-${medida.color}-500 rounded-full`}></div>
                                    {medida.label}
                                  </FormLabel>
                                  <FormControl>
                                    <div className="relative group">
                                      <Input
                                        type="number"
                                        step="0.1"
                                        placeholder={medida.placeholder}
                                        className="h-14 bg-gradient-to-r from-gray-50 to-purple-50/30 border-2 border-gray-200 focus:border-purple-500 focus:bg-white rounded-xl transition-all duration-300 pr-12 text-lg font-semibold hover:shadow-md focus:shadow-lg"
                                        {...field}
                                      />
                                      <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 font-bold bg-white/80 px-2 py-1 rounded-lg text-sm">
                                        cm
                                      </div>
                                    </div>
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                          ))}
                        </div>
                        
                        <div className="mt-6">
                          <FormField
                            control={form.control}
                            name="medidas.muslo"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-sm font-bold text-gray-700 mb-3 block flex items-center gap-2">
                                  <div className="w-3 h-3 bg-violet-500 rounded-full"></div>
                                  Muslo
                                </FormLabel>
                                <FormControl>
                                  <div className="relative group">
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="55.0"
                                      className="h-14 bg-gradient-to-r from-gray-50 to-violet-50/30 border-2 border-gray-200 focus:border-purple-500 focus:bg-white rounded-xl transition-all duration-300 pr-12 text-lg font-semibold hover:shadow-md focus:shadow-lg"
                                      {...field}
                                    />
                                    <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 font-bold bg-white/80 px-2 py-1 rounded-lg text-sm">
                                      cm
                                    </div>
                                  </div>
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>

                      {/* Notas y Observaciones mejoradas */}
                      <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100 transform hover:scale-[1.02] transition-all duration-300 hover:shadow-2xl">
                        <div className="flex items-center gap-4 mb-8">
                          <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center shadow-xl transform hover:rotate-12 transition-all duration-300">
                            <Edit className="w-7 h-7 text-white" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-bold text-gray-900 text-xl mb-1">Notas y Observaciones</h3>
                            <p className="text-gray-500 text-sm">Comentarios adicionales sobre tu progreso</p>
                          </div>
                          <Badge variant="outline" className="border-gray-300 text-gray-600 bg-gray-50 font-semibold">
                            Opcional
                          </Badge>
                        </div>
                        
                        <FormField
                          control={form.control}
                          name="notas"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Textarea
                                  placeholder="¿Cómo te sientes hoy? ¿Has notado algún cambio? ¿Alcanzaste algún objetivo? Comparte tus observaciones..."
                                  className="min-h-[120px] bg-gradient-to-r from-gray-50 to-amber-50/30 border-2 border-gray-200 focus:border-amber-500 focus:bg-white rounded-xl resize-none transition-all duration-300 text-base hover:shadow-md focus:shadow-lg"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="h-32 pb-safe"></div>

                    </form>
                  </Form>
                </div>

                {/* Botones de acción mejorados */}
                <div className="sticky bottom-0 bg-gradient-to-t from-white via-white to-white/95 border-t border-gray-200 shadow-2xl flex-shrink-0 safe-area-bottom backdrop-blur-sm">
                  <div className="p-6 space-y-4">
                    <Button 
                      type="submit"
                      form="progress-form"
                      disabled={createProgresoMutation.isPending || updateProgresoMutation.isPending}
                      className="w-full h-16 bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-700 hover:from-indigo-700 hover:via-purple-700 hover:to-blue-800 text-white rounded-2xl font-bold shadow-2xl transition-all duration-300 touch-manipulation transform hover:scale-[1.02] text-lg"
                    >
                      {(createProgresoMutation.isPending || updateProgresoMutation.isPending) ? (
                        <>
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
                          {editingProgreso ? "Actualizando..." : "Guardando..."}
                        </>
                      ) : (
                        <>
                          <Save className="w-6 h-6 mr-3" />
                          {editingProgreso ? "Actualizar Progreso" : "Guardar Progreso"}
                        </>
                      )}
                    </Button>

                    <DialogClose asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-14 border-2 border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 rounded-2xl font-semibold transition-all duration-300 touch-manipulation text-base"
                      >
                        Cancelar
                      </Button>
                    </DialogClose>
                  </div>
                </div>

              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <main className="px-4 py-6 -mt-4 md:px-6 md:py-8 md:-mt-6">

        {/* Tarjeta de estadísticas principal profesional mejorada */}
        <div className="relative bg-white rounded-2xl md:rounded-3xl shadow-2xl border border-gray-100 p-4 md:p-8 mb-6 md:mb-8 overflow-hidden group">
          {/* Efectos de fondo avanzados */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-400 to-purple-600 rounded-full blur-3xl transform rotate-45 animate-pulse"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-br from-purple-400 to-indigo-600 rounded-full blur-2xl animate-pulse delay-1000"></div>
          </div>
          
          {/* Líneas decorativas animadas */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500 opacity-20"></div>
          <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500 opacity-20"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-3 md:gap-4 mb-6 md:mb-8">
              <div className="relative">
                <div className="w-12 h-12 md:w-16 md:h-16 bg-gradient-to-br from-blue-600 to-purple-700 rounded-xl md:rounded-2xl flex items-center justify-center shadow-xl transform group-hover:rotate-6 transition-all duration-500">
                  <BarChart3 className="w-6 h-6 md:w-8 md:h-8 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 md:-top-2 md:-right-2 w-4 h-4 md:w-6 md:h-6 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center animate-bounce">
                  <Zap className="w-2 h-2 md:w-3 md:h-3 text-white" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-bold text-gray-900 text-lg md:text-2xl mb-1 bg-gradient-to-r from-gray-900 to-blue-800 bg-clip-text text-transparent truncate">
                  Resumen de Progreso
                </h2>
                <p className="text-gray-500 text-sm md:text-base line-clamp-2">Tu evolución hasta ahora con análisis inteligente</p>
              </div>
              {/* Indicador de tiempo real - oculto en móvil pequeño */}
              <div className="hidden sm:flex items-center gap-2 bg-green-50 px-2 md:px-3 py-1 md:py-2 rounded-full border border-green-200">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs font-bold text-green-700">ACTUALIZADO</span>
              </div>
            </div>

            {estadisticas ? (
              <div className="grid grid-cols-2 gap-3 md:gap-6">
                {/* Peso actual con efecto glassmorphism */}
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl md:rounded-2xl opacity-20 group-hover:opacity-30 transition-opacity duration-300 blur-sm"></div>
                  <div className="relative bg-gradient-to-br from-blue-50/80 via-blue-100/80 to-blue-200/80 backdrop-blur-sm rounded-xl md:rounded-2xl p-3 md:p-6 border border-blue-200/50 transform hover:scale-105 transition-all duration-300 hover:shadow-2xl">
                    <div className="flex items-center justify-between mb-3 md:mb-4">
                      <div className="relative">
                        <div className="w-8 h-8 md:w-12 md:h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg md:rounded-xl flex items-center justify-center shadow-lg">
                          <Scale className="w-4 h-4 md:w-6 md:h-6 text-white" />
                        </div>
                        <div className="absolute -top-0.5 -right-0.5 md:-top-1 md:-right-1 w-3 h-3 md:w-4 md:h-4 bg-blue-400 rounded-full animate-ping opacity-75"></div>
                      </div>
                      <Badge className="bg-blue-200/80 text-blue-800 text-xs md:text-sm font-bold border border-blue-300/50 backdrop-blur-sm">Actual</Badge>
                    </div>
                    <div className="text-xl md:text-3xl font-bold text-blue-900 mb-1 md:mb-2 filter drop-shadow-sm">{estadisticas.pesoActual}kg</div>
                    <div className="text-xs md:text-sm text-blue-700 font-medium">Peso corporal</div>
                    <div className="absolute top-2 right-2 md:top-3 md:right-3 text-blue-300/30 text-2xl md:text-4xl font-bold hidden md:block">📊</div>
                  </div>
                </div>

                {/* Cambio total con efectos dinámicos */}
                <div className="relative group">
                  <div className={`absolute inset-0 rounded-2xl opacity-20 group-hover:opacity-30 transition-opacity duration-300 blur-sm ${
                    estadisticas.cambioTotal > 0 
                      ? 'bg-gradient-to-br from-orange-400 to-red-600' 
                      : estadisticas.cambioTotal < 0 
                        ? 'bg-gradient-to-br from-green-400 to-emerald-600' 
                        : 'bg-gradient-to-br from-gray-400 to-gray-600'
                  }`}></div>
                  <div className={`relative backdrop-blur-sm rounded-2xl p-6 border transform hover:scale-105 transition-all duration-300 hover:shadow-2xl ${
                    estadisticas.cambioTotal > 0 
                      ? 'bg-gradient-to-br from-orange-50/80 via-orange-100/80 to-red-200/80 border-orange-200/50' 
                      : estadisticas.cambioTotal < 0 
                        ? 'bg-gradient-to-br from-green-50/80 via-green-100/80 to-emerald-200/80 border-green-200/50' 
                        : 'bg-gradient-to-br from-gray-50/80 via-gray-100/80 to-gray-200/80 border-gray-200/50'
                  }`}>
                    <div className="flex items-center justify-between mb-4">
                      <div className="relative">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg ${
                          estadisticas.cambioTotal > 0 
                            ? 'bg-gradient-to-br from-orange-500 to-red-600' 
                            : estadisticas.cambioTotal < 0 
                              ? 'bg-gradient-to-br from-green-500 to-emerald-600' 
                              : 'bg-gradient-to-br from-gray-500 to-gray-600'
                        }`}>
                          {estadisticas.cambioTotal > 0 && <TrendingUp className="w-6 h-6 text-white" />}
                          {estadisticas.cambioTotal < 0 && <TrendingDown className="w-6 h-6 text-white" />}
                          {estadisticas.cambioTotal === 0 && <Target className="w-6 h-6 text-white" />}
                        </div>
                        {estadisticas.cambioTotal !== 0 && (
                          <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full animate-ping opacity-75 ${
                            estadisticas.cambioTotal > 0 ? 'bg-orange-400' : 'bg-green-400'
                          }`}></div>
                        )}
                      </div>
                      <Badge className={`text-sm font-bold border backdrop-blur-sm ${
                        estadisticas.cambioTotal > 0 
                          ? 'bg-orange-200/80 text-orange-800 border-orange-300/50' 
                          : estadisticas.cambioTotal < 0 
                            ? 'bg-green-200/80 text-green-800 border-green-300/50' 
                            : 'bg-gray-200/80 text-gray-800 border-gray-300/50'
                      }`}>
                        {estadisticas.cambioTotal > 0 ? 'Aumento' : estadisticas.cambioTotal < 0 ? 'Pérdida' : 'Estable'}
                      </Badge>
                    </div>
                    <div className={`text-3xl font-bold mb-2 filter drop-shadow-sm ${
                      estadisticas.cambioTotal > 0 
                        ? 'text-orange-900' 
                        : estadisticas.cambioTotal < 0 
                          ? 'text-green-900' 
                          : 'text-gray-900'
                    }`}>
                      {estadisticas.cambioTotal > 0 ? '+' : ''}{estadisticas.cambioTotal.toFixed(1)}kg
                    </div>
                    <div className={`text-sm font-medium ${
                      estadisticas.cambioTotal > 0 
                        ? 'text-orange-700' 
                        : estadisticas.cambioTotal < 0 
                          ? 'text-green-700' 
                          : 'text-gray-700'
                    }`}>
                      Cambio total
                    </div>
                    <div className={`absolute top-3 right-3 text-4xl font-bold opacity-30 ${
                      estadisticas.cambioTotal > 0 
                        ? 'text-orange-300' 
                        : estadisticas.cambioTotal < 0 
                          ? 'text-green-300' 
                          : 'text-gray-300'
                    }`}>
                      {estadisticas.cambioTotal > 0 ? '📈' : estadisticas.cambioTotal < 0 ? '📉' : '🎯'}
                    </div>
                  </div>
                </div>

                {/* Registros totales con animación */}
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-400 to-indigo-600 rounded-2xl opacity-20 group-hover:opacity-30 transition-opacity duration-300 blur-sm"></div>
                  <div className="relative bg-gradient-to-br from-purple-50/80 via-purple-100/80 to-indigo-200/80 backdrop-blur-sm rounded-2xl p-6 border border-purple-200/50 transform hover:scale-105 transition-all duration-300 hover:shadow-2xl">
                    <div className="flex items-center justify-between mb-4">
                      <div className="relative">
                        <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                          <Activity className="w-6 h-6 text-white" />
                        </div>
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-purple-400 rounded-full animate-ping opacity-75"></div>
                      </div>
                      <Badge className="bg-purple-200/80 text-purple-800 text-sm font-bold border border-purple-300/50 backdrop-blur-sm">Total</Badge>
                    </div>
                    <div className="text-3xl font-bold text-purple-900 mb-2 filter drop-shadow-sm">{estadisticas.totalRegistros}</div>
                    <div className="text-sm text-purple-700 font-medium">Registros completados</div>
                    <div className="absolute top-3 right-3 text-purple-300/30 text-4xl font-bold">📝</div>
                  </div>
                </div>

                {/* Días de seguimiento con contador animado */}
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-br from-amber-400 to-orange-600 rounded-2xl opacity-20 group-hover:opacity-30 transition-opacity duration-300 blur-sm"></div>
                  <div className="relative bg-gradient-to-br from-amber-50/80 via-amber-100/80 to-orange-200/80 backdrop-blur-sm rounded-2xl p-6 border border-amber-200/50 transform hover:scale-105 transition-all duration-300 hover:shadow-2xl">
                    <div className="flex items-center justify-between mb-4">
                      <div className="relative">
                        <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
                          <Clock className="w-6 h-6 text-white" />
                        </div>
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-amber-400 rounded-full animate-ping opacity-75"></div>
                      </div>
                      <Badge className="bg-amber-200/80 text-amber-800 text-sm font-bold border border-amber-300/50 backdrop-blur-sm">Período</Badge>
                    </div>
                    <div className="text-3xl font-bold text-amber-900 mb-2 filter drop-shadow-sm">{estadisticas.diasSeguimiento}</div>
                    <div className="text-sm text-amber-700 font-medium">Días de seguimiento</div>
                    <div className="absolute top-3 right-3 text-amber-300/30 text-4xl font-bold">⏱️</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 relative">
                {/* Efectos de fondo para estado vacío */}
                <div className="absolute inset-0 opacity-5">
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-gradient-to-br from-gray-200 to-blue-200 rounded-full blur-3xl animate-pulse"></div>
                </div>
                
                <div className="relative z-10">
                  <div className="relative inline-block mb-6">
                    <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center shadow-xl">
                      <BarChart3 className="w-12 h-12 text-gray-400" />
                    </div>
                    <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center animate-bounce">
                      <Plus className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-700 mb-4 bg-gradient-to-r from-gray-700 to-blue-600 bg-clip-text text-transparent">
                    Inicia tu Journey Fitness
                  </h3>
                  <p className="text-gray-500 mb-6 text-base max-w-md mx-auto leading-relaxed">
                    Comienza tu seguimiento registrando tu primera medición y descubre el poder del progreso constante
                  </p>
                  
                  <Button 
                    onClick={() => setDialogOpen(true)}
                    className="relative bg-gradient-to-r from-purple-600 via-blue-600 to-indigo-600 hover:from-purple-700 hover:via-blue-700 hover:to-indigo-700 text-white rounded-2xl px-8 py-4 text-lg font-semibold shadow-xl transform hover:scale-105 transition-all duration-300 overflow-hidden group"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 transform -skew-x-12 group-hover:animate-shimmer"></div>
                    <div className="relative flex items-center">
                      <Plus className="w-6 h-6 mr-3" />
                      Crear primer registro
                    </div>
                  </Button>
                  
                  <div className="flex justify-center gap-4 mt-6">
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span>Gratis</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span>Fácil</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span>Rápido</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Banner de restricción temporal mejorado */}
        {(() => {
          if (!puedeAgregarNuevoRegistro() && progreso.length > 0) {
            const diasRestantes = getDiasRestantesParaNuevoRegistro();
            const ultimoRegistro = getRegistroMasReciente();
            
            return (
              <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border-2 border-blue-300 rounded-2xl md:rounded-3xl p-4 md:p-8 mb-6 md:mb-8 shadow-xl transform hover:scale-[1.02] transition-all duration-300">
                <div className="flex items-start gap-3 md:gap-4">
                  <div className="w-12 h-12 md:w-16 md:h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl md:rounded-2xl flex items-center justify-center flex-shrink-0 shadow-xl">
                    <Timer className="w-6 h-6 md:w-8 md:h-8 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-blue-900 mb-2 text-lg md:text-xl">
                      Próximo registro disponible en {diasRestantes} día{diasRestantes > 1 ? 's' : ''}
                    </h3>
                    <p className="text-blue-800 mb-4 md:mb-6 text-sm md:text-base leading-relaxed">
                      Para un seguimiento preciso, los registros se permiten cada 15 días. 
                      Tu último registro fue el {format(new Date(ultimoRegistro?.fecha || ''), 'dd/MM/yyyy', { locale: es })}.
                    </p>
                    <div className="flex flex-wrap gap-2 md:gap-3">
                      <span className="bg-blue-200 text-blue-800 px-3 py-1 md:px-4 md:py-2 rounded-full text-xs md:text-sm font-bold border border-blue-300">
                        🔒 Control de frecuencia
                      </span>
                      <span className="bg-blue-200 text-blue-800 px-3 py-1 md:px-4 md:py-2 rounded-full text-xs md:text-sm font-bold border border-blue-300">
                        📅 Seguimiento preciso
                      </span>
                      <span className="bg-blue-200 text-blue-800 px-3 py-1 md:px-4 md:py-2 rounded-full text-xs md:text-sm font-bold border border-blue-300">
                        ✏️ Solo último editable
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          }
          return null;
        })()}

        {/* Contenido principal con tabs profesional mejorado */}
        <div className="relative bg-white rounded-2xl md:rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
          {/* Decoración superior */}
          <div className="absolute top-0 left-0 w-full h-1 md:h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500 opacity-60"></div>
          
          <Tabs defaultValue="historial" className="h-full">
            <div className="relative border-b border-gray-100 px-4 py-4 md:px-8 md:py-6 bg-gradient-to-r from-gray-50/80 via-blue-50/40 to-purple-50/30 backdrop-blur-sm">
              {/* Efectos de fondo para el header - ocultos en móvil */}
              <div className="absolute inset-0 opacity-10 hidden md:block">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-blue-400 to-transparent rounded-full blur-2xl"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-purple-400 to-transparent rounded-full blur-xl"></div>
              </div>
              
              <div className="relative z-10">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 md:mb-6">
                  <div className="mb-4 md:mb-0">
                    <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-1 bg-gradient-to-r from-gray-900 to-blue-800 bg-clip-text text-transparent">
                      Análisis Detallado
                    </h3>
                    <p className="text-gray-500 text-xs md:text-sm">Explora tu progreso desde diferentes perspectivas</p>
                  </div>
                  
                  {/* Indicadores de estado - simplificado para móvil */}
                  <div className="flex items-center gap-2 md:gap-3">
                    <div className="flex items-center gap-1 md:gap-2 bg-blue-50 px-2 py-1 md:px-3 md:py-2 rounded-full border border-blue-200">
                      <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-blue-500 rounded-full animate-pulse"></div>
                      <span className="text-xs font-bold text-blue-700">DATOS SINCRONIZADOS</span>
                    </div>
                  </div>
                </div>
                
                <TabsList className="grid w-full grid-cols-2 bg-white/60 backdrop-blur-sm p-1 md:p-2 rounded-xl md:rounded-2xl shadow-lg border border-gray-200/50">
                  <TabsTrigger 
                    value="historial" 
                    className="relative flex items-center gap-2 md:gap-3 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-xl transition-all duration-300 rounded-lg md:rounded-xl font-semibold py-3 md:py-4 text-sm md:text-base overflow-hidden group"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-blue-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <Calendar className="w-4 h-4 md:w-5 md:h-5 relative z-10" />
                    <span className="relative z-10">Historial</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="grafica" 
                    className="relative flex items-center gap-2 md:gap-3 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-xl transition-all duration-300 rounded-lg md:rounded-xl font-semibold py-3 md:py-4 text-sm md:text-base overflow-hidden group"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-purple-500/10 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <BarChart3 className="w-4 h-4 md:w-5 md:h-5 relative z-10" />
                    <span className="relative z-10">Gráfica</span>
                  </TabsTrigger>
                </TabsList>
              </div>
            </div>

          {/* Gráfica de evolución mejorada */}
          <TabsContent value="grafica">
            {progreso.length > 0 ? (
              <Card className="bg-white border-0 shadow-none">
                <CardHeader className="pb-6 px-8 pt-8">
                  <CardTitle className="text-2xl font-bold text-gray-900 flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <BarChart3 className="w-6 h-6 text-white" />
                    </div>
                    Evolución de tu Progreso
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-8 px-8 pb-8">
                  <div className="h-96 bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-2xl p-6 border-2 border-slate-200 shadow-inner">
                    {(() => {
                      const sortedData = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());

                      const datasets = [];
                      const labels = sortedData.map(p => new Date(p.fecha).toLocaleDateString('es-ES', { 
                        day: 'numeric',
                        month: 'short'
                      }));

                      datasets.push({
                        label: 'Peso (kg)',
                        data: sortedData.map(p => parseFloat(p.peso.toString())),
                        borderColor: '#3B82F6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 4,
                        pointBackgroundColor: '#3B82F6',
                        pointBorderColor: '#FFFFFF',
                        pointBorderWidth: 3,
                        pointRadius: 6,
                        pointHoverRadius: 9,
                        tension: 0.4,
                        fill: true,
                        yAxisID: 'y'
                      });

                      if (sortedData.some(p => p.masa_muscular)) {
                        datasets.push({
                          label: 'Masa Muscular (kg)',
                          data: sortedData.map(p => p.masa_muscular ? parseFloat(p.masa_muscular.toString()) : null),
                          borderColor: '#10B981',
                          backgroundColor: 'rgba(16, 185, 129, 0.1)',
                          borderWidth: 4,
                          pointBackgroundColor: '#10B981',
                          pointBorderColor: '#FFFFFF',
                          pointBorderWidth: 3,
                          pointRadius: 6,
                          pointHoverRadius: 9,
                          tension: 0.4,
                          fill: false,
                          yAxisID: 'y'
                        });
                      }

                      if (sortedData.some(p => p.porcentajeGrasa)) {
                        datasets.push({
                          label: '% Grasa Corporal',
                          data: sortedData.map(p => p.porcentajeGrasa ? parseFloat(p.porcentajeGrasa.toString()) : null),
                          borderColor: '#F59E0B',
                          backgroundColor: 'rgba(245, 158, 11, 0.1)',
                          borderWidth: 4,
                          pointBackgroundColor: '#F59E0B',
                          pointBorderColor: '#FFFFFF',
                          pointBorderWidth: 3,
                          pointRadius: 6,
                          pointHoverRadius: 9,
                          tension: 0.4,
                          fill: false,
                          yAxisID: 'y1'
                        });
                      }

                      const chartData = { labels, datasets };

                      const chartOptions: any = {
                        responsive: true,
                        maintainAspectRatio: false,
                        interaction: {
                          mode: 'index',
                          intersect: false,
                        },
                        plugins: {
                          legend: {
                            display: true,
                            position: 'top',
                            labels: {
                              usePointStyle: true,
                              pointStyle: 'circle',
                              font: { size: 14, weight: 'bold' },
                              color: '#374151',
                              padding: 25
                            }
                          },
                          tooltip: {
                            backgroundColor: '#1F2937',
                            titleColor: '#F9FAFB',
                            bodyColor: '#F9FAFB',
                            borderColor: '#3B82F6',
                            borderWidth: 2,
                            cornerRadius: 16,
                            displayColors: true,
                            titleFont: { size: 16, weight: 'bold' },
                            bodyFont: { size: 14 },
                            padding: 16
                          }
                        },
                        scales: {
                          x: {
                            display: true,
                            grid: { display: false },
                            ticks: {
                              color: '#64748B',
                              font: { size: 12, weight: 'bold' },
                              padding: 10
                            }
                          },
                          y: {
                            type: 'linear',
                            display: true,
                            position: 'left',
                            grid: { color: '#E2E8F0', lineWidth: 2 },
                            ticks: {
                              color: '#64748B',
                              font: { size: 12, weight: 'bold' },
                              padding: 10
                            },
                            title: {
                              display: true,
                              text: 'Peso / Masa Muscular (kg)',
                              color: '#64748B',
                              font: { size: 14, weight: 'bold' }
                            }
                          },
                          y1: {
                            type: 'linear',
                            display: sortedData.some(p => p.porcentajeGrasa),
                            position: 'right',
                            grid: { display: false },
                            ticks: {
                              color: '#64748B',
                              font: { size: 12, weight: 'bold' },
                              padding: 10
                            },
                            title: {
                              display: true,
                              text: '% Grasa Corporal',
                              color: '#64748B',
                              font: { size: 14, weight: 'bold' }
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
              <Card className="p-12 text-center border-0">
                <div className="w-24 h-24 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
                  <BarChart3 className="w-12 h-12 text-purple-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Sin registros de progreso</h3>
                <p className="text-gray-600 mb-8 text-lg">
                  Registra tu primera medición para comenzar a visualizar tu evolución.
                </p>
                <Button 
                  onClick={() => setDialogOpen(true)}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-2xl px-8 py-4 text-lg font-semibold shadow-xl transform hover:scale-105 transition-all duration-300"
                >
                  <Plus className="w-6 h-6 mr-3" />
                  Registrar Primera Medición
                </Button>
              </Card>
            )}
          </TabsContent>

            {/* Historial detallado mejorado */}
            <TabsContent value="historial" className="p-0 m-0">
              {progreso.length > 0 ? (
                <div className="h-[400px] md:h-[600px] overflow-y-auto px-4 py-4 md:px-8 md:py-6 space-y-4 md:space-y-6 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                  {progreso
                    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                    .map((registro, index) => (
                      <div key={index} className="bg-gradient-to-r from-white via-blue-50/20 to-white rounded-2xl md:rounded-3xl border-2 border-gray-200 shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden transform hover:scale-[1.02] group">
                        {/* Header del registro mejorado */}
                        <div className="bg-gradient-to-r from-indigo-600 via-purple-700 to-blue-800 text-white px-4 py-4 md:px-8 md:py-6">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 md:gap-4 flex-1 min-w-0">
                              <div className="w-10 h-10 md:w-12 md:h-12 bg-white/20 rounded-xl md:rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                                <span className="text-base md:text-lg font-bold">{index + 1}</span>
                              </div>
                              <div className="flex-1 min-w-0">
                                {(() => {
                                  const isIncomplete = !registro.porcentajeGrasa && !registro.masaMuscular && 
                                                      (!registro.medidas || Object.values(registro.medidas).every(v => !v)) && 
                                                      !registro.notas;
                                  if (isIncomplete) {
                                    return (
                                      <div className="mb-2">
                                        <span className="inline-flex items-center gap-2 bg-yellow-400/90 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full tracking-wider">
                                          <AlertCircle className="w-3 h-3" />
                                          INCOMPLETO
                                        </span>
                                      </div>
                                    );
                                  }
                                  return (
                                    <div className="mb-2">
                                      <span className="inline-flex items-center gap-2 bg-green-400/90 text-green-900 text-xs font-bold px-3 py-1 rounded-full tracking-wider">
                                        <CheckCircle2 className="w-3 h-3" />
                                        COMPLETO
                                      </span>
                                    </div>
                                  );
                                })()}
                                <div className="text-2xl font-bold">{registro.peso}kg</div>
                                <div className="text-blue-100 text-sm font-medium">Peso corporal</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
                              <div className="text-right mr-2 md:mr-4">
                                <div className="text-sm md:text-lg font-bold">
                                  {format(new Date(registro.fecha), 'dd/MM/yyyy', { locale: es })}
                                </div>
                                <div className="text-blue-100 text-xs md:text-sm capitalize">
                                  {format(new Date(registro.fecha), 'EEEE', { locale: es })}
                                </div>
                              </div>
                              <div className="flex gap-1 md:gap-2">
                                {puedeEditarRegistro(registro) ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleEdit(registro)}
                                    className="h-8 w-8 md:h-12 md:w-12 p-0 bg-white/10 hover:bg-white/20 text-white rounded-lg md:rounded-xl shadow-lg transform hover:scale-110 transition-all duration-200"
                                    title="Editar registro más reciente"
                                  >
                                    <Edit className="w-4 h-4 md:w-5 md:h-5" />
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled
                                    className="h-8 w-8 md:h-12 md:w-12 p-0 bg-white/5 text-white/40 cursor-not-allowed rounded-lg md:rounded-xl"
                                    title="Solo puedes editar el registro más reciente"
                                  >
                                    <Edit className="w-4 h-4 md:w-5 md:h-5" />
                                  </Button>
                                )}
                                
                                {puedeEliminarRegistro(registro) ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleDelete(registro.id)}
                                    className="h-8 w-8 md:h-12 md:w-12 p-0 bg-white/10 hover:bg-red-400/20 text-white hover:text-red-100 rounded-lg md:rounded-xl shadow-lg transform hover:scale-110 transition-all duration-200"
                                    title="Eliminar registro más reciente"
                                  >
                                    <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled
                                    className="h-8 w-8 md:h-12 md:w-12 p-0 bg-white/5 text-white/40 cursor-not-allowed rounded-lg md:rounded-xl"
                                    title="Solo puedes eliminar el registro más reciente"
                                  >
                                    <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Contenido del registro mejorado */}
                        <div className="p-4 md:p-8 space-y-4 md:space-y-6">
                          {/* Composición corporal mejorada */}
                          {(registro.porcentajeGrasa || registro.masa_muscular) && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                              {registro.porcentajeGrasa && (
                                <div className="bg-gradient-to-br from-orange-50 via-orange-100 to-red-50 rounded-xl md:rounded-2xl p-4 md:p-6 border-2 border-orange-200 transform hover:scale-105 transition-all duration-300 shadow-lg">
                                  <div className="flex items-center gap-2 md:gap-3 mb-2 md:mb-3">
                                    <div className="w-3 h-3 md:w-4 md:h-4 bg-orange-500 rounded-full shadow-sm"></div>
                                    <span className="text-xs md:text-sm font-bold text-orange-700">% Grasa Corporal</span>
                                  </div>
                                  <div className="text-xl md:text-2xl font-bold text-orange-900">{registro.porcentajeGrasa}%</div>
                                </div>
                              )}
                              {registro.masa_muscular && (
                                <div className="bg-gradient-to-br from-green-50 via-green-100 to-emerald-50 rounded-xl md:rounded-2xl p-4 md:p-6 border-2 border-green-200 transform hover:scale-105 transition-all duration-300 shadow-lg">
                                  <div className="flex items-center gap-2 md:gap-3 mb-2 md:mb-3">
                                    <div className="w-3 h-3 md:w-4 md:h-4 bg-green-500 rounded-full shadow-sm"></div>
                                    <span className="text-xs md:text-sm font-bold text-green-700">Masa Muscular</span>
                                  </div>
                                  <div className="text-xl md:text-2xl font-bold text-green-900">{registro.masa_muscular}kg</div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Medidas corporales mejoradas */}
                          {registro.medidas && Object.values(registro.medidas).some(v => v !== null) && (
                            <div className="bg-purple-50 rounded-2xl p-6 border-2 border-purple-200 shadow-lg">
                              <div className="flex items-center gap-3 mb-4">
                                <Ruler className="w-6 h-6 text-purple-600" />
                                <span className="text-lg font-bold text-purple-700">Medidas corporales</span>
                              </div>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {Object.entries(registro.medidas).map(([medida, valor]) => {
                                  if (valor === null) return null;
                                  return (
                                    <div key={medida} className="bg-white rounded-xl p-4 text-center border-2 border-purple-100 shadow-sm transform hover:scale-105 transition-all duration-200">
                                      <div className="text-xs text-purple-600 capitalize mb-2 font-bold">{medida}</div>
                                      <div className="text-lg font-bold text-purple-900">{valor}cm</div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Notas mejoradas */}
                          {registro.notas && (
                            <div className="bg-blue-50 rounded-2xl p-6 border-2 border-blue-200 shadow-lg">
                              <div className="flex items-center gap-3 mb-4">
                                <Edit className="w-6 h-6 text-blue-600" />
                                <span className="text-lg font-bold text-blue-700">Notas y observaciones</span>
                              </div>
                              <p className="text-base text-blue-800 leading-relaxed bg-white rounded-xl p-4 border border-blue-100">{registro.notas}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="p-12 text-center">
                  <div className="w-32 h-32 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl">
                    <Calendar className="w-16 h-16 text-blue-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-4">Sin registros de progreso</h3>
                  <p className="text-gray-600 mb-8 max-w-md mx-auto text-lg leading-relaxed">
                    Registra tu primera medición para comenzar a visualizar tu historial de evolución física.
                  </p>
                  <Button 
                    onClick={() => setDialogOpen(true)}
                    className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-2xl px-8 py-4 text-lg font-semibold shadow-xl transform hover:scale-105 transition-all duration-300"
                  >
                    <Plus className="w-6 h-6 mr-3" />
                    Crear primer registro
                  </Button>
                </div>
              )}
            </TabsContent>
        </Tabs>
        </div>
      </main>

      <BottomNavigation currentPath={currentPath} />
    </div>
  );
}
