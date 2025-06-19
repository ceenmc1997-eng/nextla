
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

      {/* Header con diseño moderno de gimnasio 2025 */}
      <div className="relative bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white px-4 py-8 overflow-hidden">
        {/* Efectos de luz neón */}
        <div className="absolute inset-0 bg-gradient-to-r from-orange-500/5 via-pink-500/5 to-purple-500/5"></div>
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-bl from-orange-500/10 via-pink-500/5 to-transparent rounded-full blur-3xl -translate-y-32 translate-x-32"></div>
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-gradient-to-tr from-purple-500/10 via-blue-500/5 to-transparent rounded-full blur-3xl translate-y-24 -translate-x-24"></div>
        
        {/* Grid pattern overlay */}
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.15) 1px, transparent 0)',
          backgroundSize: '20px 20px'
        }}></div>
        
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-4 flex-1">
            <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-white via-gray-100 to-gray-300 bg-clip-text text-transparent mb-1">
                PROGRESO
              </h1>
              <div className="w-16 h-0.5 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full mb-1"></div>
              <p className="text-gray-300 text-sm font-medium">
                Transformación medible
              </p>
            </div>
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
                className={`relative overflow-hidden backdrop-blur-sm shadow-xl transition-all duration-300 transform hover:scale-105 ${
                  puedeAgregarNuevoRegistro() 
                    ? 'bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white border-0 shadow-orange-500/25' 
                    : 'bg-gray-800/80 text-gray-400 cursor-not-allowed border border-gray-600/50'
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
                  <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
                )}
                <Plus className="w-4 h-4 mr-2 relative z-10" />
                <span className="relative z-10 font-bold text-sm tracking-wider">
                  {puedeAgregarNuevoRegistro() ? 'REGISTRAR' : `ESPERAR ${getDiasRestantesParaNuevoRegistro()}D`}
                </span>
              </Button>
            </DialogTrigger>
            <DialogContent className="w-screen h-screen max-w-none max-h-none rounded-none border-0 p-0 bg-gradient-to-br from-slate-50 to-gray-100 m-0">
              {/* Header del modal estilo gym profesional */}
              <div className="relative bg-gradient-to-br from-orange-500 via-red-500 to-pink-600 text-white p-6 pb-8 shadow-2xl">
                <div className="absolute inset-0 bg-black/10"></div>
                <div className="relative z-10">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3 text-2xl font-black tracking-tight">
                      <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                        {editingProgreso ? <Edit className="w-6 h-6" /> : <Scale className="w-6 h-6" />}
                      </div>
                      <div>
                        <div className="text-2xl font-black">
                          {editingProgreso ? "EDITAR PROGRESO" : "NUEVO REGISTRO"}
                        </div>
                        <div className="text-orange-100 text-sm font-medium tracking-wide">
                          {editingProgreso ? "MODIFICAR MEDICIÓN" : "REGISTRAR MEDICIÓN"}
                        </div>
                      </div>
                    </DialogTitle>
                    <DialogDescription className="text-orange-100 mt-3 text-base font-medium">
                      {editingProgreso ? "Actualiza los datos de tu registro de progreso físico" : "Registra tus mediciones actuales para seguimiento profesional"}
                    </DialogDescription>
                  </DialogHeader>
                </div>
                {/* Decorative elements */}
                <div className="absolute top-4 right-4 w-20 h-20 bg-white/10 rounded-full blur-xl"></div>
                <div className="absolute bottom-2 left-8 w-16 h-16 bg-white/5 rounded-full blur-lg"></div>
              </div>

              {/* Botones de acción en la parte superior */}
              <div className="p-4 bg-gradient-to-r from-slate-900 via-gray-900 to-slate-900 border-b-2 border-orange-500/30 shadow-lg">
                <div className="flex gap-3">
                  {/* Botón Cancelar */}
                  <DialogClose asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 h-12 bg-gray-800 border-2 border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white font-bold text-sm rounded-xl transition-all duration-200"
                    >
                      <X className="w-4 h-4 mr-2" />
                      CANCELAR
                    </Button>
                  </DialogClose>

                  {/* Botón Guardar */}
                  <Button 
                    type="submit"
                    form="progress-form"
                    disabled={createProgresoMutation.isPending || updateProgresoMutation.isPending}
                    className="flex-[2] h-12 bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 hover:from-orange-600 hover:via-red-600 hover:to-pink-600 text-white font-black text-sm tracking-wider rounded-xl shadow-xl transform hover:scale-105 transition-all duration-200 border-2 border-white/20"
                  >
                    {(createProgresoMutation.isPending || updateProgresoMutation.isPending) ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        <span className="font-black tracking-wide">
                          {editingProgreso ? "ACTUALIZANDO..." : "GUARDANDO..."}
                        </span>
                      </>
                    ) : (
                      <>
                        <div className="w-5 h-5 bg-white/20 rounded-lg flex items-center justify-center mr-2">
                          <Save className="w-3 h-3" />
                        </div>
                        <span className="font-black tracking-wide">
                          {editingProgreso ? "ACTUALIZAR" : "GUARDAR"}
                        </span>
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Contenido scrolleable */}
              <div className="flex-1 overflow-y-auto" style={{ height: 'calc(100vh - 340px)' }}>
                <Form {...form}>
                  <form id="progress-form" onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-6">
                    {/* Sección: Peso (Requerido) */}
                    <div className="bg-gradient-to-br from-red-50 via-orange-50 to-red-100 rounded-2xl p-5 border-2 border-red-200 shadow-lg">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                          <Scale className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <span className="font-black text-red-900 text-lg tracking-tight">PESO CORPORAL</span>
                          <Badge className="bg-red-500 text-white text-xs font-bold ml-2 px-2 py-1">REQUERIDO</Badge>
                        </div>
                      </div>
                      <FormField
                        control={form.control}
                        name="peso"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.1"
                                placeholder="70.5"
                                className="text-xl font-black text-center h-14 bg-white border-2 border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200 rounded-xl shadow-inner"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-blue-600 text-center mt-1">Kilogramos (kg)</p>
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Sección: Composición Corporal */}
                    <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100 rounded-2xl p-5 border-2 border-blue-200 shadow-lg">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                          <Activity className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <span className="font-black text-blue-900 text-lg tracking-tight">COMPOSICIÓN CORPORAL</span>
                          <Badge variant="outline" className="text-xs font-bold ml-2 border-blue-400 text-blue-700">OPCIONAL</Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <FormField
                          control={form.control}
                          name="porcentajeGrasa"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium text-green-700">% Grasa</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="15.0"
                                  className="bg-white border-green-300 focus:border-green-500"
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
                              <FormLabel className="text-sm font-medium text-green-700">Masa Muscular</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="55.0"
                                  className="bg-white border-green-300 focus:border-green-500"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Sección: Medidas Corporales */}
                    <div className="bg-gradient-to-br from-purple-50 to-pink-100 rounded-xl p-4 border border-purple-200">
                      <div className="flex items-center gap-2 mb-3">
                        <Ruler className="w-5 h-5 text-purple-600" />
                        <span className="font-semibold text-purple-900">Medidas Corporales</span>
                        <Badge variant="outline" className="text-xs">Opcional</Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <FormField
                          control={form.control}
                          name="medidas.brazo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium text-purple-700">Brazo (cm)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="35.0"
                                  className="bg-white border-purple-300 focus:border-purple-500"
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
                              <FormLabel className="text-sm font-medium text-purple-700">Pecho (cm)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="100.0"
                                  className="bg-white border-purple-300 focus:border-purple-500"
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
                              <FormLabel className="text-sm font-medium text-purple-700">Cintura (cm)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="80.0"
                                  className="bg-white border-purple-300 focus:border-purple-500"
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
                              <FormLabel className="text-sm font-medium text-purple-700">Cadera (cm)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="95.0"
                                  className="bg-white border-purple-300 focus:border-purple-500"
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
                              <FormLabel className="text-sm font-medium text-purple-700">Muslo (cm)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="55.0"
                                  className="bg-white border-purple-300 focus:border-purple-500"
                                  {...field}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Sección: Notas */}
                    <div className="bg-gradient-to-br from-orange-50 to-amber-100 rounded-xl p-4 border border-orange-200">
                      <div className="flex items-center gap-2 mb-3">
                        <Edit className="w-5 h-5 text-orange-600" />
                        <span className="font-semibold text-orange-900">Notas y Observaciones</span>
                        <Badge variant="outline" className="text-xs">Opcional</Badge>
                      </div>
                      <FormField
                        control={form.control}
                        name="notas"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Textarea
                                placeholder="¿Cómo te sientes hoy? ¿Algún cambio en tu rutina o observación importante?"
                                className="min-h-[80px] bg-white border-orange-300 focus:border-orange-500 resize-none"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </form>
                </Form>
              </div>


            </DialogContent>
          </Dialog>
        </div>
      </div>

      <main className="px-4 py-6 -mt-4">

        {/* Estadísticas con diseño 2025 */}
        <div className="relative bg-gradient-to-br from-white to-gray-50 rounded-3xl p-6 mb-6 shadow-xl border border-gray-200/50 overflow-hidden">
          {/* Efectos sutiles */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-orange-500/5 to-transparent rounded-full blur-2xl"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-pink-500/5 to-transparent rounded-full blur-2xl"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="font-black text-gray-900 text-xl tracking-tight">ESTADÍSTICAS</h2>
                <div className="w-20 h-0.5 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full"></div>
              </div>
            </div>

            {estadisticas ? (
              <div className="grid grid-cols-2 gap-4">
                {/* Peso actual - Diseño moderno */}
                <div className="relative bg-gradient-to-br from-slate-900 to-gray-900 rounded-2xl p-5 border border-gray-800 shadow-xl overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-cyan-500/10"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-8 h-8 bg-blue-500/20 rounded-xl flex items-center justify-center">
                        <Scale className="w-4 h-4 text-blue-400" />
                      </div>
                      <span className="text-[9px] font-bold px-2 py-0.5 bg-blue-500/20 text-blue-300 rounded-md tracking-wider uppercase">
                        ACTUAL
                      </span>
                    </div>
                    <div className="text-2xl font-black text-white mb-1">{estadisticas.pesoActual}<span className="text-sm text-gray-400 ml-1">KG</span></div>
                    <div className="text-xs text-blue-400 font-medium tracking-wide">PESO CORPORAL</div>
                  </div>
                </div>

                {/* Cambio total - Diseño adaptativo */}
                <div className={`relative rounded-2xl p-5 border shadow-xl overflow-hidden ${
                  estadisticas.cambioTotal > 0 
                    ? 'bg-gradient-to-br from-red-900 to-orange-900 border-red-800' 
                    : estadisticas.cambioTotal < 0 
                      ? 'bg-gradient-to-br from-green-900 to-emerald-900 border-green-800' 
                      : 'bg-gradient-to-br from-gray-900 to-slate-900 border-gray-800'
                }`}>
                  <div className={`absolute inset-0 ${
                    estadisticas.cambioTotal > 0 
                      ? 'bg-gradient-to-r from-red-500/10 to-orange-500/10' 
                      : estadisticas.cambioTotal < 0 
                        ? 'bg-gradient-to-r from-green-500/10 to-emerald-500/10' 
                        : 'bg-gradient-to-r from-gray-500/10 to-slate-500/10'
                  }`}></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        estadisticas.cambioTotal > 0 
                          ? 'bg-red-500/20' 
                          : estadisticas.cambioTotal < 0 
                            ? 'bg-green-500/20' 
                            : 'bg-gray-500/20'
                      }`}>
                        {estadisticas.cambioTotal > 0 && <TrendingUp className="w-4 h-4 text-red-400" />}
                        {estadisticas.cambioTotal < 0 && <TrendingDown className="w-4 h-4 text-green-400" />}
                        {estadisticas.cambioTotal === 0 && <Target className="w-4 h-4 text-gray-400" />}
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider uppercase ${
                        estadisticas.cambioTotal > 0 
                          ? 'bg-red-500/20 text-red-300' 
                          : estadisticas.cambioTotal < 0 
                            ? 'bg-green-500/20 text-green-300' 
                            : 'bg-gray-500/20 text-gray-300'
                      }`}>
                        {estadisticas.cambioTotal > 0 ? 'GANANCIA' : estadisticas.cambioTotal < 0 ? 'PÉRDIDA' : 'ESTABLE'}
                      </span>
                    </div>
                    <div className="text-2xl font-black text-white mb-1">
                      {estadisticas.cambioTotal > 0 ? '+' : ''}{estadisticas.cambioTotal.toFixed(1)}<span className="text-sm text-gray-400 ml-1">KG</span>
                    </div>
                    <div className={`text-xs font-medium tracking-wide ${
                      estadisticas.cambioTotal > 0 
                        ? 'text-red-400' 
                        : estadisticas.cambioTotal < 0 
                          ? 'text-green-400' 
                          : 'text-gray-400'
                    }`}>
                      CAMBIO TOTAL
                    </div>
                  </div>
                </div>

                {/* Registros totales */}
                <div className="relative bg-gradient-to-br from-purple-900 to-indigo-900 rounded-2xl p-5 border border-purple-800 shadow-xl overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-indigo-500/10"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-8 h-8 bg-purple-500/20 rounded-xl flex items-center justify-center">
                        <Activity className="w-4 h-4 text-purple-400" />
                      </div>
                      <span className="text-[9px] font-bold px-2 py-0.5 bg-purple-500/20 text-purple-300 rounded-md tracking-wider uppercase">
                        TOTAL
                      </span>
                    </div>
                    <div className="text-2xl font-black text-white mb-1">{estadisticas.totalRegistros}</div>
                    <div className="text-xs text-purple-400 font-medium tracking-wide">REGISTROS</div>
                  </div>
                </div>

                {/* Días de seguimiento */}
                <div className="relative bg-gradient-to-br from-amber-900 to-orange-900 rounded-2xl p-5 border border-amber-800 shadow-xl overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-amber-500/10 to-orange-500/10"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-8 h-8 bg-amber-500/20 rounded-xl flex items-center justify-center">
                        <Clock className="w-4 h-4 text-amber-400" />
                      </div>
                      <span className="text-[9px] font-bold px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded-md tracking-wider uppercase">
                        PERÍODO
                      </span>
                    </div>
                    <div className="text-2xl font-black text-white mb-1">{estadisticas.diasSeguimiento}</div>
                    <div className="text-xs text-amber-400 font-medium tracking-wide">DÍAS ACTIVOS</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-gradient-to-r from-orange-500 to-pink-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <BarChart3 className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Inicia tu progreso</h3>
                <p className="text-gray-500 mb-6">Registra tu primera medición</p>
                <Button 
                  onClick={() => setDialogOpen(true)}
                  className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white shadow-lg shadow-orange-500/25 transform hover:scale-105 transition-all duration-300"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  CREAR REGISTRO
                </Button>
              </div>
            )}
          </div>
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
          
          // Banner para registros incompletos (solo si puede agregar nuevo registro)
          const incompleteRecords = progreso.filter(registro => 
            !registro.porcentajeGrasa && !registro.masaMuscular && 
            (!registro.medidas || Object.values(registro.medidas).every(v => !v)) && 
            !registro.notas
          );
          
          if (incompleteRecords.length > 0 && puedeAgregarNuevoRegistro()) {
            return (
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-amber-600 text-sm">💡</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-amber-900 mb-1">
                      Mejora tus estadísticas de progreso
                    </h3>
                    <p className="text-sm text-amber-700 mb-3">
                      Tienes {incompleteRecords.length} registro{incompleteRecords.length > 1 ? 's' : ''} con datos básicos. 
                      Completa información adicional como composición corporal y medidas para análisis más precisos.
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded-full">
                        📊 Mejor seguimiento
                      </span>
                      <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded-full">
                        📈 Estadísticas detalladas
                      </span>
                      <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded-full">
                        🎯 Análisis completo
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          }
          return null;
        })()}

        {/* Contenido principal con diseño moderno 2025 */}
        <div className="relative bg-gradient-to-br from-white to-gray-50 rounded-3xl shadow-2xl border border-gray-200/50 overflow-hidden">
          {/* Efectos de luz */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 via-pink-500 to-purple-500"></div>
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-orange-500/5 to-transparent rounded-full blur-xl"></div>
          
          <Tabs defaultValue="historial" className="h-full relative z-10">
            <div className="border-b border-gray-200/50 px-6 py-5 bg-white/80 backdrop-blur-sm">
              <TabsList className="grid w-full grid-cols-2 bg-gray-100/80 p-1.5 rounded-2xl shadow-inner">
                <TabsTrigger 
                  value="historial" 
                  className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:shadow-orange-500/10 transition-all duration-300 rounded-xl font-semibold"
                >
                  <Calendar className="w-4 h-4" />
                  HISTORIAL
                </TabsTrigger>
                <TabsTrigger 
                  value="grafica" 
                  className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:shadow-orange-500/10 transition-all duration-300 rounded-xl font-semibold"
                >
                  <BarChart3 className="w-4 h-4" />
                  GRÁFICA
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

            {/* Historial con diseño 2025 profesional */}
            <TabsContent value="historial" className="p-0 m-0">
              {progreso.length > 0 ? (
                <div className="h-[500px] overflow-y-auto px-6 py-4 space-y-4 scrollbar-thin scrollbar-thumb-orange-300 scrollbar-track-gray-100">
                  {progreso
                    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                    .map((registro, index) => (
                      <div key={index} className="relative bg-gradient-to-br from-slate-900 to-gray-900 rounded-2xl border border-gray-800 shadow-xl hover:shadow-2xl hover:shadow-orange-500/10 transition-all duration-300 overflow-hidden group">
                        {/* Efectos de luz superior */}
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 via-pink-500 to-purple-500"></div>
                        <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-orange-500/10 to-transparent rounded-full blur-xl group-hover:from-orange-500/20 transition-all duration-300"></div>
                        
                        {/* Header con diseño moderno */}
                        <div className="relative bg-gradient-to-r from-slate-800/80 to-gray-800/80 text-white px-5 py-4 backdrop-blur-sm">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                                <span className="text-sm font-black">{index + 1}</span>
                              </div>
                              <div>
                                {(() => {
                                  // Verificar si el registro está incompleto
                                  const isIncomplete = !registro.porcentajeGrasa && !registro.masaMuscular && 
                                                      (!registro.medidas || Object.values(registro.medidas).every(v => !v)) && 
                                                      !registro.notas;
                                  if (isIncomplete) {
                                    return (
                                      <div className="mb-1">
                                        <span className="inline-block bg-amber-400 text-amber-900 text-[9px] font-bold px-1.5 py-0.5 rounded-md tracking-wider uppercase">
                                          INCOMPLETO
                                        </span>
                                      </div>
                                    );
                                  }
                                  return (
                                    <div className="mb-1">
                                      <span className="inline-block bg-emerald-400 text-emerald-900 text-[9px] font-bold px-1.5 py-0.5 rounded-md tracking-wider uppercase">
                                        COMPLETO
                                      </span>
                                    </div>
                                  );
                                })()}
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
