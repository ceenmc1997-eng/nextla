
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
  X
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
  masaMuscular?: number | null; // Backend transformation field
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
      
      // Close modal and reset state immediately
      setDialogOpen(false);
      setEditingProgreso(null);
      form.reset();
      
      // Verificar si el registro está incompleto y mostrar notificación apropiada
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
      
      // Close modal and reset state immediately
      setDialogOpen(false);
      setEditingProgreso(null);
      form.reset();
      
      // Show success message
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
    console.log("=== INICIANDO EDICIÓN ===");
    console.log("Registro original completo:", JSON.stringify(record, null, 2));
    console.log("Campos individuales:");
    console.log("- peso:", record.peso);
    console.log("- porcentajeGrasa:", record.porcentajeGrasa);
    console.log("- masa_muscular:", record.masa_muscular);
    console.log("- notas:", record.notas);
    console.log("- medidas:", record.medidas);
    
    setEditingProgreso(record);
    
    // Preparar datos para el formulario con conversión segura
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
    
    console.log("Datos preparados para formulario:", formData);
    
    // Abrir modal primero
    setDialogOpen(true);
    
    // Usar setTimeout para asegurar que el formulario se ha renderizado
    setTimeout(() => {
      console.log("Aplicando valores al formulario...");
      form.reset(formData);
      
      // Verificar que los valores se aplicaron
      const currentValues = form.getValues();
      console.log("Valores actuales del formulario después del reset:", currentValues);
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
    if (!ultimoRegistro) return true; // Si no hay registros, puede agregar
    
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
    <div className="min-h-screen bg-gray-50 pb-20">
      <MobileHeader user={user} />

      {/* Header profesional con gradiente */}
      <div className="bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white px-4 py-8">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h1 className="text-2xl font-bold mb-2">Mi Progreso</h1>
            <p className="text-blue-100 text-sm">
              Registra y visualiza tu evolución física
            </p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) {
              setEditingProgreso(null);
              // Limpiar formulario completamente al cerrar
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
                className={`border border-white/30 backdrop-blur-sm shadow-lg ${
                  puedeAgregarNuevoRegistro() 
                    ? 'bg-white/20 hover:bg-white/30 text-white' 
                    : 'bg-white/10 text-white/60 cursor-not-allowed'
                }`}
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
                  
                  // Asegurar que el formulario esté limpio para nuevo registro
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
                <Plus className="w-4 h-4 mr-2" />
                {puedeAgregarNuevoRegistro() ? 'Registrar' : `Esperar ${getDiasRestantesParaNuevoRegistro()}d`}
              </Button>
            </DialogTrigger>
            <DialogContent className="w-screen h-screen max-w-none max-h-none rounded-none border-0 p-0 bg-white overflow-hidden flex flex-col">
              {/* Header moderno y profesional */}
              <div className="relative bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white flex-shrink-0">
                <div className="absolute inset-0 bg-black/5"></div>
                <div className="relative z-10 px-4 py-6 safe-area-top">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-sm border border-white/20 flex-shrink-0">
                        <Scale className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h1 className="text-lg font-bold text-white mb-1 truncate">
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
                        className="h-10 w-10 p-0 text-white hover:bg-white/10 rounded-xl flex-shrink-0 ml-2"
                      >
                        <X className="w-5 h-5" />
                      </Button>
                    </DialogClose>
                  </div>
                </div>
                
                {/* Decorative wave */}
                <div className="absolute bottom-0 left-0 right-0 h-3 bg-gray-50" style={{
                  clipPath: 'polygon(0 100%, 100% 100%, 100% 0, 0 70%)'
                }}></div>
              </div>

              {/* Contenido del formulario */}
              <div className="flex-1 overflow-y-auto bg-gray-50 touch-scroll"
                   style={{
                     WebkitOverflowScrolling: 'touch',
                     overscrollBehavior: 'contain'
                   }}>
                <Form {...form}>
                  <form id="progress-form" onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-6">
                    
                    {/* Peso Corporal - Sección Principal */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md">
                          <Scale className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 text-lg">Peso Corporal</h3>
                          <p className="text-gray-500 text-sm">Información requerida</p>
                        </div>
                        <Badge className="bg-red-100 text-red-700 border-red-200">
                          Requerido
                        </Badge>
                      </div>
                      
                      <FormField
                        control={form.control}
                        name="peso"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <div className="relative">
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="70.5"
                                  className="h-14 text-2xl font-semibold text-center bg-gray-50 border-2 border-gray-200 focus:border-blue-500 focus:bg-white rounded-xl transition-all duration-200"
                                  {...field}
                                />
                                <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 font-medium">
                                  kg
                                </div>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Composición Corporal */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
                          <Activity className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 text-lg">Composición Corporal</h3>
                          <p className="text-gray-500 text-sm">Datos opcionales de bioimpedancia</p>
                        </div>
                        <Badge variant="outline" className="border-gray-300 text-gray-600">
                          Opcional
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="porcentajeGrasa"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium text-gray-700 mb-2 block">
                                Porcentaje de Grasa
                              </FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="15.0"
                                    className="h-12 bg-gray-50 border-gray-200 focus:border-green-500 focus:bg-white rounded-lg transition-all duration-200 pr-8"
                                    {...field}
                                  />
                                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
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
                              <FormLabel className="text-sm font-medium text-gray-700 mb-2 block">
                                Masa Muscular
                              </FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="55.0"
                                    className="h-12 bg-gray-50 border-gray-200 focus:border-green-500 focus:bg-white rounded-lg transition-all duration-200 pr-8"
                                    {...field}
                                  />
                                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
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

                    {/* Medidas Corporales */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-md">
                          <Ruler className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 text-lg">Medidas Corporales</h3>
                          <p className="text-gray-500 text-sm">Mediciones con cinta métrica</p>
                        </div>
                        <Badge variant="outline" className="border-gray-300 text-gray-600">
                          Opcional
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="medidas.brazo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium text-gray-700 mb-2 block">
                                Brazo
                              </FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="35.0"
                                    className="h-12 bg-gray-50 border-gray-200 focus:border-purple-500 focus:bg-white rounded-lg transition-all duration-200 pr-8"
                                    {...field}
                                  />
                                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                                    cm
                                  </div>
                                </div>
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="medidas.pecho"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium text-gray-700 mb-2 block">
                                Pecho
                              </FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="100.0"
                                    className="h-12 bg-gray-50 border-gray-200 focus:border-purple-500 focus:bg-white rounded-lg transition-all duration-200 pr-8"
                                    {...field}
                                  />
                                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                                    cm
                                  </div>
                                </div>
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="medidas.cintura"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium text-gray-700 mb-2 block">
                                Cintura
                              </FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="80.0"
                                    className="h-12 bg-gray-50 border-gray-200 focus:border-purple-500 focus:bg-white rounded-lg transition-all duration-200 pr-8"
                                    {...field}
                                  />
                                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                                    cm
                                  </div>
                                </div>
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="medidas.cadera"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium text-gray-700 mb-2 block">
                                Cadera
                              </FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="95.0"
                                    className="h-12 bg-gray-50 border-gray-200 focus:border-purple-500 focus:bg-white rounded-lg transition-all duration-200 pr-8"
                                    {...field}
                                  />
                                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                                    cm
                                  </div>
                                </div>
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <div className="mt-4">
                        <FormField
                          control={form.control}
                          name="medidas.muslo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium text-gray-700 mb-2 block">
                                Muslo
                              </FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="55.0"
                                    className="h-12 bg-gray-50 border-gray-200 focus:border-purple-500 focus:bg-white rounded-lg transition-all duration-200 pr-8"
                                    {...field}
                                  />
                                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                                    cm
                                  </div>
                                </div>
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Notas y Observaciones */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-amber-600 rounded-xl flex items-center justify-center shadow-md">
                          <Edit className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 text-lg">Notas y Observaciones</h3>
                          <p className="text-gray-500 text-sm">Comentarios adicionales</p>
                        </div>
                        <Badge variant="outline" className="border-gray-300 text-gray-600">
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
                                placeholder="¿Cómo te sientes hoy? ¿Has notado algún cambio? Comparte tus observaciones..."
                                className="min-h-[100px] bg-gray-50 border-gray-200 focus:border-orange-500 focus:bg-white rounded-lg resize-none transition-all duration-200"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Espaciado adicional para evitar que el contenido se oculte detrás de los botones */}
                    <div className="h-24 pb-safe"></div>

                  </form>
                </Form>
              </div>

              {/* Botones de acción fijos en la parte inferior */}
              <div className="sticky bottom-0 bg-white border-t border-gray-200 shadow-lg flex-shrink-0 safe-area-bottom">
                <div className="p-4 space-y-3">
                  <Button 
                    type="submit"
                    form="progress-form"
                    disabled={createProgresoMutation.isPending || updateProgresoMutation.isPending}
                    className="w-full h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-semibold shadow-lg transition-all duration-200 touch-manipulation"
                  >
                    {(createProgresoMutation.isPending || updateProgresoMutation.isPending) ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        {editingProgreso ? "Actualizando..." : "Guardando..."}
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        {editingProgreso ? "Actualizar Progreso" : "Guardar Progreso"}
                      </>
                    )}
                  </Button>

                  <DialogClose asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full h-12 border-gray-300 text-gray-700 hover:bg-gray-50 rounded-xl font-medium transition-all duration-200 touch-manipulation"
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

      <main className="px-4 py-6 -mt-4">
        
        {/* Alerta profesional para completar datos cuando no tiene registros */}
        {progreso.length === 0 && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-5 mb-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                <Scale className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-blue-900 text-lg mb-2">
                  ¡Comienza tu transformación hoy!
                </h3>
                <p className="text-blue-700 text-sm mb-4 leading-relaxed">
                  Registra tu primer progreso para comenzar a visualizar tu evolución física. 
                  Completa todos los datos disponibles para obtener análisis más precisos y seguimiento profesional.
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-medium">
                    📊 Análisis detallado
                  </span>
                  <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-medium">
                    📈 Gráficas de evolución
                  </span>
                  <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-medium">
                    🎯 Seguimiento profesional
                  </span>
                </div>
                <Button
                  onClick={() => setDialogOpen(true)}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold px-6 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Registrar Mi Primer Progreso
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Tarjeta de estadísticas principal */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900 text-lg">Resumen de Progreso</h2>
              <p className="text-gray-500 text-sm">Tu evolución hasta ahora</p>
            </div>
          </div>

          {estadisticas ? (
            <div className="grid grid-cols-2 gap-4">
              {/* Peso actual */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
                <div className="flex items-center justify-between mb-2">
                  <Scale className="w-5 h-5 text-blue-600" />
                  <Badge className="bg-blue-100 text-blue-700 text-xs">Actual</Badge>
                </div>
                <div className="text-2xl font-bold text-blue-900 mb-1">{estadisticas.pesoActual}kg</div>
                <div className="text-xs text-blue-600">Peso corporal</div>
              </div>

              {/* Cambio total */}
              <div className={`rounded-xl p-4 border ${
                estadisticas.cambioTotal > 0 
                  ? 'bg-gradient-to-br from-orange-50 to-red-100 border-orange-200' 
                  : estadisticas.cambioTotal < 0 
                    ? 'bg-gradient-to-br from-green-50 to-emerald-100 border-green-200' 
                    : 'bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  {estadisticas.cambioTotal > 0 && <TrendingUp className="w-5 h-5 text-orange-600" />}
                  {estadisticas.cambioTotal < 0 && <TrendingDown className="w-5 h-5 text-green-600" />}
                  {estadisticas.cambioTotal === 0 && <Target className="w-5 h-5 text-gray-600" />}
                  <Badge className={`text-xs ${
                    estadisticas.cambioTotal > 0 
                      ? 'bg-orange-100 text-orange-700' 
                      : estadisticas.cambioTotal < 0 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-gray-100 text-gray-700'
                  }`}>
                    {estadisticas.cambioTotal > 0 ? 'Aumento' : estadisticas.cambioTotal < 0 ? 'Pérdida' : 'Estable'}
                  </Badge>
                </div>
                <div className={`text-2xl font-bold mb-1 ${
                  estadisticas.cambioTotal > 0 
                    ? 'text-orange-900' 
                    : estadisticas.cambioTotal < 0 
                      ? 'text-green-900' 
                      : 'text-gray-900'
                }`}>
                  {estadisticas.cambioTotal > 0 ? '+' : ''}{estadisticas.cambioTotal.toFixed(1)}kg
                </div>
                <div className={`text-xs ${
                  estadisticas.cambioTotal > 0 
                    ? 'text-orange-600' 
                    : estadisticas.cambioTotal < 0 
                      ? 'text-green-600' 
                      : 'text-gray-600'
                }`}>
                  Cambio total
                </div>
              </div>

              {/* Registros totales */}
              <div className="bg-gradient-to-br from-purple-50 to-indigo-100 rounded-xl p-4 border border-purple-200">
                <div className="flex items-center justify-between mb-2">
                  <Activity className="w-5 h-5 text-purple-600" />
                  <Badge className="bg-purple-100 text-purple-700 text-xs">Total</Badge>
                </div>
                <div className="text-2xl font-bold text-purple-900 mb-1">{estadisticas.totalRegistros}</div>
                <div className="text-xs text-purple-600">Registros</div>
              </div>

              {/* Días de seguimiento */}
              <div className="bg-gradient-to-br from-amber-50 to-orange-100 rounded-xl p-4 border border-amber-200">
                <div className="flex items-center justify-between mb-2">
                  <Clock className="w-5 h-5 text-amber-600" />
                  <Badge className="bg-amber-100 text-amber-700 text-xs">Período</Badge>
                </div>
                <div className="text-2xl font-bold text-amber-900 mb-1">{estadisticas.diasSeguimiento}</div>
                <div className="text-xs text-amber-600">Días de seguimiento</div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500 mb-4">Sin registros de progreso</p>
              <Button 
                onClick={() => setDialogOpen(true)}
                className="bg-gradient-to-r from-purple-600 to-indigo-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Crear primer registro
              </Button>
            </div>
          )}
        </div>

        {/* Banner de restricción temporal de 15 días */}
        {(() => {
          if (!puedeAgregarNuevoRegistro() && progreso.length > 0) {
            const diasRestantes = getDiasRestantesParaNuevoRegistro();
            const ultimoRegistro = getRegistroMasReciente();
            
            return (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 text-sm">⏰</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-blue-900 mb-1">
                      Próximo registro disponible en {diasRestantes} día{diasRestantes > 1 ? 's' : ''}
                    </h3>
                    <p className="text-sm text-blue-700 mb-3">
                      Para un seguimiento preciso, los registros se permiten cada 15 días. 
                      Tu último registro fue el {format(new Date(ultimoRegistro?.fecha || ''), 'dd/MM/yyyy', { locale: es })}.
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                        🔒 Control de frecuencia
                      </span>
                      <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                        📅 Seguimiento preciso
                      </span>
                      <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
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

        {/* Contenido principal con tabs */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <Tabs defaultValue="historial" className="h-full">
            <div className="border-b border-gray-100 px-6 py-4">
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
                              font: { size: 12 },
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
                            type: 'linear',
                            display: true,
                            position: 'left',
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
                            type: 'linear',
                            display: sortedData.some(p => p.porcentajeGrasa),
                            position: 'right',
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

            {/* Historial detallado - Optimizado para móvil */}
            <TabsContent value="historial" className="p-0 m-0">
              {progreso.length > 0 ? (
                <div className="h-[500px] overflow-y-auto px-6 py-4 space-y-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                  {progreso
                    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                    .map((registro, index) => (
                      <div key={index} className="bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
                        {/* Header del registro con gradiente */}
                        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 flex-1">
                              <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                                <span className="text-sm font-bold">{index + 1}</span>
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  {(() => {
                                    // Verificar si el registro está incompleto
                                    const isIncomplete = !registro.porcentajeGrasa && !registro.masaMuscular && 
                                                        (!registro.medidas || Object.values(registro.medidas).every(v => !v)) && 
                                                        !registro.notas;
                                    if (isIncomplete) {
                                      return (
                                        <span className="inline-block bg-yellow-400/90 text-yellow-900 text-[8px] font-bold px-1 py-0.5 rounded tracking-wide">
                                          INCOMPLETO
                                        </span>
                                      );
                                    }
                                    return (
                                      <span className="inline-block bg-green-400/90 text-green-900 text-[8px] font-bold px-1 py-0.5 rounded tracking-wide">
                                        COMPLETO
                                      </span>
                                    );
                                  })()}
                                </div>
                                <div className="text-lg font-bold">{registro.peso}kg</div>
                                <div className="text-blue-100 text-xs">Peso corporal</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="text-right mr-2">
                                <div className="text-sm font-medium">
                                  {format(new Date(registro.fecha), 'dd/MM/yyyy', { locale: es })}
                                </div>
                                <div className="text-blue-100 text-xs">
                                  {format(new Date(registro.fecha), 'EEEE', { locale: es })}
                                </div>
                              </div>
                              <div className="flex gap-1">
                                {puedeEditarRegistro(registro) ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleEdit(registro)}
                                    className="h-8 w-8 p-0 bg-white/10 hover:bg-white/20 text-white"
                                    title="Editar registro más reciente"
                                  >
                                    <Edit className="w-3 h-3" />
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled
                                    className="h-8 w-8 p-0 bg-white/5 text-white/40 cursor-not-allowed"
                                    title="Solo puedes editar el registro más reciente"
                                  >
                                    <Edit className="w-3 h-3" />
                                  </Button>
                                )}
                                
                                {puedeEliminarRegistro(registro) ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleDelete(registro.id)}
                                    className="h-8 w-8 p-0 bg-white/10 hover:bg-red-400/20 text-white hover:text-red-100"
                                    title="Eliminar registro más reciente"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled
                                    className="h-8 w-8 p-0 bg-white/5 text-white/40 cursor-not-allowed"
                                    title="Solo puedes eliminar el registro más reciente"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Contenido del registro */}
                        <div className="p-4 space-y-4">
                          {/* Alerta para registro incompleto */}
                          {(() => {
                            const isIncomplete = !registro.porcentajeGrasa && !registro.masa_muscular && 
                                                (!registro.medidas || Object.values(registro.medidas).every(v => !v)) && 
                                                !registro.notas;
                            if (isIncomplete) {
                              return (
                                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4 mb-4">
                                  <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                      <span className="text-amber-600 text-sm">💡</span>
                                    </div>
                                    <div className="flex-1">
                                      <h4 className="font-semibold text-amber-900 mb-1 text-sm">
                                        ¡Completa tu registro para obtener análisis más precisos!
                                      </h4>
                                      <p className="text-xs text-amber-700 mb-3 leading-relaxed">
                                        Agrega tu composición corporal, medidas o notas para generar estadísticas detalladas y seguimiento profesional de tu progreso.
                                      </p>
                                      <Button
                                        size="sm"
                                        onClick={() => handleEdit(registro)}
                                        className="h-8 bg-amber-500 hover:bg-amber-600 text-white text-xs px-3 rounded-lg font-medium"
                                        disabled={!puedeEditarRegistro(registro)}
                                      >
                                        <Edit className="w-3 h-3 mr-1" />
                                        {puedeEditarRegistro(registro) ? 'Completar Datos' : 'Solo último editable'}
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          })()}

                          {/* Composición corporal */}
                          {(registro.porcentajeGrasa || registro.masa_muscular) && (
                            <div className="grid grid-cols-2 gap-3">
                              {registro.porcentajeGrasa && (
                                <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-lg p-3 border border-orange-200">
                                  <div className="flex items-center gap-2 mb-1">
                                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                                    <span className="text-xs font-medium text-orange-700">% Grasa</span>
                                  </div>
                                  <div className="text-lg font-bold text-orange-900">{registro.porcentajeGrasa}%</div>
                                </div>
                              )}
                              {registro.masa_muscular && (
                                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-3 border border-green-200">
                                  <div className="flex items-center gap-2 mb-1">
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                    <span className="text-xs font-medium text-green-700">Masa Muscular</span>
                                  </div>
                                  <div className="text-lg font-bold text-green-900">{registro.masa_muscular}kg</div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Medidas corporales */}
                          {registro.medidas && Object.values(registro.medidas).some(v => v !== null) && (
                            <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
                              <div className="flex items-center gap-2 mb-3">
                                <Ruler className="w-4 h-4 text-purple-600" />
                                <span className="text-sm font-medium text-purple-700">Medidas corporales</span>
                              </div>
                              <div className="grid grid-cols-3 gap-2">
                                {Object.entries(registro.medidas).map(([medida, valor]) => {
                                  if (valor === null) return null;
                                  return (
                                    <div key={medida} className="bg-white rounded p-2 text-center border border-purple-100">
                                      <div className="text-xs text-purple-600 capitalize mb-1">{medida}</div>
                                      <div className="text-sm font-bold text-purple-900">{valor}cm</div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Notas */}
                          {registro.notas && (
                            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                              <div className="flex items-center gap-2 mb-2">
                                <Edit className="w-4 h-4 text-blue-600" />
                                <span className="text-sm font-medium text-blue-700">Notas</span>
                              </div>
                              <p className="text-sm text-blue-800 leading-relaxed">{registro.notas}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Calendar className="w-10 h-10 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Sin registros de progreso</h3>
                  <p className="text-gray-600 mb-4 max-w-sm mx-auto">
                    Registra tu primera medición para comenzar a visualizar tu historial de evolución física.
                  </p>
                  <Button 
                    onClick={() => setDialogOpen(true)}
                    className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
                  >
                    <Plus className="w-4 h-4 mr-2" />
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
