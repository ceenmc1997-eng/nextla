import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { ExerciseModal } from "@/components/ExerciseModal";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Plus, 
  Search, 
  Users,
  Eye,
  Edit,
  Trash2,
  Dumbbell,
  Clock,
  Target,
  Calendar,
  Activity,
  TrendingUp,
  CheckCircle,
  BookOpen,
  Zap,
  UserCheck,
  X,
  ArrowLeft,
  ArrowRight,
  FileText,
  ListChecks,
  Camera,
  Save
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

// Esquemas de validación
const ejercicioSchema = z.object({
  nombre: z.string()
    .min(3, "El nombre debe tener al menos 3 caracteres")
    .max(100, "El nombre no puede exceder 100 caracteres")
    .refine(val => val.trim().length > 0, "El nombre es requerido"),
  descripcion: z.string()
    .max(500, "La descripción no puede exceder 500 caracteres")
    .optional(),
  categoria: z.enum([
    "pecho", "espalda", "hombros", "biceps", "triceps", 
    "antebrazos", "abdomen", "oblicuos", "zona_lumbar", 
    "gluteos", "cuadriceps", "isquiotibiales", "pantorrillas"
  ], {
    errorMap: () => ({ message: "Debe seleccionar una categoría válida" })
  }),
  tipoEjercicio: z.enum(["fuerza"], {
    errorMap: () => ({ message: "Debe ser ejercicio de fuerza" })
  }),
  instrucciones: z.string()
    .min(10, "Las instrucciones deben tener al menos 10 caracteres")
    .max(2000, "Las instrucciones no pueden exceder 2000 caracteres"),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"], {
    errorMap: () => ({ message: "Debe seleccionar un nivel de dificultad válido" })
  }),
  videoUrl: z.string().optional().nullable(),
  imagenUrl: z.string().optional().nullable()
});

const rutinaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  objetivo: z.enum(["fuerza", "hipertrofia", "resistencia", "perdida_peso", "general"]),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  duracionSemanas: z.number().min(1).max(52),
  duracionDias: z.number().refine((val) => val === 15 || val === 30, {
    message: "La duración debe ser 15 o 30 días"
  }),
  diasPorSemana: z.number().min(1).max(7),
  tiempoEstimado: z.number().optional(),
  equipoNecesario: z.array(z.string()).default([]),
  notasAdicionales: z.string().optional(),
  ejercicios: z.array(z.object({
    ejercicioId: z.number(),
    dia: z.number().min(1).max(30),
    orden: z.number().min(1),
    series: z.number().min(1),
    repeticiones: z.string(),
    peso: z.string().optional(),
    descanso: z.number().optional(),
    notas: z.string().optional(),
    tiempoEjecucion: z.number().optional()
  })).default([])
});

type EjercicioForm = z.infer<typeof ejercicioSchema>;
type RutinaForm = z.infer<typeof rutinaSchema>;

export default function TrainerRoutines() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados
  const [activeTab, setActiveTab] = useState<'exercises' | 'routines' | 'assignments'>('exercises');
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [showRoutineDialog, setShowRoutineDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<any>(null);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [editingExercise, setEditingExercise] = useState<any>(null);
  const [editingRoutine, setEditingRoutine] = useState<any>(null);
  const [currentExerciseStep, setCurrentExerciseStep] = useState(1);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: ejercicios = [], isLoading: ejerciciosLoading } = useQuery({
    queryKey: ["/api/ejercicios"],
    enabled: !!user,
    retry: 1,
    refetchOnWindowFocus: false
  });

  const { data: rutinas = [], isLoading: rutinasLoading } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user,
    retry: 1,
    refetchOnWindowFocus: false
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user,
    retry: 1,
    refetchOnWindowFocus: false
  });

  const { data: asignaciones = [] } = useQuery({
    queryKey: ["/api/rutinas/asignaciones"],
    enabled: !!user,
    retry: 1,
    refetchOnWindowFocus: false,
    onError: (error) => {
      console.warn("Error loading rutinas asignaciones:", error);
    }
  });

  // Forms
  const ejercicioForm = useForm<EjercicioForm>({
    resolver: zodResolver(ejercicioSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      categoria: "pecho",
      tipoEjercicio: "fuerza",
      instrucciones: "",
      nivelDificultad: "principiante",
      videoUrl: "",
      imagenUrl: ""
    }
  });

  const rutinaForm = useForm<RutinaForm>({
    resolver: zodResolver(rutinaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivo: "general",
      nivelDificultad: "principiante",
      duracionSemanas: 4,
      duracionDias: 15,
      diasPorSemana: 3,
      tiempoEstimado: 60,
      equipoNecesario: [],
      notasAdicionales: "",
      ejercicios: []
    }
  });

  // Mutations
  const createEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm) => {
      console.log("Enviando datos del ejercicio:", data);

      // Validaciones adicionales del lado cliente
      if (!data.nombre || data.nombre.trim().length < 3) {
        throw new Error("El nombre debe tener al menos 3 caracteres");
      }

      if (!data.categoria) {
        throw new Error("Debe seleccionar una categoría");
      }

      if (!data.instrucciones || data.instrucciones.trim().length < 10) {
        throw new Error("Las instrucciones deben tener al menos 10 caracteres");
      }

      const response = await apiRequest("/api/ejercicios", {
        method: "POST",
        body: JSON.stringify(data)
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowExerciseDialog(false);
      ejercicioForm.reset();
      setEditingExercise(null);
      setCurrentExerciseStep(1);
      toast({ title: "✅ Ejercicio creado exitosamente" });
    },
    onError: (error: any) => {
      console.error("Error creando ejercicio:", error);
      toast({ 
        title: "❌ Error al crear ejercicio", 
        description: error.message || "No se pudo crear el ejercicio",
        variant: "destructive" 
      });
    }
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: EjercicioForm }) => {
      console.log("Actualizando ejercicio:", id, data);
      const response = await apiRequest(`/api/ejercicios/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowExerciseDialog(false);
      ejercicioForm.reset();
      setEditingExercise(null);
      setCurrentExerciseStep(1);
      toast({ title: "✅ Ejercicio actualizado exitosamente" });
    },
    onError: (error: any) => {
      console.error("Error actualizando ejercicio:", error);
      toast({ 
        title: "❌ Error al actualizar ejercicio", 
        description: error.message || "No se pudo actualizar el ejercicio",
        variant: "destructive" 
      });
    }
  });

  const deleteEjercicioMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest(`/api/ejercicios/${id}`, {
        method: "DELETE"
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "✅ Ejercicio eliminado exitosamente" });
    }
  });

  const createRutinaMutation = useMutation({
    mutationFn: async (data: RutinaForm) => {
      const response = await apiRequest("/api/rutinas", {
        method: "POST",
        body: JSON.stringify(data)
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setShowRoutineDialog(false);
      rutinaForm.reset();
      setEditingRoutine(null);
      toast({ title: "✅ Rutina creada exitosamente" });
    }
  });

  const updateRutinaMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: RutinaForm }) => {
      const response = await apiRequest(`/api/rutinas/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setShowRoutineDialog(false);
      rutinaForm.reset();
      setEditingRoutine(null);
      toast({ title: "✅ Rutina actualizada exitosamente" });
    }
  });

  const deleteRutinaMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest(`/api/rutinas/${id}`, {
        method: "DELETE"
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      toast({ title: "✅ Rutina eliminada exitosamente" });
    }
  });

  const assignRoutineMutation = useMutation({
    mutationFn: async ({ rutinaId, usuarioIds }: { rutinaId: number; usuarioIds: number[] }) => {
      const promises = usuarioIds.map(usuarioId =>
        apiRequest("/api/rutinas/asignar", {
          method: "POST",
          body: JSON.stringify({
            usuarioId,
            rutinaId,
            entrenadorId: user.id
          })
        })
      );
      return Promise.all(promises);
    },
    onSuccess: (_, { usuarioIds }) => {
      toast({
        title: "Rutina asignada",
        description: `Rutina asignada exitosamente a ${usuarioIds.length} usuario(s)`
      });
      setSelectedUsers([]);
      setShowAssignDialog(false);
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas/asignaciones"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo asignar la rutina",
        variant: "destructive"
      });
    }
  });

  // Filtrar ejercicios
  const ejerciciosFiltrados = ejercicios.filter((ejercicio: any) => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || ejercicio.categoria === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Filtrar usuarios (solo mostrar usuarios, no entrenadores)
  const usuariosFiltrados = usuarios.filter((usuario: any) => usuario.rol !== "entrenador");

  // Estadísticas
  const stats = {
    totalEjercicios: ejercicios.length,
    totalRutinas: rutinas.length,
    rutinasAsignadas: asignaciones.filter((a: any) => a.activa).length,
    usuariosConRutinas: new Set(asignaciones.filter((a: any) => a.activa).map((a: any) => a.usuarioId)).size
  };

  const handleEditExercise = (ejercicio: any) => {
    console.log("Editando ejercicio:", ejercicio);
    setEditingExercise(ejercicio);

    // Reset form with exercise data
    setTimeout(() => {
      ejercicioForm.reset({
        nombre: ejercicio.nombre || "",
        descripcion: ejercicio.descripcion || "",
        categoria: ejercicio.categoria,
        tipoEjercicio: "fuerza",
        instrucciones: ejercicio.instrucciones || "",
        nivelDificultad: ejercicio.nivelDificultad,
        videoUrl: ejercicio.videoUrl || "",
        imagenUrl: ejercicio.imagenUrl || ""
      });
    }, 100);

    setShowExerciseDialog(true);
  };

  const handleNewExercise = () => {
    console.log("🆕 CREATING NEW EXERCISE - Opening dialog");
    setEditingExercise(null);
    setCurrentExerciseStep(1);

    // Reset form with default values
    setTimeout(() => {
      ejercicioForm.reset({
        nombre: "",
        descripcion: "",
        categoria: "pecho",
        tipoEjercicio: "fuerza",
        instrucciones: "",
        nivelDificultad: "principiante",
        videoUrl: "",
        imagenUrl: ""
      });
      console.log("🆕 FORM RESET - Default values set, step reset to 1");
    }, 100);

    setShowExerciseDialog(true);
  };

  const handleEditRoutine = (rutina: any) => {
    setEditingRoutine(rutina);
    rutinaForm.reset({
      nombre: rutina.nombre,
      descripcion: rutina.descripcion || "",
      objetivo: rutina.objetivo,
      nivelDificultad: rutina.nivelDificultad,
      duracionSemanas: rutina.duracionSemanas,
      duracionDias: rutina.duracionDias || 15,
      diasPorSemana: rutina.diasPorSemana,
      tiempoEstimado: rutina.tiempoEstimado || 60,
      equipoNecesario: rutina.equipoNecesario || [],
      notasAdicionales: rutina.notasAdicionales || "",
      ejercicios: rutina.ejercicios || []
    });
    setShowRoutineDialog(true);
  };

  const handleUserSelect = (userId: number) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === usuariosFiltrados.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(usuariosFiltrados.map(u => u.id));
    }
  };

  const handleAssignContent = (rutinaId: number) => {
    assignRoutineMutation.mutate({ rutinaId, usuarioIds: selectedUsers });
  };

  // Función para subir archivos de ejercicios
  const uploadFile = async (file: File, field: any) => {
    try {
      // Validaciones de tipo de archivo
      const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      const allowedVideoTypes = ['video/mp4', 'video/mov', 'video/avi', 'video/webm', 'video/quicktime'];

      const isImage = allowedImageTypes.includes(file.type);
      const isVideo = allowedVideoTypes.includes(file.type);

      if (!isImage && !isVideo) {
        toast({
          title: "❌ Tipo de archivo no válido",
          description: "Solo se permiten imágenes (JPG, PNG, WebP) o videos (MP4, MOV, WebM)",
          variant: "destructive"
        });
        return;
      }

      // Validaciones de tamaño
      const maxImageSize = 10 * 1024 * 1024; // 10MB para imágenes
      const maxVideoSize = 50 * 1024 * 1024; // 50MB para videos
      const maxSize = isVideo ? maxVideoSize : maxImageSize;

      if (file.size > maxSize) {
        const maxSizeText = isVideo ? "50MB" : "10MB";
        toast({
          title: "❌ Archivo muy grande",
          description: `El archivo debe ser menor a ${maxSizeText}`,
          variant: "destructive"
        });
        return;
      }

      // Validación de duración para videos (ya se hace en el onChange, pero por seguridad)
      if (isVideo) {
        const video = document.createElement('video');
        video.preload = 'metadata';

        const validateDuration = new Promise<boolean>((resolve) => {
          video.onloadedmetadata = () => {
            resolve(video.duration <= 45);
          };
          video.onerror = () => resolve(false);
        });

        video.src = URL.createObjectURL(file);
        const isDurationValid = await validateDuration;
        URL.revokeObjectURL(video.src);

        if (!isDurationValid) {
          toast({
            title: "❌ Video muy largo",
            description: "El video debe durar máximo 45 segundos para optimizar la experiencia",
            variant: "destructive"
          });
          return;
        }
      }

      // Mostrar toast de progreso
      toast({
        title: "📤 Subiendo archivo...",
        description: `Cargando ${file.name} (${Math.round(file.size / 1024)}KB)`,
      });

      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', 'exercise-media');

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Error ${response.status}: No se pudo subir el archivo`);
      }

      const data = await response.json();

      if (!data.url) {
        throw new Error('El servidor no devolvió una URL válida para el archivo');
      }

      // Actualizar el campo del formulario
      field.onChange(data.url);

      // Limpiar el otro campo (si había una imagen y se sube video, o viceversa)
      if (isImage && ejercicioForm.getValues("videoUrl")) {
        ejercicioForm.setValue("videoUrl", "");
      } else if (isVideo && ejercicioForm.getValues("imagenUrl")) {
        ejercicioForm.setValue("imagenUrl", "");
      }

      toast({
        title: "✅ Archivo subido exitosamente",
        description: `${file.name} se ha cargado correctamente y está listo para usar`
      });

      console.log('Archivo subido exitosamente:', {
        originalName: file.name,
        size: file.size,
        type: file.type,
        url: data.url,
        isVideo: isVideo,
        isImage: isImage
      });

    } catch (error) {
      console.error('Error uploading file:', error);

      // Limpiar el campo si hubo error
      field.onChange('');

      toast({
        title: "❌ Error al subir archivo",
        description: error instanceof Error ? error.message : "No se pudo cargar el archivo. Verifica tu conexión e inténtalo de nuevo.",
        variant: "destructive"
      });
    }
  };

  if (ejerciciosLoading || rutinasLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 p-4">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-muted-foreground">Cargando entrenamientos...</p>
            </div>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/trainer/routines" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 via-purple-500 to-blue-600 rounded-3xl p-4 sm:p-6 text-white shadow-lg mx-4 mt-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                <Dumbbell className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold">Gestión de Entrenamientos</h1>
                <p className="text-white/90 text-sm">Ejercicios, rutinas y asignaciones</p>
              </div>
            </div>
          </div>

          {/* Estadísticas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.totalEjercicios}</div>
              <div className="text-white/80 text-xs">Ejercicios</div>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.totalRutinas}</div>
              <div className="text-white/80 text-xs">Rutinas</div>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.rutinasAsignadas}</div>
              <div className="text-white/80 text-xs">Asignadas</div>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.usuariosConRutinas}</div>
              <div className="text-white/80 text-xs">Usuarios</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="p-4">
          <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="exercises">Ejercicios</TabsTrigger>
              <TabsTrigger value="routines">Rutinas</TabsTrigger>
              <TabsTrigger value="assignments">Asignaciones</TabsTrigger>
            </TabsList>

            {/* Tab de Ejercicios */}
            <TabsContent value="exercises" className="space-y-6">
              {/* Header de la sección con estadísticas rápidas */}
              <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg">
                      <Dumbbell className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Biblioteca de Ejercicios</h3>
                      <p className="text-sm text-gray-600">Gestiona tu colección personalizada</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-600">{ejercicios.length}</div>
                    <div className="text-xs text-gray-500">ejercicios</div>
                  </div>
                </div>

                {/* Filtros deslizables por categoría */}
                <div className="overflow-x-auto scrollbar-hide">
                  <div className="flex gap-3 pb-2 min-w-max">
                    <button
                      onClick={() => setCategoryFilter("all")}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                        categoryFilter === "all" 
                          ? "bg-blue-600 text-white shadow-lg transform scale-105" 
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        categoryFilter === "all" ? "bg-white/20" : "bg-gray-300"
                      }`}>
                        T
                      </div>
                      Todos ({ejercicios.length})
                    </button>
                    {[
                      { key: "pecho", label: "Pecho", initial: "P" },
                      { key: "espalda", label: "Espalda", initial: "E" },
                      { key: "hombros", label: "Hombros", initial: "H" },
                      { key: "biceps", label: "Bíceps", initial: "B" },
                      { key: "triceps", label: "Tríceps", initial: "T" },
                      { key: "antebrazos", label: "Antebrazos", initial: "A" },
                      { key: "abdomen", label: "Abdomen", initial: "Ab" },
                      { key: "oblicuos", label: "Oblicuos", initial: "O" },
                      { key: "zona_lumbar", label: "Lumbar", initial: "L" },
                      { key: "gluteos", label: "Glúteos", initial: "G" },
                      { key: "cuadriceps", label: "Cuádriceps", initial: "C" },
                      { key: "isquiotibiales", label: "Isquios", initial: "I" },
                      { key: "pantorrillas", label: "Pantorrillas", initial: "P" }
                    ].map(({ key, label, initial }) => {
                      const count = ejercicios.filter((e: any) => e.categoria === key).length;
                      if (count === 0) return null;
                      return (
                        <button
                          key={key}
                          onClick={() => setCategoryFilter(key)}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                            categoryFilter === key 
                              ? "bg-blue-600 text-white shadow-lg transform scale-105" 
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                        >
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            categoryFilter === key ? "bg-white/20 text-white" : "bg-gray-300 text-gray-600"
                          }`}>
                            {initial}
                          </div>
                          {label} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Barra de búsqueda y filtros avanzados */}
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <Input
                    placeholder="Buscar ejercicios por nombre, músculo o tipo..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-12 h-12 bg-white border-gray-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-xl shadow-sm"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button 
                    onClick={handleNewExercise}
                    className="h-12 px-6 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 rounded-xl font-medium shadow-lg"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Nuevo Ejercicio
                  </Button>
                </div>
              </div>

              {/* Resultados de búsqueda */}
              {searchTerm && (
                <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
                  <div className="flex items-center gap-2 text-blue-700">
                    <Search className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      {ejerciciosFiltrados.length} resultado{ejerciciosFiltrados.length !== 1 ? 's' : ''} para "{searchTerm}"
                    </span>
                  </div>
                </div>
              )}

              {/* Lista de ejercicios mejorada */}
              {ejerciciosFiltrados.length > 0 ? (
                <div className="space-y-3">
                  {ejerciciosFiltrados.map((ejercicio: any) => (
                    <Card key={ejercicio.id} className="hover:shadow-md transition-all duration-200 border border-gray-200 bg-white rounded-xl overflow-hidden">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-start gap-3 mb-3">
                              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Dumbbell className="w-5 h-5 text-white" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h3 className="font-semibold text-gray-900 text-base leading-tight mb-2 line-clamp-2">
                                  {ejercicio.nombre}
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                  <Badge variant="outline" className="capitalize text-xs font-medium border-gray-300 text-gray-700">
                                    {ejercicio.categoria?.replace('_', ' ')}
                                  </Badge>
                                  <Badge 
                                    variant="secondary" 
                                    className={`capitalize text-xs font-medium ${
                                      ejercicio.nivelDificultad === 'principiante' ? 'bg-green-100 text-green-700' :
                                      ejercicio.nivelDificultad === 'intermedio' ? 'bg-yellow-100 text-yellow-700' :
                                      'bg-red-100 text-red-700'
                                    }`}
                                  >
                                    {ejercicio.nivelDificultad}
                                  </Badge>
                                  <Badge variant="outline" className="capitalize text-xs font-medium border-blue-200 text-blue-700">
                                    {ejercicio.tipoEjercicio}
                                  </Badge>
                                </div>
                              </div>
                            </div>

                            {ejercicio.descripcion && (
                              <p className="text-sm text-gray-600 mb-3 line-clamp-2 leading-relaxed">
                                {ejercicio.descripcion}
                              </p>
                            )}

                            {/* Información adicional compacta */}
                            <div className="flex items-center gap-4 text-xs text-gray-500">
                              {ejercicio.equipoNecesario?.length > 0 && (
                                <div className="flex items-center gap-1">
                                  <Target className="w-3 h-3" />
                                  <span>{ejercicio.equipoNecesario.length} equipo{ejercicio.equipoNecesario.length !== 1 ? 's' : ''}</span>
                                </div>
                              )}
                              {ejercicio.videoUrl && (
                                <div className="flex items-center gap-1">
                                  <Eye className="w-3 h-3" />
                                  <span>Video</span>
                                </div>
                              )}
                              {ejercicio.instrucciones && (
                                <div className="flex items-center gap-1">
                                  <BookOpen className="w-3 h-3" />
                                  <span>Instrucciones</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Botones de acción */}
                          <div className="flex gap-1 ml-4">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleEditExercise(ejercicio)}
                              className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600 rounded-lg"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => deleteEjercicioMutation.mutate(ejercicio.id)}
                              className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                /* Estado vacío */
                <div className="text-center py-16">
                  <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <Dumbbell className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {searchTerm || categoryFilter !== "all" ? "No se encontraron ejercicios" : "Crea tu primer ejercicio"}
                  </h3>
                  <p className="text-gray-600 mb-6 max-w-sm mx-auto text-sm">
                    {searchTerm || categoryFilter !== "all" 
                      ? "Intenta con otros términos de búsqueda o filtros diferentes"
                      : "Comienza construyendo tu biblioteca personal de ejercicios"
                    }
                  </p>
                  {!searchTerm && categoryFilter === "all" && (
                    <Button 
                      onClick={handleNewExercise}
                      className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 rounded-xl shadow-lg"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Crear primer ejercicio
                    </Button>
                  )}
                </div>
              )}
            </TabsContent>

            {/* Tab de Rutinas */}
            <TabsContent value="routines" className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold">Rutinas Creadas</h2>
                <Button onClick={() => {
                  setEditingRoutine(null);
                  rutinaForm.reset();
                  setShowRoutineDialog(true);
                }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Rutina
                </Button>
              </div>

              <div className="grid gap-4">
                {rutinas.map((rutina: any) => (
                  <Card key={rutina.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold">{rutina.nombre}</h3>
                            <Badge variant="outline" className="capitalize">
                              {rutina.objetivo}
                            </Badge>
                            <Badge variant="secondary" className="capitalize">
                              {rutina.nivelDificultad}
                            </Badge>
                          </div>
                          {rutina.descripcion && (
                            <p className="text-sm text-gray-600 mb-2">{rutina.descripcion}</p>
                          )}
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {rutina.duracionDias || 15} días
                            </span>
                            <span className="flex items-center gap-1">
                              <Activity className="w-4 h-4" />
                              {rutina.diasPorSemana} días/semana
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {rutina.tiempoEstimado}min
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              setSelectedRoutine(rutina);
                              setShowAssignDialog(true);
                            }}
                          >
                            <Users className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleEditRoutine(rutina)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => deleteRutinaMutation.mutate(rutina.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Tab de Asignaciones */}
            <TabsContent value="assignments" className="space-y-4">
              <h2 className="text-lg font-semibold">Rutinas Asignadas</h2>

              <div className="grid gap-4">
                {asignaciones.filter((a: any) => a.activa).map((asignacion: any) => {
                  const usuario = usuarios.find((u: any) => u.id === asignacion.usuarioId);
                  const rutina = rutinas.find((r: any) => r.id === asignacion.rutinaId);

                  return (
                    <Card key={asignacion.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold">{usuario?.nombre}</h3>
                            <p className="text-sm text-gray-600">{rutina?.nombre}</p>
                            <p className="text-xs text-gray-500">
                              Asignada el {new Date(asignacion.fechaAsignacion).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Badge variant="default">Activa</Badge>
                            <Button variant="outline" size="sm">
                              Ver Progreso
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>
          </Tabs>
        </div>


        {/* Dialog para crear/editar ejercicio - NUEVO MODAL FUNCIONAL */}
        <ExerciseModal
          open={showExerciseDialog}
          onOpenChange={setShowExerciseDialog}
          form={ejercicioForm}
          onSubmit={(data) => {
            console.log("🚀 FORM SUBMITTED - Data:", data);
            
            const exerciseData = {
              ...data,
              descripcion: data.descripcion || undefined,
              videoUrl: data.videoUrl || undefined,
              imagenUrl: data.imagenUrl || undefined
            };
            
            if (editingExercise) {
              console.log("📝 UPDATING EXERCISE - ID:", editingExercise.id);
              updateEjercicioMutation.mutate({ 
                id: editingExercise.id, 
                data: exerciseData 
              });
            } else {
              console.log("🆕 CREATING NEW EXERCISE");
              createEjercicioMutation.mutate(exerciseData);
            }
          }}
          editingExercise={editingExercise}
          isPending={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
          onClose={() => {
            setShowExerciseDialog(false);
            setEditingExercise(null);
            ejercicioForm.reset();
          }}
        />
              {/* Header profesional */}
              <div className="bg-white border-b-2 border-blue-100 p-6 sm:p-8 relative overflow-hidden flex-shrink-0 shadow-sm">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                        <Dumbbell className="w-7 h-7 text-white" />
                      </div>
                      <div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
                          {editingExercise ? "Editar Ejercicio" : "Crear Ejercicio"}
                        </h2>
                        <p className="text-gray-600 text-sm mt-1">
                          {editingExercise 
                            ? "Modifica los detalles del ejercicio seleccionado" 
                            : "Define un nuevo ejercicio para tu biblioteca personal"
                          }
                        </p>
                      </div>
                    </div>

                    {/* Estado del ejercicio */}
                    {editingExercise && (
                      <div className="hidden sm:flex items-center gap-3">
                        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2">
                          <div className="text-xs text-blue-600 font-medium uppercase tracking-wide mb-1">Categoría</div>
                          <div className="text-sm font-semibold text-blue-900 capitalize">
                            {editingExercise.categoria?.replace('_', ' ')}
                          </div>
                        </div>
                        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-2">
                          <div className="text-xs text-green-600 font-medium uppercase tracking-wide mb-1">Nivel</div>
                          <div className="text-sm font-semibold text-green-900 capitalize">
                            {editingExercise.nivelDificultad}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Indicador de progreso profesional */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-4">
                      {[1, 2, 3, 4].map((step) => (
                        <div key={step} className="flex items-center">
                          <div className={`
                            w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300
                            ${currentExerciseStep >= step 
                              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' 
                              : currentExerciseStep === step - 1
                                ? 'bg-blue-100 border-2 border-blue-300 text-blue-600'
                                : 'bg-gray-100 text-gray-400'
                            }
                          `}>
                            {currentExerciseStep > step ? (
                              <CheckCircle className="w-5 h-5" />
                            ) : (
                              step
                            )}
                          </div>
                          {step < 4 && (
                            <div className={`
                              w-16 h-1 mx-2 rounded-full transition-all duration-300
                              ${currentExerciseStep > step ? 'bg-blue-600' : 'bg-gray-200'}
                            `} />
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-semibold text-gray-900">
                        Paso {currentExerciseStep} de 4
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {
                          currentExerciseStep === 1 ? "Información Básica" :
                          currentExerciseStep === 2 ? "Clasificación del Ejercicio" :
                          currentExerciseStep === 3 ? "Instrucciones de Ejecución" :
                          "Material Visual"
                        }
                      </div>
                    </div>
                  </div>

                  {/* Barra de progreso */}
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${(currentExerciseStep / 4) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Patrón decorativo sutil */}
                <div className="absolute top-0 right-0 w-32 h-32 opacity-5">
                  <div className="w-full h-full bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full transform translate-x-16 -translate-y-16" />
                </div>
              </div>

              {/* Formulario */}
              <div className="flex-1 p-4 sm:p-6 overflow-y-auto max-h-full">
                <Form {...ejercicioForm}>
                  <form onSubmit={ejercicioForm.handleSubmit((data) => {
                    console.log("🚀 FORM SUBMIT - Datos del formulario:", data);
                    console.log("🚀 FORM SUBMIT - Form errors:", ejercicioForm.formState.errors);
                    console.log("🚀 FORM SUBMIT - Current step:", currentExerciseStep);
                    console.log("🚀 FORM SUBMIT - Editing exercise:", editingExercise);

                    // Limpiar datos antes de enviar
                    const cleanData = {
                      ...data,
                      videoUrl: data.videoUrl || null,
                      imagenUrl: data.imagenUrl || null,
                      descripcion: data.descripcion || null
                    };

                    console.log("🚀 FORM SUBMIT - Datos limpiados:", cleanData);

                    if (editingExercise) {
                      console.log("🚀 FORM SUBMIT - Updating exercise");
                      updateEjercicioMutation.mutate({ id: editingExercise.id, data: cleanData });
                    } else {
                      console.log("🚀 FORM SUBMIT - Creating new exercise");
                      createEjercicioMutation.mutate(cleanData);
                    }
                  }, (errors) => {
                    console.log("❌ FORM VALIDATION ERRORS:", errors);
                    console.log("❌ FORM STATE:", ejercicioForm.formState);
                    console.log("❌ FORM VALUES:", ejercicioForm.getValues());
                  })} className="space-y-6">

                    {/* Step 1: Información básica */}
                    {currentExerciseStep === 1 && (
                      <div className="space-y-6 animate-in slide-in-from-right-5 duration-300">
                        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-xl p-4">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                              <FileText className="w-4 h-4 text-white" />
                            </div>
                            <h3 className="font-bold text-gray-900">Información Básica</h3>
                          </div>
                          <p className="text-sm text-gray-600">Establece el nombre y descripción fundamental del ejercicio</p>
                        </div>

                        <div className="grid gap-6">
                          <FormField
                            control={ejercicioForm.control}
                            name="nombre"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-gray-900 font-semibold text-base flex items-center gap-2">
                                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                                  Nombre del Ejercicio
                                </FormLabel>
                                <FormControl>
                                  <Input 
                                    placeholder="Ejemplo: Press de banca con mancuernas inclinado"
                                    className="h-12 border-2 border-gray-200 hover:border-blue-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 text-base bg-white" 
                                    {...field} 
                                  />
                                </FormControl>
                                <div className="text-xs text-gray-500 mt-1">
                                  Sea específico y descriptivo para facilitar la búsqueda
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={ejercicioForm.control}
                            name="descripcion"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-gray-900 font-semibold text-base flex items-center gap-2">
                                  <div className="w-2 h-2 bg-cyan-600 rounded-full"></div>
                                  Descripción Detallada
                                </FormLabel>
                                <FormControl>
                                  <Textarea 
                                    placeholder="Describe el ejercicio, músculos trabajados, beneficios principales y consideraciones especiales. Ejemplo: Ejercicio de empuje horizontal que desarrolla la fuerza del pecho, especialmente la porción superior del pectoral mayor..."
                                    className="border-2 border-gray-200 hover:border-cyan-300 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 transition-all duration-200 min-h-[120px] text-base bg-white resize-none"
                                    {...field} 
                                  />
                                </FormControl>
                                <div className="flex justify-between items-center mt-1">
                                  <div className="text-xs text-gray-500">
                                    Incluye músculos trabajados, beneficios y recomendaciones
                                  </div>
                                  <div className="text-xs text-gray-400">
                                    {field.value?.length || 0}/500
                                  </div>
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    )}

                    {/* Step 2: Clasificación */}
                    {currentExerciseStep === 2 && (
                      <div className="space-y-6 animate-in slide-in-from-right-5 duration-300">
                        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-xl p-4">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                              <Target className="w-4 h-4 text-white" />
                            </div>
                            <h3 className="font-bold text-gray-900">Clasificación del Ejercicio</h3>
                          </div>
                          <p className="text-sm text-gray-600">Define la categoría muscular y nivel de dificultad para optimizar la organización</p>
                        </div>

                        <div className="grid gap-6">
                          <FormField
                            control={ejercicioForm.control}
                            name="categoria"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-gray-900 font-semibold text-base flex items-center gap-2">
                                  <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                                  Categoría Muscular
                                </FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="h-12 border-2 border-gray-200 hover:border-purple-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-500/10 transition-all duration-200 bg-white">
                                      <SelectValue placeholder="Selecciona el grupo muscular principal" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent className="max-h-[300px] w-[var(--radix-select-trigger-width)]">
                                    <SelectItem value="pecho" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-red-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Pecho</div>
                                          <div className="text-xs text-gray-600 truncate">Pectorales mayor y menor</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="espalda" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-blue-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Espalda</div>
                                          <div className="text-xs text-gray-600 truncate">Dorsales, trapecio, romboides</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="hombros" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-orange-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Hombros</div>
                                          <div className="text-xs text-gray-600 truncate">Deltoides anterior, medio, posterior</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="biceps" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-green-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Bíceps</div>
                                          <div className="text-xs text-gray-600 truncate">Músculos frontales del brazo</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="triceps" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-teal-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Tríceps</div>
                                          <div className="text-xs text-gray-600 truncate">Músculos posteriores del brazo</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="antebrazos" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-cyan-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Antebrazos</div>
                                          <div className="text-xs text-gray-600 truncate">Músculos del antebrazo y grip</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="abdomen" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-yellow-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Abdomen</div>
                                          <div className="text-xs text-gray-600 truncate">Músculos abdominales centrales</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="oblicuos" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-amber-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Oblicuos</div>
                                          <div className="text-xs text-gray-600 truncate">Músculos laterales del core</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="zona_lumbar" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-rose-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Zona Lumbar</div>
                                          <div className="text-xs text-gray-600 truncate">Músculos de la espalda baja</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="gluteos" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-pink-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Glúteos</div>
                                          <div className="text-xs text-gray-600 truncate">Músculos glúteos mayor, medio, menor</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="cuadriceps" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-indigo-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Cuádriceps</div>
                                          <div className="text-xs text-gray-600 truncate">Músculos frontales del muslo</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="isquiotibiales" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-purple-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Isquiotibiales</div>
                                          <div className="text-xs text-gray-600 truncate">Músculos posteriores del muslo</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="pantorrillas" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="w-3 h-3 bg-emerald-500 rounded-full flex-shrink-0"></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Pantorrillas</div>
                                          <div className="text-xs text-gray-600 truncate">Músculos gemelos y sóleo</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                                <div className="text-xs text-gray-500 mt-2">
                                  Selecciona la categoría que mejor describe el músculo principal trabajado
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={ejercicioForm.control}
                            name="nivelDificultad"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-gray-900 font-semibold text-base flex items-center gap-2">
                                  <div className="w-2 h-2 bg-indigo-600 rounded-full"></div>
                                  Nivel de Dificultad
                                </FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="h-12 border-2 border-gray-200 hover:border-indigo-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200 bg-white">
                                      <SelectValue placeholder="Define el nivel de complejidad del ejercicio" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="principiante" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="flex gap-1 flex-shrink-0">
                                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                          <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                                          <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Principiante</div>
                                          <div className="text-xs text-gray-600 truncate">Movimientos básicos y seguros para empezar</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="intermedio" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="flex gap-1 flex-shrink-0">
                                          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                                          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                                          <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Intermedio</div>
                                          <div className="text-xs text-gray-600 truncate">Requiere técnica desarrollada y experiencia</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="avanzado" className="h-12 px-3 py-2">
                                      <div className="flex items-center gap-3 w-full">
                                        <div className="flex gap-1 flex-shrink-0">
                                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="font-medium text-gray-900 truncate">Avanzado</div>
                                          <div className="text-xs text-gray-600 truncate">Alta complejidad técnica y fuerza requerida</div>
                                        </div>
                                      </div>
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                                <div className="text-xs text-gray-500 mt-2">
                                  El nivel determina quién puede realizar este ejercicio de forma segura
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    )}

                    {/* Step 3: Instrucciones */}
                    {currentExerciseStep === 3 && (
                      <div className="space-y-6 animate-in slide-in-from-right-5 duration-300">
                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
                              <ListChecks className="w-4 h-4 text-white" />
                            </div>
                            <h3 className="font-bold text-gray-900">Instrucciones de Ejecución</h3>
                          </div>
                          <p className="text-sm text-gray-600">Proporciona pasos claros y detallados para la ejecución correcta del ejercicio</p>
                        </div>

                        <FormField
                          control={ejercicioForm.control}
                          name="instrucciones"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-900 font-semibold text-base flex items-center gap-2">
                                <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                                Pasos Detallados de Ejecución
                              </FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Proporciona instrucciones paso a paso:&#10;&#10;1. Posición inicial: Acuéstate en el banco inclinado (30-45°) con una mancuerna en cada mano&#10;2. Posición de manos: Sostén las mancuernas a la altura del pecho con palmas hacia adelante&#10;3. Movimiento: Empuja las mancuernas hacia arriba en línea recta hasta extensión completa&#10;4. Descenso: Baja controladamente hasta sentir estiramiento en el pecho&#10;5. Respiración: Exhala al empujar, inhala al bajar"
                                  className="border-2 border-gray-200 hover:border-green-300 focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all duration-200 min-h-[160px] text-base bg-white resize-none font-mono text-sm"
                                  {...field} 
                                />
                              </FormControl>
                              <div className="flex justify-between items-center mt-1">
                                <div className="text-xs text-gray-500">
                                  Incluye posición inicial, movimiento, respiración y consejos de seguridad
                                </div>
                                <div className="text-xs text-gray-400">
                                  {field.value?.length || 0}/1000
                                </div>
                              </div>
                              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
                                <div className="flex items-start gap-2">
                                  <div className="w-5 h-5 bg-blue-600 rounded flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <span className="text-white text-xs font-bold">!</span>
                                  </div>
                                  <div>
                                    <div className="text-sm font-medium text-blue-900 mb-1">Recomendaciones</div>
                                    <div className="text-xs text-blue-700">
                                      • Numera cada paso claramente<br />
                                      • Menciona la respiración adecuada<br />
                                      • Incluye consejos de seguridad<br />
                                      • Describe la posición inicial y final
                                    </div>
                                  </div>
                                </div>
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    {/* Step 4: Contenido multimedia */}
                    {currentExerciseStep === 4 && (
                      <div className="space-y-6 animate-in slide-in-from-right-5 duration-300">
                        <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-xl p-4">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
                              <Camera className="w-4 h-4 text-white" />
                            </div>
                            <h3 className="font-bold text-gray-900">Material Visual</h3>
                          </div>
                          <p className="text-sm text-gray-600">Captura o sube contenido visual para demostrar la técnica correcta del ejercicio</p>
                        </div>

                        <div className="space-y-4">
                          {/* Campo unificado para imagen o video */}
                          <div className="space-y-3">
                            <FormLabel className="text-gray-700 font-medium">Archivo de Demostración</FormLabel>

                            {/* Solo mostrar si no hay contenido cargado */}
                            {!ejercicioForm.watch("imagenUrl") && !ejercicioForm.watch("videoUrl") && (
                              <div className="space-y-4">
                                {/* Opciones de captura directa */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  {/* Capturar foto */}
                                  <div>
                                    <Input
                                      type="file"
                                      accept="image/*"
                                      capture="environment"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          uploadFile(file, { 
                                            onChange: (url: string) => ejercicioForm.setValue("imagenUrl", url) 
                                          });
                                        }
                                      }}
                                      className="hidden"
                                      id="camera-photo"
                                    />
                                    <Label
                                      htmlFor="camera-photo"
                                      className="flex flex-col items-center gap-2 p-4 bg-gradient-to-br from-green-50 to-emerald-50 text-green-700 rounded-xl cursor-pointer hover:from-green-100 hover:to-emerald-100 transition-colors border-2 border-green-200 hover:border-green-300 text-center group"
                                    >
                                      <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <Camera className="w-6 h-6 text-white" />
                                      </div>
                                      <div>
                                        <div className="font-semibold text-sm">Capturar Foto</div>
                                        <div className="text-xs text-green-600">Usa la cámara del dispositivo</div>
                                      </div>
                                    </Label>
                                  </div>

                                  {/* Capturar video */}
                                  <div>
                                    <Input
                                      type="file"
                                      accept="video/*"
                                      capture="environment"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          // Validar duración del video
                                          if (file.type.startsWith('video/')) {
                                            const video = document.createElement('video');
                                            video.preload = 'metadata';
                                            video.onloadedmetadata = () => {
                                              URL.revokeObjectURL(video.src);
                                              if (video.duration > 45) {
                                                toast({
                                                  title: "❌ Video muy largo",
                                                  description: "El video debe durar máximo 45 segundos para optimizar la experiencia",
                                                  variant: "destructive"
                                                });
                                                // Limpiar el input
                                                if (e.target) e.target.value = '';
                                                return;
                                              }
                                              uploadFile(file, { 
                                                onChange: (url: string) => ejercicioForm.setValue("videoUrl", url) 
                                              });
                                            };
                                            video.onerror = () => {
                                              URL.revokeObjectURL(video.src);
                                              uploadFile(file, { 
                                                onChange: (url: string) => ejercicioForm.setValue("videoUrl", url) 
                                              });
                                            };
                                            video.src = URL.createObjectURL(file);
                                          }
                                        }
                                      }}
                                      className="hidden"
                                      id="camera-video"
                                    />
                                    <Label
                                      htmlFor="camera-video"
                                      className="flex flex-col items-center gap-2 p-4 bg-gradient-to-br from-purple-50 to-indigo-50 text-purple-700 rounded-xl cursor-pointer hover:from-purple-100 hover:to-indigo-100 transition-colors border-2 border-purple-200 hover:border-purple-300 text-center group"
                                    >
                                      <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <Camera className="w-6 h-6 text-white" />
                                      </div>
                                      <div>
                                        <div className="font-semibold text-sm">Grabar Video</div>
                                        <div className="text-xs text-purple-600">Máximo 45 segundos</div>
                                      </div>
                                    </Label>
                                  </div>
                                </div>

                                {/* Separador */}
                                <div className="flex items-center gap-4">
                                  <div className="flex-1 h-px bg-gray-200"></div>
                                  <span className="text-sm text-gray-500 font-medium">o</span>
                                  <div className="flex-1 h-px bg-gray-200"></div>
                                </div>

                                {/* Subir desde galería */}
                                <div>
                                  <Input
                                    type="file"
                                    accept="image/*,video/*"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        // Validar duración del video si es un video
                                        if (file.type.startsWith('video/')) {
                                          const video = document.createElement('video');
                                          video.preload = 'metadata';
                                          video.onloadedmetadata = () => {
                                            URL.revokeObjectURL(video.src);
                                            if (video.duration > 45) {
                                              toast({
                                                title: "❌ Video muy largo",
                                                description: "El video debe durar máximo 45 segundos",
                                                variant: "destructive"
                                              });
                                              // Limpiar el input
                                              if (e.target) e.target.value = '';
                                              return;
                                            }
                                            uploadFile(file, { 
                                              onChange: (url: string) => ejercicioForm.setValue("videoUrl", url) 
                                            });
                                          };
                                          video.onerror = () => {
                                            URL.revokeObjectURL(video.src);
                                            uploadFile(file, { 
                                              onChange: (url: string) => ejercicioForm.setValue("videoUrl", url) 
                                            });
                                          };
                                          video.src = URL.createObjectURL(file);
                                        } else {
                                          uploadFile(file, { 
                                            onChange: (url: string) => ejercicioForm.setValue("imagenUrl", url) 
                                          });
                                        }
                                      }
                                    }}
                                    className="hidden"
                                    id="media-upload"
                                  />
                                  <Label
                                    htmlFor="media-upload"
                                    className="flex items-center justify-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 text-blue-700 rounded-xl cursor-pointer hover:from-blue-100 hover:to-cyan-100 transition-colors border-2 border-blue-200 hover:border-blue-300 text-center group"
                                  >
                                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                                      <Plus className="w-5 h-5 text-white" />
                                    </div>
                                    <div>
                                      <div className="font-semibold text-sm">Subir desde Galería</div>
                                      <div className="text-xs text-blue-600">Selecciona imagen o video existente</div>
                                    </div>
                                  </Label>
                                </div>
                              </div>
                            )}

                            {/* Preview de imagen */}
                            {ejercicioForm.watch("imagenUrl") && (
                              <div className="relative bg-gray-50 rounded-xl p-4">
                                <div className="flex items-center gap-3 mb-3">
                                  <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
                                    <Camera className="w-4 h-4 text-white" />
                                  </div>
                                  <div>
                                    <div className="font-medium text-gray-900">Imagen cargada</div>
                                    <div className="text-xs text-gray-600">Vista previa de la demostración</div>
                                  </div>
                                </div>
                                <div className="relative">
                                  <img
                                    src={ejercicioForm.watch("imagenUrl")}
                                    alt="Preview"
                                    className="w-full h-48 object-cover rounded-lg border border-gray-200 shadow-sm"
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      ejercicioForm.setValue("imagenUrl", "");
                                    }}
                                    className="absolute top-2 right-2 bg-white/90 backdrop-blur text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 hover:border-red-300"
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                  <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-medium backdrop-blur">
                                    📸 Imagen
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Preview de video */}
                            {ejercicioForm.watch("videoUrl") && (
                              <div className="relative bg-gray-50 rounded-xl p-4">
                                <div className="flex items-center gap-3 mb-3">
                                  <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                                    <Camera className="w-4 h-4 text-white" />
                                  </div>
                                  <div>
                                    <div className="font-medium text-gray-900">Video cargado</div>
                                    <div className="text-xs text-gray-600">Demostración del ejercicio</div>
                                  </div>
                                </div>
                                <div className="relative">
                                  <video
                                    src={ejercicioForm.watch("videoUrl")}
                                    controls
                                    className="w-full h-48 rounded-lg border border-gray-200 shadow-sm"
                                    preload="metadata"
                                  >
                                    Tu navegador no soporta el elemento video.
                                  </video>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      ejercicioForm.setValue("videoUrl", "");
                                    }}
                                    className="absolute top-2 right-2 bg-white/90 backdrop-blur text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 hover:border-red-300"
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                  <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-medium backdrop-blur">
                                    🎥 Video
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Información y recomendaciones */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Especificaciones técnicas */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                              <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                                <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                                  <span className="text-white text-xs font-bold">i</span>
                                </div>
                                Especificaciones
                              </h4>
                              <div className="text-sm text-blue-800 space-y-1">
                                <div><strong>Imágenes:</strong> JPG, PNG, WebP (máx. 10MB)</div>
                                <div><strong>Videos:</strong> MP4, WebM, MOV (máx. 45 segundos)</div>
                                <div><strong>Compatibilidad:</strong> Android, iOS, navegadores web</div>
                              </div>
                            </div>

                            {/* Consejos de grabación */}
                            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                              <h4 className="font-semibold text-amber-900 mb-2 flex items-center gap-2">
                                <div className="w-5 h-5 bg-amber-600 rounded-full flex items-center justify-center">
                                  <span className="text-white text-xs font-bold">💡</span>
                                </div>
                                Consejos de Grabación
                              </h4>
                              <div className="text-sm text-amber-800 space-y-1">
                                <div>• Buena iluminación natural</div>
                                <div>• Mostrar el movimiento completo</div>
                                <div>• Encuadre desde ángulo frontal/lateral</div>
                                <div>• Máximo 45 segundos de duración</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Navegación entre pasos y botones de acción */}
                    <div className="flex justify-between items-center gap-4 pt-6 border-t border-gray-100">
                      <div className="flex-shrink-0">
                        {currentExerciseStep > 1 ? (
                          <Button 
                            type="button" 
                            variant="outline"
                            onClick={() => setCurrentExerciseStep(currentExerciseStep - 1)}
                            className="flex items-center gap-2 h-11 px-4"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            <span className="hidden sm:inline">Anterior</span>
                          </Button>
                        ) : (
                          <div className="w-0"></div>
                        )}
                      </div>

                      <div className="flex gap-2 flex-shrink-0">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => {
                            setShowExerciseDialog(false);
                            setEditingExercise(null);
                            ejercicioForm.reset();
                            setCurrentExerciseStep(1);
                          }}
                          className="h-11 px-4 sm:px-6 border-2 border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900"
                        >
                          Cancelar
                        </Button>

                        {currentExerciseStep < 4 ? (
                          <Button 
                            type="button"
                            onClick={() => {
                              console.log("🔄 STEP NAVIGATION - Current step:", currentExerciseStep, "-> Next step:", currentExerciseStep + 1);
                              setCurrentExerciseStep(currentExerciseStep + 1);
                            }}
                            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 h-11 px-4 sm:px-6 shadow-lg shadow-blue-600/25"
                          >
                            <span className="hidden sm:inline">Continuar</span>
                            <span className="sm:hidden">Siguiente</span>
                            <ArrowRight className="w-4 h-4" />
                          </Button>
                        ) : null}

                        <Button 
                          type="submit" 
                          disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
                          onClick={() => {
                            console.log("🎯 SUBMIT BUTTON CLICKED - Step:", currentExerciseStep);
                            console.log("🎯 SUBMIT BUTTON CLICKED - Form valid:", ejercicioForm.formState.isValid);
                            console.log("🎯 SUBMIT BUTTON CLICKED - Form values:", ejercicioForm.getValues());
                            console.log("🎯 SUBMIT BUTTON CLICKED - Form errors:", ejercicioForm.formState.errors);
                          }}
                          className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 h-11 px-4 sm:px-6 shadow-lg shadow-green-600/25"
                        >
                          {createEjercicioMutation.isPending || updateEjercicioMutation.isPending ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                              <span className="hidden sm:inline">Guardando...</span>
                              <span className="sm:hidden">...</span>
                            </>
                          ) : (
                            <>
                              <Save className="w-4 h-4 mr-2" />
                              <span className="hidden sm:inline">{editingExercise ? "Actualizar Ejercicio" : "Crear Ejercicio"}</span>
                              <span className="sm:hidden">{editingExercise ? "Actualizar" : "Crear"}</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </form>
                </Form>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para crear/editar rutina */}
        <Dialog open={showRoutineDialog} onOpenChange={setShowRoutineDialog}>
          <DialogContent className="w-full max-w-[100vw] h-full max-h-[100vh] sm:max-w-5xl sm:max-h-[95vh] overflow-hidden p-0 gap-0 border-0 shadow-2xl rounded-none sm:rounded-3xl m-0">
            <div className="flex flex-col sm:flex-row h-full w-full bg-white">
              {/* Panel superior/izquierdo - Header con gradiente */}
              <div className="w-full sm:w-2/5 bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-700 p-4 pt-8 sm:p-8 sm:pt-8 text-white relative overflow-hidden flex-shrink-0">
                <div className="relative z-10">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4 sm:mb-6">
                    <Calendar className="w-6 h-6 sm:w-8 sm:h-8" />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-3">
                    {editingRoutine ? "Editar Rutina" : "Nueva Rutina"}
                  </h2>
                  <p className="text-white/90 text-sm leading-relaxed mb-4 sm:mb-8">
                    {editingRoutine 
                      ? "Modifica los parámetros de la rutina para optimizar los resultados de tus usuarios" 
                      : "Diseña una rutina personalizada que se adapte a los objetivos y nivel de tus usuarios"
                    }
                  </p>

                  {/* Características destacadas - Solo en desktop */}
                  <div className="hidden sm:block space-y-4">
                    <div className="flex items-center gap-3 text-white/80">
                      <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                        <Target className="w-4 h-4" />
                      </div>
                      <div className="text-sm">
                        <div className="font-medium">Objetivos Específicos</div>
                        <div className="text-white/60">Fuerza, hipertrofia, resistencia</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-white/80">
                      <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                        <Activity className="w-4 h-4" />
                      </div>
                      <div className="text-sm">
                        <div className="font-medium">Progresión Planificada</div>
                        <div className="text-white/60">Periodización inteligente</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-white/80">
                      <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="text-sm">
                        <div className="font-medium">Asignación Múltiple</div>
                        <div className="text-white/60">Comparte con varios usuarios</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-white/80">
                      <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="text-sm">
                        <div className="font-medium">Tiempo Optimizado</div>
                        <div className="text-white/60">Sesiones eficientes y efectivas</div>
                      </div>
                    </div>
                  </div>

                  {/* Preview de la rutina - Compacto en móvil */}
                  {editingRoutine && (
                    <div className="mt-4 sm:mt-8 p-3 sm:p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                      <h4 className="font-medium mb-2 text-sm sm:text-base">Vista Previa</h4>
                      <div className="text-xs sm:text-sm text-white/80 space-y-1">
                        <div>📅 {editingRoutine.duracionDias || 15} días</div>
                        <div>🗓️ {editingRoutine.diasPorSemana} días/semana</div>
                        <div>⏱️ {editingRoutine.tiempoEstimado} min/sesión</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Elementos decorativos */}
                <div className="absolute top-0 right-0 w-24 h-24 sm:w-40 sm:h-40 bg-white/5 rounded-full transform translate-x-12 -translate-y-12 sm:translate-x-20 sm:-translate-y-20"></div>
                <div className="absolute bottom-0 left-0 w-20 h-20 sm:w-32 sm:h-32 bg-white/5 rounded-full transform -translate-x-10 translate-y-10 sm:-translate-x-16 sm:translate-y-16"></div>
              </div>

              {/* Panel inferior/derecho - Formulario */}
              <div className="flex-1 p-4 sm:p-8 overflow-y-auto">
                <Form {...rutinaForm}>
                  <form onSubmit={rutinaForm.handleSubmit((data) => {
                    if (editingRoutine) {
                      updateRutinaMutation.mutate({ id: editingRoutine.id, data });
                    } else {
                      createRutinaMutation.mutate(data);
                    }
                  })} className="space-y-8">

                    {/* Información básica */}
                    <div className="space-y-4">
                      <div className="border-l-4 border-purple-500 pl-4">
                        <h3 className="font-semibold text-gray-900 mb-1">Información General</h3>
                        <p className="text-sm text-gray-600">Datos identificativos de la rutina</p>
                      </div>

                      <div className="space-y-4">
                        <FormField
                          control={rutinaForm.control}
                          name="nombre"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Nombre de la Rutina</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="Ej: Rutina de Fuerza Funcional - Nivel Intermedio" 
                                  className="border-gray-200 focus:border-purple-500 focus:ring-purple-500/20"
                                  {...field} 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={rutinaForm.control}
                          name="descripcion"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Descripción y Objetivos</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Describe los objetivos, metodología y beneficios esperados de esta rutina..."
                                  className="border-gray-200 focus:border-purple-500 focus:ring-purple-500/20 min-h-[100px]"
                                  {...field} 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Clasificación y nivel */}
                    <div className="space-y-4">
                      <div className="border-l-4 border-blue-500 pl-4">
                        <h3 className="font-semibold text-gray-900 mb-1">Clasificación</h3>
                        <p className="text-sm text-gray-600">Objetivo principal y nivel de dificultad</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                        <FormField
                          control={rutinaForm.control}
                          name="objetivo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Objetivo Principal</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger className="border-gray-200 focus:border-blue-500 focus:ring-blue-500/20 h-12">
                                    <SelectValue placeholder="¿Cuál es el objetivo?" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="fuerza">Fuerza - Incrementar potencia muscular</SelectItem>
                                  <SelectItem value="hipertrofia">Hipertrofia - Aumento de masa muscular</SelectItem>
                                  <SelectItem value="resistencia">Resistencia - Mejorar capacidad cardiovascular</SelectItem>
                                  <SelectItem value="perdida_peso">Pérdida de Peso - Quemar grasa corporal</SelectItem>
                                  <SelectItem value="general">General - Condición física integral</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={rutinaForm.control}
                          name="nivelDificultad"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Nivel de Dificultad</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger className="border-gray-200 focus:border-blue-500 focus:ring-blue-500/20 h-12">
                                    <SelectValue placeholder="Nivel requerido" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="principiante">Principiante - 0-6 meses experiencia</SelectItem>
                                  <SelectItem value="intermedio">Intermedio - 6-24 meses experiencia</SelectItem>
                                  <SelectItem value="avanzado">Avanzado - +24 meses experiencia</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Parámetros de entrenamiento */}
                    <div className="space-y-4">
                      <div className="border-l-4 border-green-500 pl-4">
                        <h3 className="font-semibold text-gray-900 mb-1">Parámetros de Entrenamiento</h3>
                        <p className="text-sm text-gray-600">Duración, frecuencia y tiempo por sesión</p>
                      </div>

                      <div className="grid grid-cols-4 gap-4">
                        <FormField
                          control={rutinaForm.control}
                          name="duracionDias"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Duración Plan</FormLabel>
                              <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                                <FormControl>
                                  <SelectTrigger className="border-gray-200 focus:border-green-500 focus:ring-green-500/20">
                                    <SelectValue placeholder="Días" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="15">15 días</SelectItem>
                                  <SelectItem value="30">30 días</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={rutinaForm.control}
                          name="duracionSemanas"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Semanas</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input 
                                    type="number" 
                                    min="1"
                                    max="52"
                                    placeholder="4"
                                    className="border-gray-200 focus:border-green-500 focus:ring-green-500/20 pr-12"
                                    {...field} 
                                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                                  />
                                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                                    sem
                                  </span>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={rutinaForm.control}
                          name="diasPorSemana"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Frecuencia</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input 
                                    type="number" 
                                    min="1"
                                    max="7"
                                    placeholder="3"
                                    className="border-gray-200 focus:border-green-500 focus:ring-green-500/20 pr-20"
                                    {...field} 
                                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                                  />
                                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                                    días/sem
                                  </span>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={rutinaForm.control}
                          name="tiempoEstimado"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Duración Sesión</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input 
                                    type="number" 
                                    min="15"
                                    max="180"
                                    placeholder="60"
                                    className="border-gray-200 focus:border-green-500 focus:ring-green-500/20 pr-12"
                                    {...field} 
                                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                                  />
                                  <span className="absolute right-3 top-1/2 transform -translate-y1/2 text-sm text-gray-500">
                                    min
                                  </span>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Información calculada */}
                      <div className="bg-gray-50 rounded-lg p-4 mt-4">
                        <h4 className="font-medium text-gray-900 mb-2">Resumen Calculado</h4>
                        <div className="grid grid-cols-4 gap-4 text-sm">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-blue-600">
                              {rutinaForm.watch("duracionDias") || 15}
                            </div>
                            <div className="text-gray-600">Días del plan</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-purple-600">
                              {Math.ceil((rutinaForm.watch("duracionDias") || 15) * (rutinaForm.watch("diasPorSemana") || 0) / 7)}
                            </div>
                            <div className="text-gray-600">Sesiones totales</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-green-600">
                              {Math.round((Math.ceil((rutinaForm.watch("duracionDias") || 15) * (rutinaForm.watch("diasPorSemana") || 0) / 7) * (rutinaForm.watch("tiempoEstimado") || 0)) / 60)}h
                            </div>
                            <div className="text-gray-600">Tiempo total</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-orange-600">
                              {rutinaForm.watch("diasPorSemana") || 0}/7
                            </div>
                            <div className="text-gray-600">Días activos</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Botones de acción */}
                    <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 sm:pt-6 border-t border-gray-100">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => {
                          setShowRoutineDialog(false);
                          setEditingRoutine(null);
                          rutinaForm.reset();
                        }}
                        className="w-full sm:w-auto px-6 h-12 sm:h-auto"
                      >
                        Cancelar
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={createRutinaMutation.isPending || updateRutinaMutation.isPending}
                        className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-8 h-12 sm:h-auto"
                      >
                        {createRutinaMutation.isPending || updateRutinaMutation.isPending ? (
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            <span className="hidden sm:inline">Guardando...</span>
                            <span className="sm:hidden">Guardando</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4" />
                            <span className="hidden sm:inline">{editingRoutine ? "Actualizar Rutina" : "Crear Rutina"}</span>
                            <span className="sm:hidden">{editingRoutine ? "Actualizar" : "Crear"}</span>
                          </div>
                        )}
                      </Button>
                    </div>
                  </form>
                </Form>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para asignar rutina con calendario */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent className="w-full max-w-[100vw] h-full max-h-[100vh] sm:max-w-6xl sm:max-h-[95vh] overflow-hidden p-0 gap-0 border-0 shadow-2xl rounded-none sm:rounded-3xl m-0">
            <div className="flex flex-col sm:flex-row h-full w-full bg-white">
              {/* Panel izquierdo - Información de la rutina */}
              <div className="w-full sm:w-1/3 bg-gradient-to-br from-green-600 via-blue-600 to-teal-700 p-4 pt-8 sm:p-8 sm:pt-8 text-white relative overflow-hidden flex-shrink-0">
                <div className="relative z-10">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4 sm:mb-6">
                    <Calendar className="w-6 h-6 sm:w-8 sm:h-8" />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold mb-2">Asignar Rutina</h2>
                  <h3 className="text-lg sm:text-xl font-medium mb-4 text-white/90 line-clamp-2">{selectedRoutine?.nombre}</h3>

                  {selectedRoutine && (
                    <div className="space-y-3 sm:space-y-4 mb-4 sm:mb-8">
                      <div className="bg-white/10 rounded-xl p-3 sm:p-4 backdrop-blur-sm">
                        <h4 className="font-medium mb-2 sm:mb-3 text-sm sm:text-base">Detalles de la Rutina</h4>
                        <div className="space-y-1 sm:space-y-2 text-xs sm:text-sm">
                          <div className="flex items-center gap-2">
                            <Target className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span className="capitalize">{selectedRoutine.objetivo?.replace('_', ' ')}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span>{selectedRoutine.duracionDias || 15} días</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Activity className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span>{selectedRoutine.diasPorSemana} días por semana</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span>{selectedRoutine.tiempoEstimado} min por sesión</span>
                          </div>
                        </div>
                      </div>

                      {selectedUsers.length > 0 && (
                        <div className="bg-white/10 rounded-xl p-3 sm:p-4 backdrop-blur-sm">
                          <h4 className="font-medium mb-2 text-sm sm:text-base">Usuarios Seleccionados</h4>
                          <div className="text-xl sm:text-2xl font-bold">{selectedUsers.length}</div>
                          <div className="text-xs sm:text-sm text-white/80">
                            de {usuariosFiltrados.length} usuarios disponibles
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Información adicional - Solo en desktop */}
                  <div className="hidden sm:block space-y-3">
                    <div className="flex items-center gap-3 text-white/80">
                      <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                        <UserCheck className="w-4 h-4" />
                      </div>
                      <div className="text-sm">
                        <div className="font-medium">Asignación Inteligente</div>
                        <div className="text-white/60">Compatible con el nivel del usuario</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-white/80">
                      <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                        <CheckCircle className="w-4 h-4" />
                      </div>
                      <div className="text-sm">
                        <div className="font-medium">Seguimiento Automático</div>
                        <div className="text-white/60">Progreso monitoreado en tiempo real</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Elementos decorativos */}
                <div className="absolute top-0 right-0 w-20 h-20 sm:w-32 sm:h-32 bg-white/5 rounded-full transform translate-x-10 -translate-y-10 sm:translate-x-16 sm:-translate-y-16"></div>
                <div className="absolute bottom-0 left-0 w-16 h-16 sm:w-24 sm:h-24 bg-white/5 rounded-full transform -translate-x-8 translate-y-8 sm:-translate-x-12 sm:translate-y-12"></div>
              </div>

              {/* Panel inferior/derecho - Selección de usuarios */}
              <div className="flex-1 p-4 sm:p-8 overflow-y-auto">
                <div className="space-y-6">
                  {/* Header de selección */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Seleccionar Usuarios</h3>
                      <p className="text-sm text-gray-600">Elige los usuarios que recibirán esta rutina</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary" className="px-3 py-1">
                        {selectedUsers.length} seleccionados
                      </Badge>
                      <Button
                        variant="outline"
                        onClick={handleSelectAll}
                        className="flex items-center gap-2"
                        size="sm"
                      >
                        <UserCheck className="w-4 h-4" />
                        {selectedUsers.length === usuariosFiltrados.length ? "Deseleccionar" : "Seleccionar"} todos
                      </Button>
                    </div>
                  </div>

                  {/* Lista de usuarios */}
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {usuariosFiltrados.map((usuario: any) => {
                      const isSelected = selectedUsers.includes(usuario.id);
                      const isCompatible = true; // Aquí podrías agregar lógica de compatibilidad

                      return (
                        <div 
                          key={usuario.id} 
                          className={`border-2 rounded-xl p-4 transition-all cursor-pointer hover:shadow-md ${
                            isSelected 
                              ? 'border-green-500 bg-green-50' 
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => handleUserSelect(usuario.id)}
                        >
                          <div className="flex items-center space-x-4">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => handleUserSelect(usuario.id)}
                              className="data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                            />

                            {/* Avatar placeholder */}
                            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-semibold">
                              {usuario.nombre.charAt(0).toUpperCase()}
                            </div>

                            {/* Información del usuario */}
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <div>
                                  <h4 className="font-semibold text-gray-900">{usuario.nombre}</h4>
                                  <p className="text-sm text-gray-600">{usuario.email}</p>
                                  <div className="flex items-center gap-2 mt-2">
                                    <Badge variant="outline" className="text-xs">
                                      {usuario.objetivo?.replace('_', ' ')}
                                    </Badge>
                                    <Badge variant="secondary" className="text-xs">
                                      {usuario.experiencia}
                                    </Badge>
                                    {isCompatible && (
                                      <Badge variant="default" className="text-xs bg-green-600">
                                        Compatible
                                      </Badge>
                                    )}
                                  </div>
                                </div>

                                {/* Indicador de selección */}
                                {isSelected && (
                                  <div className="flex items-center gap-2">
                                                                   <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                                      <CheckCircle className="w-5 h-5 text-white" />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {usuariosFiltrados.length === 0 && (
                    <div className="text-center py-12">
                      <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <h4 className="font-semibold text-gray-900 mb-2">No hay usuarios disponibles</h4>
                      <p className="text-sm text-gray-600">No se encontraron usuarios para asignar esta rutina</p>
                    </div>
                  )}

                  {/* Botones de acción */}
                  <div className="flex flex-col sm:flex-row gap-3 pt-4 sm:pt-6 border-t border-gray-100">
                    <Button
                      variant="outline"
                      className="flex-1 h-12 sm:h-auto"
                      onClick={() => {
                        setShowAssignDialog(false);
                        setSelectedUsers([]);
                      }}
                    >
                      Cancelar
                    </Button>
                    <Button
                      className="flex-1 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 h-12 sm:h-auto"
                      disabled={selectedUsers.length === 0 || assignRoutineMutation.isPending}
                      onClick={() => handleAssignContent(selectedRoutine?.id)}
                    >
                      {assignRoutineMutation.isPending ? (
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          <span className="hidden sm:inline">Asignando...</span>
                          <span className="sm:hidden">Asignando</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <UserCheck className="w-4 h-4" />
                          <span className="hidden sm:inline">Asignar a {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''}</span>
                          <span className="sm:hidden">Asignar ({selectedUsers.length})</span>
                        </div>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/routines" />
    </div>
  );
}