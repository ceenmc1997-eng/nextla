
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
  Camera,
  Upload,
  Image,
  AlertTriangle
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
  fotos?: string[] | null;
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
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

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

  // Funciones para manejar archivos
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    // Validar que no se excedan 5 archivos
    if (selectedFiles.length + files.length > 5) {
      toast({
        title: "Máximo 5 fotos",
        description: "Solo puedes subir máximo 5 fotos por registro",
        variant: "destructive"
      });
      return;
    }
    
    // Validar que sean imágenes
    const validFiles = files.filter(file => {
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Archivo no válido",
          description: `${file.name} no es una imagen válida`,
          variant: "destructive"
        });
        return false;
      }
      
      // Validar tamaño (máximo 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "Archivo muy grande",
          description: `${file.name} es demasiado grande (máximo 5MB)`,
          variant: "destructive"
        });
        return false;
      }
      
      return true;
    });
    
    if (validFiles.length > 0) {
      setSelectedFiles(prev => [...prev, ...validFiles]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearAllFiles = () => {
    setSelectedFiles([]);
    setFileInputKey(prev => prev + 1);
  };

  const onSubmit = async (data: ProgresoForm) => {
    console.log("=== INICIANDO ENVÍO DE PROGRESO ===");
    console.log("Datos del formulario:", data);
    console.log("Archivos seleccionados:", selectedFiles.length);
    
    // Preparar FormData para envío con archivos
    const formData = new FormData();
    
    // Agregar datos del formulario
    formData.append('peso', data.peso);
    if (data.porcentajeGrasa) formData.append('porcentajeGrasa', data.porcentajeGrasa);
    if (data.masaMuscular) formData.append('masaMuscular', data.masaMuscular);
    if (data.notas) formData.append('notas', data.notas);
    
    // Agregar medidas como JSON
    if (data.medidas) {
      formData.append('medidas', JSON.stringify(data.medidas));
    }
    
    // Agregar fotos
    selectedFiles.forEach((file, index) => {
      formData.append('fotos', file);
      console.log(`Foto ${index + 1}:`, file.name, `(${file.size} bytes)`);
    });
    
    try {
      if (editingProgreso) {
        // Para edición, usar PATCH con FormData
        const response = await fetch(`/api/progreso/${editingProgreso.id}`, {
          method: 'PATCH',
          credentials: 'include',
          body: formData
        });
        
        if (!response.ok) {
          throw new Error('Error al actualizar el progreso');
        }
        
        const result = await response.json();
        console.log("Progreso actualizado:", result);
        
        // Invalidar caché y forzar refetch
        await queryClient.invalidateQueries({ queryKey: [`/api/progreso/${user?.id}`] });
        await queryClient.invalidateQueries({ queryKey: ["/api/dashboard/user-stats", user?.id] });
        // Forzar refetch inmediato
        await queryClient.refetchQueries({ queryKey: [`/api/progreso/${user?.id}`] });
        toast({ 
          title: "Progreso actualizado", 
          description: "Tu registro ha sido actualizado correctamente" 
        });
        setDialogOpen(false);
        setSelectedFiles([]);
        setFileInputKey(prev => prev + 1);
        setEditingProgreso(null);
        
      } else {
        // Para creación, usar POST con FormData
        const response = await fetch('/api/progreso', {
          method: 'POST',
          credentials: 'include',
          body: formData
        });
        
        if (!response.ok) {
          throw new Error('Error al crear el progreso');
        }
        
        const result = await response.json();
        console.log("Progreso creado:", result);
        
        // Invalidar caché y forzar refetch
        await queryClient.invalidateQueries({ queryKey: [`/api/progreso/${user?.id}`] });
        await queryClient.invalidateQueries({ queryKey: ["/api/dashboard/user-stats", user?.id] });
        // Forzar refetch inmediato
        await queryClient.refetchQueries({ queryKey: [`/api/progreso/${user?.id}`] });
        toast({ 
          title: "Progreso registrado", 
          description: "Tu registro ha sido guardado correctamente" 
        });
        setDialogOpen(false);
        setSelectedFiles([]);
        setFileInputKey(prev => prev + 1);
        form.reset();
      }
    } catch (error) {
      console.error("Error al enviar progreso:", error);
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Error al procesar el registro", 
        variant: "destructive" 
      });
    }
  };

  // Función para editar progreso
  const handleEdit = (record: ProgresoData) => {
    setEditingProgreso(record);
    
    // Limpiar archivos seleccionados
    setSelectedFiles([]);
    setFileInputKey(prev => prev + 1);
    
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
    
    // Abrir modal primero
    setDialogOpen(true);
    
    // Usar setTimeout para asegurar que el formulario se ha renderizado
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
                  setSelectedFiles([]);
                  setFileInputKey(prev => prev + 1);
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

                    {/* Fotos de Progreso */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
                          <Camera className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 text-lg">Fotos de Progreso</h3>
                          <p className="text-gray-500 text-sm">Máximo 5 fotos (frente, perfil, espalda)</p>
                        </div>
                        <Badge variant="outline" className="border-gray-300 text-gray-600">
                          Opcional
                        </Badge>
                      </div>

                      {/* Alerta informativa */}
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                        <div className="flex items-start gap-3">
                          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                            <Camera className="w-3 h-3 text-white" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium text-blue-900 mb-1">Fotos recomendadas para seguimiento 360°</h4>
                            <p className="text-blue-700 text-sm">
                              Para un mejor seguimiento de tu progreso, te recomendamos tomar fotos de:
                            </p>
                            <ul className="text-blue-700 text-sm mt-2 space-y-1">
                              <li>• <strong>Frente:</strong> Pose frontal con brazos a los costados</li>
                              <li>• <strong>Perfil:</strong> Vista lateral (izquierda o derecha)</li>
                              <li>• <strong>Espalda:</strong> Vista posterior completa</li>
                            </ul>
                          </div>
                        </div>
                      </div>

                      {/* Fotos existentes (modo edición) */}
                      {editingProgreso && editingProgreso.fotos && editingProgreso.fotos.length > 0 && (
                        <div className="mb-4">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-sm font-medium text-gray-700">Fotos actuales</span>
                            <Badge variant="outline" className="text-xs">
                              {editingProgreso.fotos.length} foto{editingProgreso.fotos.length > 1 ? 's' : ''}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {editingProgreso.fotos.map((foto: string, index: number) => (
                              <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-gray-300 shadow-sm">
                                <img 
                                  src={foto} 
                                  alt={`Foto actual ${index + 1}`}
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                                  <div className="w-8 h-8 bg-white bg-opacity-0 hover:bg-opacity-90 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer"
                                    onClick={() => {
                                      // Abrir modal de fullscreen
                                      const modal = document.createElement('div');
                                      modal.className = 'fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50';
                                      modal.innerHTML = `
                                        <div class="relative max-w-4xl max-h-4xl w-full h-full flex items-center justify-center p-4">
                                          <img src="${foto}" alt="Foto progreso" class="max-w-full max-h-full object-contain rounded-lg">
                                          <button class="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full p-2 hover:bg-opacity-75 transition-all">
                                            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                                            </svg>
                                          </button>
                                        </div>
                                      `;
                                      document.body.appendChild(modal);
                                      
                                      // Cerrar modal
                                      const closeModal = () => {
                                        document.body.removeChild(modal);
                                      };
                                      
                                      modal.addEventListener('click', closeModal);
                                      modal.querySelector('button')?.addEventListener('click', closeModal);
                                      
                                      // Cerrar con escape
                                      const handleEscape = (e: KeyboardEvent) => {
                                        if (e.key === 'Escape') {
                                          closeModal();
                                          document.removeEventListener('keydown', handleEscape);
                                        }
                                      };
                                      document.addEventListener('keydown', handleEscape);
                                    }}
                                  >
                                    <svg className="w-4 h-4 text-gray-600 opacity-0 hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path>
                                    </svg>
                                  </div>
                                </div>
                                <div className="absolute bottom-1 left-1 right-1 bg-black bg-opacity-60 text-white text-xs p-1 rounded text-center">
                                  Actual {index + 1}
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                            <div className="flex items-start gap-2">
                              <svg className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                              </svg>
                              <div className="flex-1">
                                <p className="text-xs text-amber-700 font-medium mb-1">Reemplazar fotos</p>
                                <p className="text-xs text-amber-600">Si seleccionas nuevas fotos, reemplazarán completamente las actuales.</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Selector de archivos */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <input
                            key={fileInputKey}
                            type="file"
                            id="photo-upload"
                            accept="image/*"
                            multiple
                            onChange={handleFileSelect}
                            className="hidden"
                          />
                          <label
                            htmlFor="photo-upload"
                            className="flex-1 h-12 bg-gray-50 border-2 border-dashed border-gray-300 hover:border-green-400 hover:bg-green-50 rounded-xl flex items-center justify-center cursor-pointer transition-all duration-200 group"
                          >
                            <Upload className="w-5 h-5 text-gray-400 group-hover:text-green-500 mr-2" />
                            <span className="text-gray-600 group-hover:text-green-600 font-medium">
                              {editingProgreso ? "Seleccionar nuevas fotos" : "Seleccionar fotos"}
                            </span>
                          </label>
                          {selectedFiles.length > 0 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={clearAllFiles}
                              className="h-12 px-4 border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <X className="w-4 h-4 mr-2" />
                              Limpiar
                            </Button>
                          )}
                        </div>

                        {/* Contador de archivos */}
                        <div className="flex items-center justify-between text-sm text-gray-500">
                          <span>{selectedFiles.length}/5 fotos seleccionadas</span>
                          <span>Máximo 5MB por foto</span>
                        </div>

                        {/* Preview de fotos seleccionadas */}
                        {selectedFiles.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {selectedFiles.map((file, index) => (
                              <div key={index} className="relative group">
                                <div className="aspect-square bg-gray-100 rounded-xl overflow-hidden border border-gray-200">
                                  <img
                                    src={URL.createObjectURL(file)}
                                    alt={`Preview ${index + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => removeFile(index)}
                                  className="absolute -top-2 -right-2 h-6 w-6 p-0 rounded-full shadow-lg"
                                >
                                  <X className="w-3 h-3" />
                                </Button>
                                <div className="absolute bottom-2 left-2 right-2 bg-black/60 text-white text-xs p-1 rounded text-center truncate">
                                  {file.name}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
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
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 mb-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                <Scale className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-blue-900 text-base mb-1">
                  ¡Registra tu primer progreso!
                </h3>
                <p className="text-blue-700 text-sm mb-3">
                  Comienza a visualizar tu evolución física con datos precisos.
                </p>
                <Button
                  onClick={() => setDialogOpen(true)}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium px-4 py-2 rounded-lg text-sm"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Registrar Progreso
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
                                      <p className="text-xs text-amber-700 leading-relaxed">
                                        Agrega tu composición corporal, medidas o notas para generar estadísticas detalladas y seguimiento profesional de tu progreso.
                                      </p>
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

                          {/* Fotos de progreso */}
                          {registro.fotos && registro.fotos.length > 0 && (
                            <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-lg p-3 border border-emerald-200">
                              <div className="flex items-center gap-2 mb-3">
                                <Camera className="w-4 h-4 text-emerald-600" />
                                <span className="text-sm font-medium text-emerald-700">Fotos de progreso ({registro.fotos.length})</span>
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {registro.fotos.map((foto: string, index: number) => (
                                  <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-emerald-300 shadow-sm group">
                                    <img 
                                      src={foto} 
                                      alt={`Foto progreso ${index + 1}`}
                                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-200 cursor-pointer"
                                      onClick={() => {
                                        // Abrir modal de fullscreen
                                        const modal = document.createElement('div');
                                        modal.className = 'fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50';
                                        modal.innerHTML = `
                                          <div class="relative max-w-4xl max-h-4xl w-full h-full flex items-center justify-center p-4">
                                            <img src="${foto}" alt="Foto progreso" class="max-w-full max-h-full object-contain rounded-lg">
                                            <button class="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full p-2 hover:bg-opacity-75 transition-all">
                                              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                                              </svg>
                                            </button>
                                          </div>
                                        `;
                                        document.body.appendChild(modal);
                                        
                                        // Cerrar modal
                                        const closeModal = () => {
                                          document.body.removeChild(modal);
                                        };
                                        
                                        modal.addEventListener('click', closeModal);
                                        modal.querySelector('button')?.addEventListener('click', closeModal);
                                        
                                        // Cerrar con escape
                                        const handleEscape = (e: KeyboardEvent) => {
                                          if (e.key === 'Escape') {
                                            closeModal();
                                            document.removeEventListener('keydown', handleEscape);
                                          }
                                        };
                                        document.addEventListener('keydown', handleEscape);
                                      }}
                                    />
                                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                                      <div className="w-8 h-8 bg-white bg-opacity-0 group-hover:bg-opacity-90 rounded-full flex items-center justify-center transition-all duration-200">
                                        <svg className="w-4 h-4 text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path>
                                        </svg>
                                      </div>
                                    </div>
                                  </div>
                                ))}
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
