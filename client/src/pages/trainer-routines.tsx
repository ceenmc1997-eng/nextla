import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, startOfDay } from "date-fns";
import { es } from "date-fns/locale";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Plus, 
  Search, 
  Users,
  Edit,
  Trash2,
  Dumbbell,
  Activity,
  Calendar,
  TrendingUp,
  Filter,
  Video,
  ImageIcon,
  Camera,
  FileText,
  Info,
  Clock,
  Target,
  ChevronLeft,
  ChevronRight,
  User,
  CheckCircle2,
  BarChart,
  X
} from "lucide-react";

// Esquemas de validación
const ejercicioSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  categoria: z.enum([
    "pecho", "espalda", "hombros", "biceps", "triceps", "antebrazos",
    "abdomen", "oblicuos", "zona_lumbar", "gluteos", "cuadriceps", 
    "isquiotibiales", "pantorrillas", "cardio", "core"
  ]),
  tipoEjercicio: z.enum(["fuerza", "cardio", "flexibilidad", "resistencia"]),
  instrucciones: z.string().min(10, "Las instrucciones deben tener al menos 10 caracteres"),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  videoUrl: z.string().nullable().optional(),
  imagenUrl: z.string().nullable().optional()
});

const rutinaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  objetivo: z.enum(["fuerza", "hipertrofia", "resistencia", "perdida_peso", "general"]),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  duracionDias: z.number().refine((val) => val === 15 || val === 30, {
    message: "La duración debe ser 15 o 30 días"
  }),
  diasPorSemana: z.number().min(3).max(7),
  tiempoEstimado: z.number().min(15).max(120),
  equipoNecesario: z.array(z.string()).default([]),
  notasAdicionales: z.string().optional()
});

const rutinaEjercicioSchema = z.object({
  ejercicioId: z.number(),
  dia: z.number(),
  orden: z.number(),
  series: z.number().min(1).max(10),
  repeticiones: z.string().min(1, "Las repeticiones son requeridas"),
  peso: z.string().optional(),
  descanso: z.number().min(30).max(300).optional(),
  notas: z.string().optional(),
  tiempoEjecucion: z.number().optional()
});

type EjercicioForm = z.infer<typeof ejercicioSchema> & {
  mediaFile?: File | null;
  mediaType?: 'image' | 'video' | null;
  videoDuration?: number | null;
};
type RutinaForm = z.infer<typeof rutinaSchema>;
type RutinaEjercicioForm = z.infer<typeof rutinaEjercicioSchema>;

interface Exercise {
  id: number;
  nombre: string;
  descripcion?: string;
  categoria: string;
  tipoEjercicio: string;
  instrucciones?: string;
  nivelDificultad: string;
  videoUrl?: string;
  imagenUrl?: string;
  creadoPor: number;
  activo: boolean;
  createdAt: string;
}

interface RoutineExercise extends RutinaEjercicioForm {
  ejercicio?: Exercise;
}

interface Routine {
  id: number;
  nombre: string;
  descripcion?: string;
  objetivo: string;
  nivelDificultad: string;
  duracionDias: number;
  diasPorSemana: number;
  tiempoEstimado: number;
  equipoNecesario: string[];
  notasAdicionales?: string;
  creadoPor: number;
  activa: boolean;
  createdAt: string;
  ejercicios?: RoutineExercise[];
}

export default function TrainerRoutines() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados principales
  const [activeTab, setActiveTab] = useState<'exercises' | 'routines' | 'create' | 'assignments'>('exercises');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showCalendarDialog, setShowCalendarDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<Routine | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [selectedExerciseForConfig, setSelectedExerciseForConfig] = useState<Exercise | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterObjective, setFilterObjective] = useState<string>("all");

  // Estados para ejercicios
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<any>(null);
  const [editingExercise, setEditingExercise] = useState<any>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Estados del calendario
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [dayExercises, setDayExercises] = useState<RoutineExercise[]>([]);
  const [showExerciseSelector, setShowExerciseSelector] = useState(false);
  
  // Estados para planificación semanal
  const [currentStep, setCurrentStep] = useState<'basic' | 'weekly' | 'review'>('basic');
  const [weeklyPlan, setWeeklyPlan] = useState<Record<number, RoutineExercise[]>>({});
  const [selectedWeekDay, setSelectedWeekDay] = useState(1);

  // Estados de asignación
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [showAssignmentDialog, setShowAssignmentDialog] = useState(false);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Form para ejercicios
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

  // Form para rutinas
  const rutinaForm = useForm<RutinaForm>({
    resolver: zodResolver(rutinaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivo: "general",
      nivelDificultad: "principiante",
      duracionDias: 15,
      diasPorSemana: 3,
      tiempoEstimado: 45,
      equipoNecesario: [],
      notasAdicionales: ""
    }
  });

  // Queries
  const { data: rutinas = [], isLoading: rutinasLoading } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: ejercicios = [], isLoading: ejerciciosLoading } = useQuery({
    queryKey: ["/api/ejercicios"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: usuarios = [], isLoading: usuariosLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: asignaciones = [], isLoading: asignacionesLoading } = useQuery({
    queryKey: ["/api/rutinas/asignaciones"],
    enabled: !!user && user.rol === "entrenador"
  });

  // Mutations para ejercicios
  const createEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm) => {
      console.log("Datos recibidos para crear ejercicio:", data);
      let finalData = { ...data };

      // Upload media file if exists
      if (data.mediaFile) {
        console.log("Subiendo archivo multimedia:", data.mediaFile.name, data.mediaType);
        const formData = new FormData();
        formData.append('file', data.mediaFile);
        formData.append('type', 'exercise-media');

        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });

        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          console.error("Error en upload:", errorText);
          throw new Error('Error uploading file: ' + errorText);
        }
        
        const uploadResult = await uploadResponse.json();
        console.log("Archivo subido exitosamente:", uploadResult);

        if (data.mediaType === 'video') {
          finalData.videoUrl = uploadResult.url;
          finalData.imagenUrl = ""; // Limpiar imagen si se sube video
        } else if (data.mediaType === 'image') {
          finalData.imagenUrl = uploadResult.url;
          finalData.videoUrl = ""; // Limpiar video si se sube imagen
        }
      }

      // Remove media-related fields from final data
      const { mediaFile, mediaType, videoDuration, ...exerciseData } = finalData;

      console.log("Datos finales para ejercicio:", exerciseData);

      const response = await fetch("/api/ejercicios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exerciseData),
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al crear ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "Ejercicio creado exitosamente" });
      setShowExerciseDialog(false);
      ejercicioForm.reset();
    },
    onError: (error) => {
      console.error("Error creando ejercicio:", error);
      toast({ title: "Error al crear ejercicio", variant: "destructive" });
    }
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm & { id: number }) => {
      console.log("Datos recibidos para actualizar ejercicio:", data);
      let finalData = { ...data };

      // Upload media file if exists (nuevo archivo seleccionado)
      if (data.mediaFile) {
        console.log("Subiendo nuevo archivo multimedia:", data.mediaFile.name, data.mediaType);
        const formData = new FormData();
        formData.append('file', data.mediaFile);
        formData.append('type', 'exercise-media');

        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });

        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          console.error("Error en upload:", errorText);
          throw new Error('Error uploading file: ' + errorText);
        }
        
        const uploadResult = await uploadResponse.json();
        console.log("Archivo subido exitosamente:", uploadResult);

        if (data.mediaType === 'video') {
          finalData.videoUrl = uploadResult.url;
          finalData.imagenUrl = ""; // Limpiar imagen si se sube video
        } else if (data.mediaType === 'image') {
          finalData.imagenUrl = uploadResult.url;
          finalData.videoUrl = ""; // Limpiar video si se sube imagen
        }
      }
      // Si no hay nuevo archivo, mantener URLs existentes
      else {
        // Mantener URLs existentes si no se subió archivo nuevo
        if (!finalData.videoUrl) finalData.videoUrl = "";
        if (!finalData.imagenUrl) finalData.imagenUrl = "";
      }

      // Remove media-related fields from final data
      const { mediaFile, mediaType, videoDuration, ...exerciseData } = finalData;

      console.log("Datos finales para actualizar ejercicio:", exerciseData);

      const response = await fetch(`/api/ejercicios/${data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exerciseData),
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al actualizar ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "Ejercicio actualizado exitosamente" });
      setShowExerciseDialog(false);
      setEditingExercise(null);
      ejercicioForm.reset();
    },
    onError: (error) => {
      console.error("Error actualizando ejercicio:", error);
      toast({ title: "Error al actualizar ejercicio", variant: "destructive" });
    }
  });

  const deleteEjercicioMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/ejercicios/${id}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al eliminar ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "Ejercicio eliminado exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al eliminar ejercicio", variant: "destructive" });
    }
  });

  // Mutations para rutinas
  const createRutinaMutation = useMutation({
    mutationFn: async (data: RutinaForm & { ejercicios: RoutineExercise[] }) => {
      const response = await fetch("/api/rutinas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al crear rutina");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      toast({ title: "Rutina creada exitosamente" });
      setShowCreateDialog(false);
      rutinaForm.reset();
      setDayExercises([]);
    },
    onError: () => {
      toast({ title: "Error al crear rutina", variant: "destructive" });
    }
  });

  const assignRutinaMutation = useMutation({
    mutationFn: async (data: { rutinaId: number; usuarioIds: number[] }) => {
      // Asignar a múltiples usuarios
      const promises = data.usuarioIds.map(usuarioId =>
        fetch("/api/rutinas/asignar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            usuarioId,
            rutinaId: data.rutinaId,
            entrenadorId: user.id
          }),
          credentials: "include"
        }).then(res => {
          if (!res.ok) throw new Error("Error al asignar rutina");
          return res.json();
        })
      );
      return Promise.all(promises);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas/asignaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
      toast({ 
        title: "Rutina asignada exitosamente", 
        description: `Rutina asignada a ${variables.usuarioIds.length} usuario(s)`
      });
      setShowAssignDialog(false);
      setShowAssignmentDialog(false);
      setSelectedUsers([]);
      setSelectedRoutine(null);
    },
    onError: () => {
      toast({ title: "Error al asignar rutina", variant: "destructive" });
    }
  });

  const updateRutinaMutation = useMutation({
    mutationFn: async (data: RutinaForm & { ejercicios: RoutineExercise[] }) => {
      if (!editingRoutine) throw new Error("No hay rutina para editar");
      const response = await fetch(`/api/rutinas/${editingRoutine.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al actualizar rutina");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      toast({ title: "Rutina actualizada exitosamente" });
      setShowCreateDialog(false);
      rutinaForm.reset();
      setDayExercises([]);
      setEditingRoutine(null);
    },
    onError: () => {
      toast({ title: "Error al actualizar rutina", variant: "destructive" });
    }
  });

  const deleteRutinaMutation = useMutation({
    mutationFn: async (rutinaId: number) => {
      const response = await fetch(`/api/rutinas/${rutinaId}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al eliminar rutina");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas/asignaciones"] });
      toast({ title: "Rutina eliminada exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al eliminar rutina", variant: "destructive" });
    }
  });

  // Funciones auxiliares para ejercicios
  const handleEditExercise = (ejercicio: Exercise) => {
    setEditingExercise(ejercicio);
    ejercicioForm.reset({
      nombre: ejercicio.nombre,
      descripcion: ejercicio.descripcion || "",
      categoria: ejercicio.categoria as any,
      tipoEjercicio: ejercicio.tipoEjercicio as any,
      instrucciones: ejercicio.instrucciones || "",
      nivelDificultad: ejercicio.nivelDificultad as any,
      videoUrl: ejercicio.videoUrl || "",
      imagenUrl: ejercicio.imagenUrl || "",
      // Campos multimedia para edición
      mediaFile: null,
      mediaType: ejercicio.videoUrl ? 'video' : ejercicio.imagenUrl ? 'image' : null,
      videoDuration: null
    });
    setShowExerciseDialog(true);
  };

  const handleViewExercise = (ejercicio: Exercise) => {
    setSelectedExercise(ejercicio);
    setShowDetailModal(true);
  };

  const onSubmitEjercicio = (data: EjercicioForm) => {
    if (editingExercise) {
      updateEjercicioMutation.mutate({ ...data, id: editingExercise.id });
    } else {
      createEjercicioMutation.mutate(data);
    }
  };

  const getInitial = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  // Funciones auxiliares para rutinas
  const getDifficultyColor = (nivel: string) => {
    switch (nivel) {
      case "principiante": return "bg-green-100 text-green-800";
      case "intermedio": return "bg-yellow-100 text-yellow-800";
      case "avanzado": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getObjectiveColor = (objetivo: string) => {
    switch (objetivo) {
      case "fuerza": return "bg-blue-100 text-blue-800";
      case "hipertrofia": return "bg-purple-100 text-purple-800";
      case "resistencia": return "bg-green-100 text-green-800";
      case "perdida_peso": return "bg-orange-100 text-orange-800";
      case "general": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getDayName = (day: number) => {
    const days = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    return days[(day - 1) % 7];
  };

  const [exerciseConfig, setExerciseConfig] = useState({
    series: 3,
    repeticiones: "12",
    descanso: 60,
    notas: "",
    duplicateDays: [1]
  });

  const addExerciseToWeeklyPlan = (ejercicio: Exercise) => {
    const newExercises: RoutineExercise[] = [];
    
    // Agregar el ejercicio a cada día seleccionado
    exerciseConfig.duplicateDays.forEach(dia => {
      const currentDayExercises = weeklyPlan[dia] || [];
      const newExercise: RoutineExercise = {
        ejercicioId: ejercicio.id,
        dia: dia,
        orden: currentDayExercises.length + 1,
        series: exerciseConfig.series,
        repeticiones: exerciseConfig.repeticiones,
        peso: "",
        descanso: exerciseConfig.descanso,
        notas: exerciseConfig.notas,
        ejercicio: ejercicio
      };
      newExercises.push(newExercise);
    });

    // Actualizar el plan semanal
    const updatedPlan = { ...weeklyPlan };
    exerciseConfig.duplicateDays.forEach(dia => {
      const currentDayExercises = updatedPlan[dia] || [];
      const newExercise = newExercises.find(ex => ex.dia === dia);
      if (newExercise) {
        updatedPlan[dia] = [...currentDayExercises, newExercise];
      }
    });
    
    setWeeklyPlan(updatedPlan);
    setShowExerciseSelector(false);
    
    // Resetear configuración
    setExerciseConfig({
      series: 3,
      repeticiones: "12",
      descanso: 60,
      notas: "",
      duplicateDays: [selectedWeekDay]
    });
  };

  const addExerciseToDay = (ejercicio: Exercise) => {
    if (currentStep === 'weekly') {
      addExerciseToWeeklyPlan(ejercicio);
    } else {
      const newExercises: RoutineExercise[] = [];
      
      // Agregar el ejercicio a cada día seleccionado
      exerciseConfig.duplicateDays.forEach(dia => {
        const newExercise: RoutineExercise = {
          ejercicioId: ejercicio.id,
          dia: dia,
          orden: dayExercises.filter(e => e.dia === dia).length + 1,
          series: exerciseConfig.series,
          repeticiones: exerciseConfig.repeticiones,
          peso: "",
          descanso: exerciseConfig.descanso,
          notas: exerciseConfig.notas,
          ejercicio: ejercicio
        };
        newExercises.push(newExercise);
      });

      setDayExercises([...dayExercises, ...newExercises]);
      setShowExerciseSelector(false);
      
      // Resetear configuración
      setExerciseConfig({
        series: 3,
        repeticiones: "12",
        descanso: 60,
        notas: "",
        duplicateDays: [1]
      });
    }
  };

  const removeExerciseFromDay = (index: number) => {
    const newExercises = dayExercises.filter((_, i) => i !== index);
    setDayExercises(newExercises);
  };

  const onSubmitRutina = (data: RutinaForm) => {
    let exercisesToSubmit: RoutineExercise[] = [];
    
    if (currentStep === 'weekly') {
      // Convertir el plan semanal a array de ejercicios
      Object.values(weeklyPlan).forEach(dayExercises => {
        exercisesToSubmit = [...exercisesToSubmit, ...dayExercises];
      });
    } else {
      exercisesToSubmit = dayExercises;
    }

    if (exercisesToSubmit.length === 0) {
      toast({ 
        title: "Error", 
        description: "Debes agregar al menos un ejercicio a la rutina",
        variant: "destructive" 
      });
      return;
    }

    if (editingRoutine) {
      updateRutinaMutation.mutate({
        ...data,
        ejercicios: exercisesToSubmit
      });
    } else {
      createRutinaMutation.mutate({
        ...data,
        ejercicios: exercisesToSubmit
      });
    }
  };

  const generateWeeklyBasePattern = () => {
    const duracionSemanas = Math.ceil((rutinaForm.watch("duracionDias") || 7) / 7);
    const diasPorSemana = rutinaForm.watch("diasPorSemana") || 3;
    
    // Crear un patrón base para la primera semana
    const basePlan: Record<number, RoutineExercise[]> = {};
    
    // Distribuir días de entrenamiento en la semana
    const trainingDays = [];
    for (let i = 1; i <= diasPorSemana; i++) {
      trainingDays.push(Math.ceil((i * 7) / diasPorSemana));
    }
    
    trainingDays.forEach(day => {
      basePlan[day] = [];
    });
    
    setWeeklyPlan(basePlan);
    setCurrentStep('weekly');
  };

  const filteredRutinas = (rutinas as Routine[]).filter((rutina: Routine) => {
    const matchesSearch = rutina.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         rutina.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesObjective = filterObjective === "all" || rutina.objetivo === filterObjective;
    return matchesSearch && matchesObjective;
  });

  const filteredEjercicios = (ejercicios as Exercise[]).filter((ejercicio: Exercise) => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (ejercicio.descripcion && ejercicio.descripcion.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = categoryFilter === "all" || ejercicio.categoria === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <MobileHeader user={user} />
      
      <main className="container mx-auto px-4 pt-20 pb-24 max-w-6xl">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-white shadow-sm">
            <TabsTrigger value="exercises" className="flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Ejercicios
            </TabsTrigger>
            <TabsTrigger value="routines" className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4" />
              Rutinas
            </TabsTrigger>
            <TabsTrigger value="create" className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Crear
            </TabsTrigger>
            <TabsTrigger value="assignments" className="flex items-center gap-2">
              <User className="w-4 h-4" />
              Asignaciones
            </TabsTrigger>
          </TabsList>

          {/* Tab de Ejercicios */}
          <TabsContent value="exercises" className="space-y-6">
            {/* Búsqueda y filtros para ejercicios */}
            <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar ejercicios..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filtrar por categoría" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las categorías</SelectItem>
                  <SelectItem value="pecho">Pecho</SelectItem>
                  <SelectItem value="espalda">Espalda</SelectItem>
                  <SelectItem value="hombros">Hombros</SelectItem>
                  <SelectItem value="biceps">Bíceps</SelectItem>
                  <SelectItem value="triceps">Tríceps</SelectItem>
                  <SelectItem value="cuadriceps">Cuádriceps</SelectItem>
                  <SelectItem value="isquiotibiales">Isquiotibiales</SelectItem>
                  <SelectItem value="gluteos">Glúteos</SelectItem>
                  <SelectItem value="pantorrillas">Pantorrillas</SelectItem>
                  <SelectItem value="abdomen">Abdomen</SelectItem>
                  <SelectItem value="core">Core</SelectItem>
                  <SelectItem value="cardio">Cardio</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={() => {
                  setEditingExercise(null);
                  ejercicioForm.reset();
                  setShowExerciseDialog(true);
                }}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Nuevo Ejercicio
              </Button>
            </div>

            {/* Lista de ejercicios */}
            <div className="grid gap-4">
              {ejerciciosLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-gray-600 mt-2">Cargando ejercicios...</p>
                </div>
              ) : filteredEjercicios.length === 0 ? (
                <Card className="text-center py-12">
                  <CardContent>
                    <Activity className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay ejercicios</h3>
                    <p className="text-gray-600 mb-4">
                      {searchTerm || categoryFilter !== "all" 
                        ? "No se encontraron ejercicios con los filtros aplicados"
                        : "Crea tu primer ejercicio para empezar a construir rutinas"
                      }
                    </p>
                    <Button 
                      onClick={() => {
                        setEditingExercise(null);
                        ejercicioForm.reset();
                        setShowExerciseDialog(true);
                      }} 
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Crear Ejercicio
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                filteredEjercicios.map((ejercicio: Exercise) => (
                  <Card key={ejercicio.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        {/* Avatar del ejercicio */}
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg flex-shrink-0">
                          {getInitial(ejercicio.nombre)}
                        </div>

                        {/* Información del ejercicio */}
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="text-lg font-semibold text-gray-900 leading-tight">{ejercicio.nombre}</h3>
                            {(ejercicio.videoUrl || ejercicio.imagenUrl) && (
                              <div className="flex items-center gap-1 text-blue-600">
                                {ejercicio.videoUrl && <Video className="w-4 h-4" />}
                                {ejercicio.imagenUrl && <ImageIcon className="w-4 h-4" />}
                              </div>
                            )}
                          </div>
                          
                          <div className="flex flex-wrap gap-2 mb-3">
                            <Badge variant="outline" className="capitalize">
                              {ejercicio.categoria}
                            </Badge>
                            <Badge variant="outline" className="capitalize">
                              {ejercicio.tipoEjercicio}
                            </Badge>
                            <Badge className={getDifficultyColor(ejercicio.nivelDificultad)}>
                              {ejercicio.nivelDificultad}
                            </Badge>
                          </div>

                          {ejercicio.descripcion && (
                            <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                              {ejercicio.descripcion}
                            </p>
                          )}

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewExercise(ejercicio)}
                              className="flex-1 sm:flex-none"
                            >
                              <Info className="w-4 h-4 mr-2" />
                              Ver
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditExercise(ejercicio)}
                              className="flex-1 sm:flex-none"
                            >
                              <Edit className="w-4 h-4 mr-2" />
                              Editar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (confirm("¿Estás seguro de que quieres eliminar este ejercicio?")) {
                                  deleteEjercicioMutation.mutate(ejercicio.id);
                                }
                              }}
                              className="flex-1 sm:flex-none text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Eliminar
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Tab de Rutinas */}
          <TabsContent value="routines" className="space-y-6">
            {/* Búsqueda y filtros */}
            <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar rutinas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterObjective} onValueChange={setFilterObjective}>
                <SelectTrigger className="w-full sm:w-48">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filtrar por objetivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los objetivos</SelectItem>
                  <SelectItem value="fuerza">Fuerza</SelectItem>
                  <SelectItem value="hipertrofia">Hipertrofia</SelectItem>
                  <SelectItem value="resistencia">Resistencia</SelectItem>
                  <SelectItem value="perdida_peso">Pérdida de peso</SelectItem>
                  <SelectItem value="general">General</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Lista de rutinas */}
            <div className="grid gap-4">
              {rutinasLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-gray-600 mt-2">Cargando rutinas...</p>
                </div>
              ) : filteredRutinas.length === 0 ? (
                <Card className="text-center py-12">
                  <CardContent>
                    <Dumbbell className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay rutinas</h3>
                    <p className="text-gray-600 mb-4">
                      {searchTerm || filterObjective !== "all" 
                        ? "No se encontraron rutinas con los filtros aplicados"
                        : "Crea tu primera rutina de entrenamiento"
                      }
                    </p>
                    <Button onClick={() => setActiveTab('create')} className="bg-blue-600 hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-2" />
                      Crear Rutina
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                filteredRutinas.map((rutina: Routine) => (
                  <Card key={rutina.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-xl font-bold text-gray-900 mb-2">
                            {rutina.nombre}
                          </CardTitle>
                          <CardDescription className="text-gray-600 mb-3">
                            {rutina.descripcion}
                          </CardDescription>
                          <div className="flex flex-wrap gap-2 mb-3">
                            <Badge className={getObjectiveColor(rutina.objetivo)}>
                              <Target className="w-3 h-3 mr-1" />
                              {rutina.objetivo.charAt(0).toUpperCase() + rutina.objetivo.slice(1)}
                            </Badge>
                            <Badge className={getDifficultyColor(rutina.nivelDificultad)}>
                              <TrendingUp className="w-3 h-3 mr-1" />
                              {rutina.nivelDificultad.charAt(0).toUpperCase() + rutina.nivelDificultad.slice(1)}
                            </Badge>
                            <Badge variant="outline">
                              <Calendar className="w-3 h-3 mr-1" />
                              {rutina.duracionDias} días
                            </Badge>
                            <Badge variant="outline">
                              <Clock className="w-3 h-3 mr-1" />
                              {rutina.tiempoEstimado} min
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedRoutine(rutina);
                            setShowCalendarDialog(true);
                          }}
                        >
                          <Calendar className="w-4 h-4 mr-2" />
                          Ver Calendario
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingRoutine(rutina);
                            rutinaForm.reset({
                              nombre: rutina.nombre,
                              descripcion: rutina.descripcion || "",
                              objetivo: rutina.objetivo as any,
                              nivelDificultad: rutina.nivelDificultad as any,
                              duracionDias: (rutina.duracionDias === 15 || rutina.duracionDias === 30) ? rutina.duracionDias : 15,
                              diasPorSemana: rutina.diasPorSemana,
                              tiempoEstimado: rutina.tiempoEstimado,
                              equipoNecesario: rutina.equipoNecesario || [],
                              notasAdicionales: rutina.notasAdicionales || ""
                            });
                            // Cargar ejercicios existentes de la rutina
                            if (rutina.ejercicios) {
                              setDayExercises(rutina.ejercicios);
                            }
                            setActiveTab('create');
                          }}
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (confirm("¿Estás seguro de que quieres eliminar esta rutina?")) {
                              deleteRutinaMutation.mutate(rutina.id);
                            }
                          }}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Eliminar
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Tab de Crear Rutina */}
          <TabsContent value="create" className="space-y-6">
            {/* Indicador de pasos */}
            <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg">
              <div className="flex items-center space-x-4">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                  currentStep === 'basic' ? 'bg-blue-600 text-white' : 
                  currentStep === 'weekly' || currentStep === 'review' ? 'bg-green-600 text-white' : 'bg-gray-300'
                }`}>
                  1
                </div>
                <span className={currentStep === 'basic' ? 'font-semibold text-blue-600' : 'text-gray-600'}>
                  Información Básica
                </span>
                
                <div className={`w-8 h-1 ${
                  currentStep === 'weekly' || currentStep === 'review' ? 'bg-green-600' : 'bg-gray-300'
                }`}></div>
                
                <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                  currentStep === 'weekly' ? 'bg-blue-600 text-white' : 
                  currentStep === 'review' ? 'bg-green-600 text-white' : 'bg-gray-300'
                }`}>
                  2
                </div>
                <span className={currentStep === 'weekly' ? 'font-semibold text-blue-600' : 
                               currentStep === 'review' ? 'font-semibold text-green-600' : 'text-gray-600'}>
                  Plan Semanal
                </span>
                
                <div className={`w-8 h-1 ${currentStep === 'review' ? 'bg-green-600' : 'bg-gray-300'}`}></div>
                
                <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                  currentStep === 'review' ? 'bg-blue-600 text-white' : 'bg-gray-300'
                }`}>
                  3
                </div>
                <span className={currentStep === 'review' ? 'font-semibold text-blue-600' : 'text-gray-600'}>
                  Revisión
                </span>
              </div>
            </div>

            {/* Paso 1: Información Básica */}
            {currentStep === 'basic' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="w-5 h-5" />
                    {editingRoutine ? "Editar Rutina" : "Información Básica de la Rutina"}
                  </CardTitle>
                  <CardDescription>
                    Define los detalles básicos de tu rutina de entrenamiento
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...rutinaForm}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={rutinaForm.control}
                        name="nombre"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nombre de la rutina</FormLabel>
                            <FormControl>
                              <Input placeholder="Ej: Rutina de Fuerza Principiante" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={rutinaForm.control}
                        name="objetivo"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Objetivo</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona un objetivo" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="fuerza">Fuerza</SelectItem>
                                <SelectItem value="hipertrofia">Hipertrofia</SelectItem>
                                <SelectItem value="resistencia">Resistencia</SelectItem>
                                <SelectItem value="perdida_peso">Pérdida de peso</SelectItem>
                                <SelectItem value="general">General</SelectItem>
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
                            <FormLabel>Nivel de dificultad</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona nivel" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="principiante">Principiante</SelectItem>
                                <SelectItem value="intermedio">Intermedio</SelectItem>
                                <SelectItem value="avanzado">Avanzado</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={rutinaForm.control}
                        name="duracionDias"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Duración</FormLabel>
                            <Select onValueChange={(value) => field.onChange(Number(value))} defaultValue={field.value.toString()}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona duración" />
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
                        name="diasPorSemana"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Días por semana</FormLabel>
                            <Select onValueChange={(value) => field.onChange(Number(value))} defaultValue={field.value.toString()}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Días por semana" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="3">3 días</SelectItem>
                                <SelectItem value="4">4 días</SelectItem>
                                <SelectItem value="5">5 días</SelectItem>
                                <SelectItem value="6">6 días</SelectItem>
                                <SelectItem value="7">7 días</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={rutinaForm.control}
                        name="tiempoEstimado"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tiempo estimado (minutos)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="15" 
                                max="120" 
                                placeholder="45" 
                                {...field}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={rutinaForm.control}
                      name="descripcion"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Descripción</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe los objetivos y características de esta rutina..." 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={rutinaForm.control}
                      name="notasAdicionales"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Notas adicionales</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Notas sobre calentamiento, enfriamiento, consejos..." 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Calendario de ejercicios */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Calendar className="w-5 h-5" />
                        Ejercicios por día
                      </h3>
                      
                      {/* Selector de día */}
                      <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-lg">
                        <Label className="font-medium">Día seleccionado:</Label>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedDay(Math.max(1, selectedDay - 1))}
                            disabled={selectedDay === 1}
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </Button>
                          <Badge variant="outline" className="px-4 py-2">
                            Día {selectedDay} - {getDayName(selectedDay)}
                          </Badge>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedDay(Math.min(rutinaForm.watch("duracionDias"), selectedDay + 1))}
                            disabled={selectedDay === rutinaForm.watch("duracionDias")}
                          >
                            <ChevronRight className="w-4 h-4" />
                          </Button>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setShowExerciseSelector(true)}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Agregar Ejercicio
                        </Button>
                      </div>

                      {/* Lista de ejercicios del día */}
                      <div className="space-y-3">
                        {dayExercises.filter(e => e.dia === selectedDay).length === 0 ? (
                          <div className="text-center py-8 bg-gray-50 rounded-lg">
                            <Dumbbell className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                            <p className="text-gray-600">No hay ejercicios para este día</p>
                          </div>
                        ) : (
                          dayExercises
                            .filter(e => e.dia === selectedDay)
                            .map((exercise, index) => (
                              <Card key={index} className="p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex-1">
                                    <h4 className="font-medium">{exercise.ejercicio?.nombre}</h4>
                                    <p className="text-sm text-gray-600">
                                      {exercise.series} series x {exercise.repeticiones} repeticiones
                                      {exercise.descanso && ` • ${exercise.descanso}s descanso`}
                                    </p>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => removeExerciseFromDay(index)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </Card>
                            ))
                        )}
                      </div>
                    </div>

                    <div className="flex gap-3 pt-4 border-t">
                      <Button
                        type="submit"
                        disabled={createRutinaMutation.isPending}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                      >
                        {createRutinaMutation.isPending ? (
                          <div className="flex items-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Creando...
                          </div>
                        ) : (
                          <>
                            <Plus className="w-4 h-4 mr-2" />
                            Crear Rutina
                          </>
                        )}
                      </Button>
                    </div>

                    <div className="flex justify-between mt-6">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setActiveTab('routines')}
                      >
                        Cancelar
                      </Button>
                      
                      <Button
                        type="button"
                        onClick={() => {
                          const formData = rutinaForm.getValues();
                          if (formData.nombre && formData.duracionDias && formData.diasPorSemana) {
                            generateWeeklyBasePattern();
                          } else {
                            toast({
                              title: "Información incompleta",
                              description: "Por favor completa los campos requeridos",
                              variant: "destructive"
                            });
                          }
                        }}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        Continuar a Plan Semanal
                        <ChevronRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </Form>
                </CardContent>
              </Card>
            )}

            {/* Paso 2: Plan Semanal */}
            {currentStep === 'weekly' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Plan Semanal de Entrenamiento
                  </CardTitle>
                  <CardDescription>
                    Asigna ejercicios específicos para cada día de entrenamiento de la semana
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {/* Información de la rutina */}
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border">
                      <h3 className="font-semibold text-lg text-blue-900">{rutinaForm.watch("nombre")}</h3>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <Badge variant="outline">{rutinaForm.watch("duracionDias")} días</Badge>
                        <Badge variant="outline">{rutinaForm.watch("diasPorSemana")} días/semana</Badge>
                        <Badge variant="outline">{rutinaForm.watch("tiempoEstimado")} min/día</Badge>
                        <Badge className="capitalize">{rutinaForm.watch("objetivo")}</Badge>
                      </div>
                    </div>

                    {/* Calendario semanal */}
                    <div className="grid grid-cols-7 gap-3">
                      {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((dayName, index) => {
                        const dayNumber = index + 1;
                        const dayExercises = weeklyPlan[dayNumber] || [];
                        const isTrainingDay = dayExercises.length > 0;
                        
                        return (
                          <Card 
                            key={dayNumber}
                            className={`min-h-[180px] cursor-pointer transition-all border-2 ${
                              selectedWeekDay === dayNumber ? 'border-blue-500 bg-blue-50' : 
                              isTrainingDay ? 'border-green-300 bg-green-50' : 'border-gray-200'
                            }`}
                            onClick={() => setSelectedWeekDay(dayNumber)}
                          >
                            <CardHeader className="pb-2">
                              <div className="flex items-center justify-between">
                                <h4 className="font-semibold text-sm">{dayName}</h4>
                                {isTrainingDay && (
                                  <Badge variant="default" className="text-xs">
                                    {dayExercises.length}
                                  </Badge>
                                )}
                              </div>
                            </CardHeader>
                            <CardContent className="pt-0">
                              {dayExercises.length === 0 ? (
                                <div className="text-center py-4">
                                  <p className="text-xs text-gray-500">
                                    Sin ejercicios
                                  </p>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  {dayExercises.slice(0, 2).map((exercise, idx) => (
                                    <div key={idx} className="text-xs bg-white p-2 rounded border">
                                      <p className="font-medium truncate">{exercise.ejercicio?.nombre}</p>
                                      <p className="text-gray-600">{exercise.series}×{exercise.repeticiones}</p>
                                    </div>
                                  ))}
                                  {dayExercises.length > 2 && (
                                    <p className="text-xs text-gray-500 text-center">
                                      +{dayExercises.length - 2} más
                                    </p>
                                  )}
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>

                    {/* Panel de ejercicios para el día seleccionado */}
                    <Card className="border-blue-200">
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between text-base">
                          <span>Ejercicios - {["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"][selectedWeekDay - 1]}</span>
                          <Button
                            onClick={() => {
                              setExerciseConfig({
                                ...exerciseConfig,
                                duplicateDays: [selectedWeekDay]
                              });
                              setShowExerciseSelector(true);
                            }}
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Agregar Ejercicio
                          </Button>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3 max-h-64 overflow-y-auto">
                          {(weeklyPlan[selectedWeekDay] || []).length === 0 ? (
                            <div className="text-center py-6 bg-gray-50 rounded-lg">
                              <Dumbbell className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                              <p className="text-gray-600">No hay ejercicios para este día</p>
                              <p className="text-sm text-gray-500">Haz clic en "Agregar Ejercicio" para comenzar</p>
                            </div>
                          ) : (
                            (weeklyPlan[selectedWeekDay] || []).map((exercise, index) => (
                              <Card key={index} className="p-3 bg-gray-50">
                                <div className="flex items-center justify-between">
                                  <div className="flex-1">
                                    <h4 className="font-medium text-sm">{exercise.ejercicio?.nombre}</h4>
                                    <p className="text-sm text-gray-600">
                                      {exercise.series} series × {exercise.repeticiones} repeticiones
                                      {exercise.descanso && ` • ${exercise.descanso}s descanso`}
                                    </p>
                                    {exercise.notas && (
                                      <p className="text-xs text-gray-500 mt-1">{exercise.notas}</p>
                                    )}
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      const updatedPlan = { ...weeklyPlan };
                                      updatedPlan[selectedWeekDay] = (updatedPlan[selectedWeekDay] || []).filter((_, i) => i !== index);
                                      setWeeklyPlan(updatedPlan);
                                    }}
                                    className="text-red-600 hover:text-red-700 ml-2"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </Card>
                            ))
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Botones de navegación */}
                    <div className="flex justify-between">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setCurrentStep('basic')}
                      >
                        <ChevronLeft className="w-4 h-4 mr-2" />
                        Volver a Información Básica
                      </Button>
                      
                      <Button
                        type="button"
                        onClick={() => setCurrentStep('review')}
                        className="bg-green-600 hover:bg-green-700"
                        disabled={Object.values(weeklyPlan).every(exercises => exercises.length === 0)}
                      >
                        Revisar y Crear Rutina
                        <ChevronRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Paso 3: Revisión */}
            {currentStep === 'review' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" />
                    Revisión Final
                  </CardTitle>
                  <CardDescription>
                    Revisa todos los detalles antes de crear la rutina de entrenamiento
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {/* Resumen de la rutina */}
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-lg border">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-xl text-green-900">{rutinaForm.watch("nombre")}</h3>
                        <Badge className="bg-green-600">{rutinaForm.watch("objetivo")}</Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-green-700">{rutinaForm.watch("duracionDias")}</p>
                          <p className="text-sm text-green-600">Días totales</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-green-700">{rutinaForm.watch("diasPorSemana")}</p>
                          <p className="text-sm text-green-600">Días/semana</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-green-700">{rutinaForm.watch("tiempoEstimado")}</p>
                          <p className="text-sm text-green-600">Min/día</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-green-700">
                            {Object.values(weeklyPlan).reduce((total, exercises) => total + exercises.length, 0)}
                          </p>
                          <p className="text-sm text-green-600">Ejercicios totales</p>
                        </div>
                      </div>

                      {rutinaForm.watch("descripcion") && (
                        <div className="mt-4 p-3 bg-white rounded border">
                          <p className="text-sm font-medium text-gray-700 mb-1">Descripción:</p>
                          <p className="text-green-800">{rutinaForm.watch("descripcion")}</p>
                        </div>
                      )}

                      {rutinaForm.watch("equipoNecesario") && rutinaForm.watch("equipoNecesario").length > 0 && (
                        <div className="mt-4">
                          <p className="text-sm font-medium text-gray-700 mb-2">Equipo necesario:</p>
                          <div className="flex flex-wrap gap-2">
                            {rutinaForm.watch("equipoNecesario").map((equipo: string, index: number) => (
                              <Badge key={index} variant="outline" className="text-green-700 border-green-300">
                                {equipo}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Plan de ejercicios por día */}
                    <div>
                      <h4 className="font-semibold text-lg mb-4 flex items-center gap-2">
                        <Calendar className="w-5 h-5" />
                        Plan de Ejercicios Semanal
                      </h4>
                      <div className="grid gap-4">
                        {Object.entries(weeklyPlan).map(([day, exercises]) => (
                          <Card key={day} className="p-4 border-l-4 border-l-blue-500">
                            <div className="flex items-center justify-between mb-3">
                              <h5 className="font-medium text-lg">
                                {["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"][parseInt(day) - 1]}
                              </h5>
                              <div className="flex gap-2">
                                <Badge variant="outline">{exercises.length} ejercicios</Badge>
                                <Badge variant="secondary">
                                  {exercises.reduce((total, ex) => {
                                    const reps = typeof ex.repeticiones === 'string' ? parseInt(ex.repeticiones) : ex.repeticiones;
                                    return total + (ex.series * (isNaN(reps) ? 0 : reps));
                                  }, 0)} repeticiones
                                </Badge>
                              </div>
                            </div>
                            <div className="grid gap-3">
                              {exercises.map((exercise, idx) => (
                                <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                  <div className="flex-1">
                                    <h6 className="font-medium text-gray-900">{exercise.ejercicio?.nombre}</h6>
                                    <p className="text-sm text-gray-600 mt-1">
                                      <strong>{exercise.series} series</strong> × <strong>{exercise.repeticiones} repeticiones</strong>
                                      {exercise.descanso && (
                                        <>
                                          {" • "}
                                          <span className="text-blue-600">{exercise.descanso}s descanso</span>
                                        </>
                                      )}
                                    </p>
                                    {exercise.notas && (
                                      <p className="text-xs text-gray-500 mt-1 italic">
                                        Notas: {exercise.notas}
                                      </p>
                                    )}
                                  </div>
                                  <div className="text-right">
                                    <Badge variant="outline" className="text-xs">
                                      {exercise.ejercicio?.categoria}
                                    </Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>

                    {Object.values(weeklyPlan).length === 0 && (
                      <div className="text-center py-8 bg-yellow-50 rounded-lg border border-yellow-200">
                        <div className="text-yellow-600 mb-2">⚠️</div>
                        <p className="text-yellow-800 font-medium">No se han asignado ejercicios</p>
                        <p className="text-yellow-700 text-sm">Vuelve al paso anterior para agregar ejercicios a los días de entrenamiento</p>
                      </div>
                    )}

                    {/* Botones finales */}
                    <div className="flex justify-between pt-4 border-t">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setCurrentStep('weekly')}
                      >
                        <ChevronLeft className="w-4 h-4 mr-2" />
                        Volver a Plan Semanal
                      </Button>
                      
                      {createRutinaMutation.isPending ? (
                        <Button disabled className="bg-green-600">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          {editingRoutine ? "Actualizando..." : "Creando rutina..."}
                        </Button>
                      ) : (
                        <Button
                          onClick={() => {
                            const formData = rutinaForm.getValues();
                            const rutinaCompleta = {
                              ...formData,
                              ejercicios: Object.values(weeklyPlan).flat()
                            };
                            onSubmitRutina(rutinaCompleta);
                          }}
                          className="bg-green-600 hover:bg-green-700"
                          disabled={Object.values(weeklyPlan).every(exercises => exercises.length === 0)}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          {editingRoutine ? "Actualizar Rutina" : "Crear Rutina"}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Tab de Asignaciones */}
          <TabsContent value="assignments" className="space-y-6">
            {/* Búsqueda y filtros para asignaciones */}
            <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar usuarios..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button
                onClick={() => setShowAssignmentDialog(true)}
                className="bg-green-600 hover:bg-green-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Nueva Asignación
              </Button>
            </div>

            {/* Lista de asignaciones */}
            <div className="grid gap-4">
              {asignacionesLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
                  <p className="text-gray-600 mt-2">Cargando asignaciones...</p>
                </div>
              ) : (asignaciones as any[]).length === 0 ? (
                <Card className="text-center py-12">
                  <CardContent>
                    <User className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay asignaciones</h3>
                    <p className="text-gray-600 mb-4">
                      Asigna rutinas a tus usuarios para que puedan seguir sus entrenamientos
                    </p>
                    <Button 
                      onClick={() => setShowAssignmentDialog(true)} 
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Crear Asignación
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                (asignaciones as any[]).map((asignacion: any) => (
                  <Card key={asignacion.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        {/* Avatar del usuario */}
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-white font-bold text-xl shadow-lg flex-shrink-0">
                          {getInitial(asignacion.usuario?.nombre || asignacion.usuario?.email || "U")}
                        </div>

                        {/* Información de la asignación */}
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h3 className="text-lg font-semibold text-gray-900 leading-tight">
                                {asignacion.usuario?.nombre || asignacion.usuario?.email}
                              </h3>
                              <p className="text-sm text-gray-600">
                                Rutina: <span className="font-medium">{asignacion.rutina?.nombre}</span>
                              </p>
                            </div>
                            <Badge 
                              className={asignacion.activo ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                            >
                              {asignacion.activo ? "Activa" : "Inactiva"}
                            </Badge>
                          </div>
                          
                          <div className="flex flex-wrap gap-2 mb-3">
                            <Badge variant="outline">
                              {asignacion.rutina?.duracionDias} días
                            </Badge>
                            <Badge variant="outline" className="capitalize">
                              {asignacion.rutina?.objetivo}
                            </Badge>
                            <Badge className={getDifficultyColor(asignacion.rutina?.nivel || "")}>
                              {asignacion.rutina?.nivel}
                            </Badge>
                          </div>

                          <div className="text-sm text-gray-600 mb-3">
                            <p>Inicio: {new Date(asignacion.fechaInicio).toLocaleDateString('es-ES')}</p>
                            {asignacion.fechaFin && (
                              <p>Fin: {new Date(asignacion.fechaFin).toLocaleDateString('es-ES')}</p>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                // Ver progreso del usuario
                                // TODO: Implementar vista de progreso
                              }}
                              className="flex-1 sm:flex-none"
                            >
                              <BarChart className="w-4 h-4 mr-2" />
                              Progreso
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (confirm("¿Estás seguro de que quieres desactivar esta asignación?")) {
                                  // TODO: Implementar desactivar asignación
                                }
                              }}
                              className="flex-1 sm:flex-none text-red-600 hover:text-red-700"
                            >
                              <X className="w-4 h-4 mr-2" />
                              Desactivar
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Dialog para crear/editar ejercicio */}
        <Dialog open={showExerciseDialog} onOpenChange={setShowExerciseDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingExercise ? "Editar Ejercicio" : "Crear Nuevo Ejercicio"}
              </DialogTitle>
            </DialogHeader>
            
            <Form {...ejercicioForm}>
              <form onSubmit={ejercicioForm.handleSubmit(onSubmitEjercicio)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={ejercicioForm.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre del ejercicio</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: Press de Banca" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={ejercicioForm.control}
                    name="categoria"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Categoría</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona categoría" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="pecho">Pecho</SelectItem>
                            <SelectItem value="espalda">Espalda</SelectItem>
                            <SelectItem value="hombros">Hombros</SelectItem>
                            <SelectItem value="biceps">Bíceps</SelectItem>
                            <SelectItem value="triceps">Tríceps</SelectItem>
                            <SelectItem value="cuadriceps">Cuádriceps</SelectItem>
                            <SelectItem value="isquiotibiales">Isquiotibiales</SelectItem>
                            <SelectItem value="gluteos">Glúteos</SelectItem>
                            <SelectItem value="pantorrillas">Pantorrillas</SelectItem>
                            <SelectItem value="abdomen">Abdomen</SelectItem>
                            <SelectItem value="core">Core</SelectItem>
                            <SelectItem value="cardio">Cardio</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={ejercicioForm.control}
                    name="tipoEjercicio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tipo de ejercicio</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona tipo" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="fuerza">Fuerza</SelectItem>
                            <SelectItem value="cardio">Cardio</SelectItem>
                            <SelectItem value="flexibilidad">Flexibilidad</SelectItem>
                            <SelectItem value="resistencia">Resistencia</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={ejercicioForm.control}
                    name="nivelDificultad"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nivel de dificultad</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona nivel" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="principiante">Principiante</SelectItem>
                            <SelectItem value="intermedio">Intermedio</SelectItem>
                            <SelectItem value="avanzado">Avanzado</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={ejercicioForm.control}
                  name="descripcion"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descripción</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Breve descripción del ejercicio..." 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={ejercicioForm.control}
                  name="instrucciones"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Instrucciones de ejecución</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe paso a paso cómo realizar el ejercicio..." 
                          rows={4}
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Media Upload Section */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium">Multimedia (opcional)</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="video-upload" className="text-sm">Video demostrativo</Label>
                      <Input
                        id="video-upload"
                        type="file"
                        accept="video/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            ejercicioForm.setValue('mediaFile', file);
                            ejercicioForm.setValue('mediaType', 'video');
                          }
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="image-upload" className="text-sm">Imagen de referencia</Label>
                      <Input
                        id="image-upload"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            ejercicioForm.setValue('mediaFile', file);
                            ejercicioForm.setValue('mediaType', 'image');
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t">
                  <Button
                    type="submit"
                    disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  >
                    {(createEjercicioMutation.isPending || updateEjercicioMutation.isPending) ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        {editingExercise ? "Actualizando..." : "Creando..."}
                      </div>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        {editingExercise ? "Actualizar Ejercicio" : "Crear Ejercicio"}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowExerciseDialog(false);
                      setEditingExercise(null);
                      ejercicioForm.reset();
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Dialog para vista detallada del ejercicio */}
        <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg">
                  {selectedExercise ? getInitial(selectedExercise.nombre) : "?"}
                </div>
                <div>
                  <DialogTitle className="text-2xl font-bold text-gray-900">
                    {selectedExercise?.nombre}
                  </DialogTitle>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge className={getObjectiveColor(selectedExercise?.categoria || "")}>
                      {selectedExercise?.categoria}
                    </Badge>
                    <Badge className={getDifficultyColor(selectedExercise?.nivelDificultad || "")}>
                      {selectedExercise?.nivelDificultad}
                    </Badge>
                    <Badge variant="outline">
                      {selectedExercise?.tipoEjercicio}
                    </Badge>
                  </div>
                </div>
              </div>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Multimedia Section */}
              {(selectedExercise?.videoUrl || selectedExercise?.imagenUrl) && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Multimedia</h3>
                  <div className="grid gap-4">
                    {selectedExercise?.videoUrl && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Video demostrativo</Label>
                        <video 
                          controls 
                          className="w-full max-w-md rounded-lg shadow-md"
                          src={selectedExercise.videoUrl}
                        >
                          Tu navegador no soporta video.
                        </video>
                      </div>
                    )}
                    
                    {selectedExercise?.imagenUrl && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Imagen de referencia</Label>
                        <img 
                          src={selectedExercise.imagenUrl} 
                          alt={selectedExercise.nombre}
                          className="w-full max-w-md rounded-lg shadow-md"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Description */}
              {selectedExercise?.descripcion && (
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">Descripción</h3>
                  <p className="text-gray-700 leading-relaxed">{selectedExercise.descripcion}</p>
                </div>
              )}

              {/* Instructions */}
              {selectedExercise?.instrucciones && (
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">Instrucciones de ejecución</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {selectedExercise.instrucciones}
                    </p>
                  </div>
                </div>
              )}

              {/* Exercise Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-600">Fecha de creación</Label>
                  <p className="text-gray-800">
                    {selectedExercise?.createdAt 
                      ? new Date(selectedExercise.createdAt).toLocaleDateString('es-ES', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : "No disponible"
                    }
                  </p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-600">Estado</Label>
                  <Badge variant={selectedExercise?.activo ? "default" : "secondary"}>
                    {selectedExercise?.activo ? "Activo" : "Inactivo"}
                  </Badge>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para selector de ejercicios */}
        <Dialog open={showExerciseSelector} onOpenChange={setShowExerciseSelector}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Seleccionar y Configurar Ejercicio</DialogTitle>
            </DialogHeader>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Panel izquierdo - Lista de ejercicios */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Ejercicios Disponibles</h3>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar ejercicios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <div className="grid gap-3 max-h-96 overflow-y-auto">
                {ejerciciosLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="text-gray-600 mt-2">Cargando ejercicios...</p>
                  </div>
                ) : filteredEjercicios.length === 0 ? (
                  <div className="text-center py-8">
                    <Dumbbell className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-gray-600">No hay ejercicios disponibles</p>
                  </div>
                ) : (
                  filteredEjercicios.map((ejercicio: Exercise) => (
                    <Card
                      key={ejercicio.id}
                      className={`p-4 hover:shadow-md transition-shadow cursor-pointer ${
                        selectedExerciseForConfig?.id === ejercicio.id ? 'border-blue-500 bg-blue-50' : ''
                      }`}
                      onClick={() => setSelectedExerciseForConfig(ejercicio)}
                    >
                      <div className="flex items-center gap-4">
                        {/* Avatar del ejercicio */}
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                          {ejercicio.nombre.charAt(0).toUpperCase()}
                        </div>

                        {/* Información del ejercicio */}
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="text-lg font-semibold text-gray-900 leading-tight">
                              {ejercicio.nombre}
                            </h3>
                            {(ejercicio.videoUrl || ejercicio.imagenUrl) && (
                              <div className="flex items-center gap-1 text-blue-600">
                                {ejercicio.videoUrl && <Video className="w-4 h-4" />}
                                {ejercicio.imagenUrl && <ImageIcon className="w-4 h-4" />}
                              </div>
                            )}
                          </div>
                          
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="outline" className="capitalize">
                              {ejercicio.categoria}
                            </Badge>
                            <Badge variant="outline" className="capitalize">
                              {ejercicio.tipoEjercicio}
                            </Badge>
                            <Badge className={getDifficultyColor(ejercicio.nivelDificultad)}>
                              {ejercicio.nivelDificultad}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))
                )}
                </div>
              </div>

              {/* Panel derecho - Configuración del ejercicio */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Configuración del Ejercicio</h3>
                
                {!selectedExerciseForConfig ? (
                  <div className="text-center py-8 text-gray-500">
                    <Dumbbell className="mx-auto h-8 w-8 mb-2" />
                    <p>Selecciona un ejercicio para configurar</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Ejercicio seleccionado */}
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h4 className="font-semibold text-blue-900">{selectedExerciseForConfig.nombre}</h4>
                      <p className="text-blue-700 text-sm">{selectedExerciseForConfig.descripcion}</p>
                    </div>

                    {/* Configuración de series, repeticiones y descanso */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="series">Series</Label>
                        <Input
                          id="series"
                          type="number"
                          min="1"
                          max="20"
                          value={exerciseConfig.series}
                          onChange={(e) => setExerciseConfig(prev => ({ 
                            ...prev, 
                            series: parseInt(e.target.value) || 1 
                          }))}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="repeticiones">Repeticiones</Label>
                        <Input
                          id="repeticiones"
                          placeholder="Ej: 12, 8-10, 30s"
                          value={exerciseConfig.repeticiones}
                          onChange={(e) => setExerciseConfig(prev => ({ 
                            ...prev, 
                            repeticiones: e.target.value 
                          }))}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="descanso">Descanso (segundos)</Label>
                        <Input
                          id="descanso"
                          type="number"
                          min="15"
                          max="300"
                          value={exerciseConfig.descanso}
                          onChange={(e) => setExerciseConfig(prev => ({ 
                            ...prev, 
                            descanso: parseInt(e.target.value) || 60 
                          }))}
                        />
                      </div>
                    </div>

                    {/* Notas adicionales */}
                    <div className="space-y-2">
                      <Label htmlFor="notas">Notas adicionales (opcional)</Label>
                      <textarea
                        id="notas"
                        className="w-full p-2 border border-gray-300 rounded-md resize-none"
                        rows={3}
                        placeholder="Notas específicas para este ejercicio..."
                        value={exerciseConfig.notas}
                        onChange={(e) => setExerciseConfig(prev => ({ 
                          ...prev, 
                          notas: e.target.value 
                        }))}
                      />
                    </div>

                    {/* Duplicar en días de la semana */}
                    <div className="space-y-3">
                      <Label>Aplicar a los días de la semana:</Label>
                      <div className="grid grid-cols-7 gap-2">
                        {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((dayName, index) => {
                          const dayNumber = index + 1;
                          const isSelected = exerciseConfig.duplicateDays.includes(dayNumber);
                          return (
                            <Button
                              key={dayNumber}
                              type="button"
                              variant={isSelected ? "default" : "outline"}
                              size="sm"
                              className="h-12 flex flex-col"
                              onClick={() => {
                                setExerciseConfig(prev => {
                                  const newDays = isSelected 
                                    ? prev.duplicateDays.filter(d => d !== dayNumber)
                                    : [...prev.duplicateDays, dayNumber];
                                  return { ...prev, duplicateDays: newDays };
                                });
                              }}
                            >
                              <span className="text-xs">{dayName}</span>
                              <span className="text-xs">Día {dayNumber}</span>
                            </Button>
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-600">
                          Seleccionados: {exerciseConfig.duplicateDays.length} días
                        </p>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setExerciseConfig(prev => ({ 
                              ...prev, 
                              duplicateDays: [1, 2, 3, 4, 5, 6, 7] 
                            }))}
                          >
                            Todos
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setExerciseConfig(prev => ({ 
                              ...prev, 
                              duplicateDays: [] 
                            }))}
                          >
                            Ninguno
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Botón para agregar ejercicio */}
                    <Button
                      onClick={() => addExerciseToDay(selectedExerciseForConfig)}
                      disabled={exerciseConfig.duplicateDays.length === 0}
                      className="w-full bg-green-600 hover:bg-green-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Agregar a {exerciseConfig.duplicateDays.length} día(s)
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para calendario de rutina */}
        <Dialog open={showCalendarDialog} onOpenChange={setShowCalendarDialog}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Calendario: {selectedRoutine?.nombre}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Información de la rutina */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg">
                <div className="flex flex-wrap gap-2 mb-3">
                  <Badge className={getObjectiveColor(selectedRoutine?.objetivo || "")}>
                    <Target className="w-3 h-3 mr-1" />
                    {selectedRoutine?.objetivo}
                  </Badge>
                  <Badge className={getDifficultyColor(selectedRoutine?.nivelDificultad || "")}>
                    <TrendingUp className="w-3 h-3 mr-1" />
                    {selectedRoutine?.nivelDificultad}
                  </Badge>
                  <Badge variant="outline">
                    <Calendar className="w-3 h-3 mr-1" />
                    {selectedRoutine?.duracionDias} días
                  </Badge>
                  <Badge variant="outline">
                    <Clock className="w-3 h-3 mr-1" />
                    {selectedRoutine?.tiempoEstimado} min/día
                  </Badge>
                </div>
                <p className="text-gray-700">{selectedRoutine?.descripcion}</p>
              </div>

              {/* Calendario visual */}
              <div className="grid grid-cols-7 gap-2">
                {/* Cabecera de días */}
                {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => (
                  <div key={day} className="text-center font-semibold text-gray-600 p-2">
                    {day}
                  </div>
                ))}
                
                {/* Días del calendario */}
                {Array.from({ length: selectedRoutine?.duracionDias || 0 }, (_, index) => {
                  const dayNumber = index + 1;
                  const dayExercisesList = selectedRoutine?.ejercicios?.filter(e => e.dia === dayNumber) || [];
                  const hasExercises = dayExercisesList.length > 0;
                  
                  return (
                    <Card 
                      key={dayNumber} 
                      className={`p-3 min-h-[120px] ${hasExercises ? 'border-blue-300 bg-blue-50' : 'border-gray-200'} cursor-pointer hover:shadow-md transition-shadow`}
                      onClick={() => {
                        setSelectedDay(dayNumber);
                        // Mostrar ejercicios del día seleccionado en una vista expandida
                      }}
                    >
                      <div className="text-center mb-2">
                        <Badge variant={hasExercises ? "default" : "outline"} className="text-xs">
                          Día {dayNumber}
                        </Badge>
                      </div>
                      
                      <div className="space-y-1">
                        {dayExercisesList.slice(0, 2).map((exercise, idx) => (
                          <div key={idx} className="text-xs p-1 bg-white rounded border text-center">
                            <div className="font-medium truncate">
                              {exercise.ejercicio?.nombre || `Ejercicio ${exercise.ejercicioId}`}
                            </div>
                            <div className="text-gray-500">
                              {exercise.series}x{exercise.repeticiones}
                            </div>
                          </div>
                        ))}
                        
                        {dayExercisesList.length > 2 && (
                          <div className="text-xs text-center text-gray-500">
                            +{dayExercisesList.length - 2} más
                          </div>
                        )}
                        
                        {!hasExercises && (
                          <div className="text-xs text-center text-gray-400 mt-4">
                            Día de descanso
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* Información adicional */}
              {selectedRoutine?.notasAdicionales && (
                <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                  <h4 className="font-semibold text-yellow-800 mb-2 flex items-center gap-2">
                    <Info className="w-4 h-4" />
                    Notas adicionales
                  </h4>
                  <p className="text-yellow-700">{selectedRoutine.notasAdicionales}</p>
                </div>
              )}

              {/* Equipo necesario */}
              {selectedRoutine?.equipoNecesario && selectedRoutine.equipoNecesario.length > 0 && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                    <Dumbbell className="w-4 h-4" />
                    Equipo necesario
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedRoutine.equipoNecesario.map((equipo, index) => (
                      <Badge key={index} variant="outline" className="capitalize">
                        {equipo}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para asignar rutina */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Asignar Rutina: {selectedRoutine?.nombre}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <p className="text-gray-600">Selecciona los usuarios a los que deseas asignar esta rutina:</p>
              
              <div className="grid gap-3 max-h-96 overflow-y-auto">
                {usuariosLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="text-gray-600 mt-2">Cargando usuarios...</p>
                  </div>
                ) : (usuarios as any[]).filter((u: any) => u.rol === "usuario").length === 0 ? (
                  <div className="text-center py-8">
                    <User className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-gray-600">No hay usuarios disponibles</p>
                  </div>
                ) : (
                  (usuarios as any[])
                    .filter((u: any) => u.rol === "usuario")
                    .map((usuario: any) => (
                      <Card key={usuario.id} className="p-4">
                        <div className="flex items-center gap-4">
                          <Checkbox
                            checked={selectedUsers.includes(usuario.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedUsers([...selectedUsers, usuario.id]);
                              } else {
                                setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                              }
                            }}
                          />
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white font-bold">
                            {usuario.nombre.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-medium">{usuario.nombre}</h3>
                            <p className="text-sm text-gray-600">{usuario.email}</p>
                          </div>
                        </div>
                      </Card>
                    ))
                )}
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <Button
                  onClick={() => {
                    if (selectedRoutine && selectedUsers.length > 0) {
                      assignRutinaMutation.mutate({
                        rutinaId: selectedRoutine.id,
                        usuarioIds: selectedUsers
                      });
                    }
                  }}
                  disabled={selectedUsers.length === 0 || assignRutinaMutation.isPending}
                  className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                >
                  {assignRutinaMutation.isPending ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Asignando...
                    </div>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Asignar a {selectedUsers.length} usuarios
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAssignDialog(false);
                    setSelectedUsers([]);
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para crear nueva asignación */}
        <Dialog open={showAssignmentDialog} onOpenChange={setShowAssignmentDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nueva Asignación de Rutina</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Seleccionar rutina */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">1. Selecciona una rutina</h3>
                <div className="grid gap-3 max-h-64 overflow-y-auto">
                  {rutinasLoading ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                      <p className="text-gray-600 mt-2">Cargando rutinas...</p>
                    </div>
                  ) : (rutinas as Routine[]).length === 0 ? (
                    <div className="text-center py-8">
                      <Dumbbell className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                      <p className="text-gray-600">No hay rutinas disponibles</p>
                    </div>
                  ) : (
                    (rutinas as Routine[]).map((rutina: Routine) => (
                      <Card
                        key={rutina.id}
                        className={`p-4 cursor-pointer transition-all ${
                          selectedRoutine?.id === rutina.id 
                            ? 'ring-2 ring-blue-500 bg-blue-50' 
                            : 'hover:shadow-md'
                        }`}
                        onClick={() => setSelectedRoutine(rutina)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold">
                            {rutina.nombre.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">{rutina.nombre}</h4>
                            <p className="text-sm text-gray-600">{rutina.descripcion}</p>
                            <div className="flex gap-2 mt-2">
                              <Badge className={getObjectiveColor(rutina.objetivo)}>
                                {rutina.objetivo}
                              </Badge>
                              <Badge className={getDifficultyColor(rutina.nivelDificultad)}>
                                {rutina.nivelDificultad}
                              </Badge>
                              <Badge variant="outline">
                                {rutina.duracionDias} días
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </div>

              {/* Seleccionar usuarios */}
              {selectedRoutine && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">2. Selecciona usuarios</h3>
                  <div className="grid gap-3 max-h-64 overflow-y-auto">
                    {usuariosLoading ? (
                      <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
                        <p className="text-gray-600 mt-2">Cargando usuarios...</p>
                      </div>
                    ) : (usuarios as any[]).filter((u: any) => u.rol === "usuario").length === 0 ? (
                      <div className="text-center py-8">
                        <User className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                        <p className="text-gray-600">No hay usuarios disponibles</p>
                      </div>
                    ) : (
                      (usuarios as any[])
                        .filter((u: any) => u.rol === "usuario")
                        .map((usuario: any) => (
                          <Card key={usuario.id} className="p-4">
                            <div className="flex items-center gap-4">
                              <Checkbox
                                checked={selectedUsers.includes(usuario.id)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setSelectedUsers([...selectedUsers, usuario.id]);
                                  } else {
                                    setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                                  }
                                }}
                              />
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white font-bold">
                                {usuario.nombre.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex-1">
                                <h4 className="font-medium">{usuario.nombre}</h4>
                                <p className="text-sm text-gray-600">{usuario.email}</p>
                              </div>
                            </div>
                          </Card>
                        ))
                    )}
                  </div>
                </div>
              )}

              {/* Botones de acción */}
              <div className="flex gap-3 pt-4 border-t">
                <Button
                  onClick={() => {
                    if (selectedRoutine && selectedUsers.length > 0) {
                      assignRutinaMutation.mutate({
                        rutinaId: selectedRoutine.id,
                        usuarioIds: selectedUsers
                      });
                    }
                  }}
                  disabled={!selectedRoutine || selectedUsers.length === 0 || assignRutinaMutation.isPending}
                  className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                >
                  {assignRutinaMutation.isPending ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Asignando...
                    </div>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Asignar rutina a {selectedUsers.length} usuarios
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAssignmentDialog(false);
                    setSelectedUsers([]);
                    setSelectedRoutine(null);
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/routines" />
    </div>
  );
}