import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { ExerciseModal } from "@/components/ExerciseModal";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  Info
} from "lucide-react";

// Esquemas de validación
const ejercicioSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  categoria: z.enum([
    "pecho", "espalda", "hombros", "biceps", "triceps", "antebrazos",
    "abdomen", "oblicuos", "zona_lumbar", "gluteos", "cuadriceps", 
    "isquiotibiales", "pantorrillas"
  ]),
  tipoEjercicio: z.enum(["fuerza", "cardio", "flexibilidad", "equilibrio"]),
  instrucciones: z.string().min(10, "Las instrucciones deben tener al menos 10 caracteres"),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  videoUrl: z.string().nullable().optional(),
  imagenUrl: z.string().nullable().optional()
});

// Extended type for form handling with media upload capabilities
type EjercicioForm = z.infer<typeof ejercicioSchema> & {
  mediaFile?: File | null;
  mediaType?: 'image' | 'video' | null;
  videoDuration?: number | null;
};

export default function TrainerRoutines() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados
  const [activeTab, setActiveTab] = useState<'exercises' | 'routines' | 'assignments'>('exercises');
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [editingExercise, setEditingExercise] = useState<any>(null);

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

  // Queries
  const { data: ejercicios = [], isLoading: ejerciciosLoading, error: ejerciciosError } = useQuery({
    queryKey: ["/api/ejercicios"],
    enabled: !!user && user.rol === "entrenador",
    retry: 1,
    refetchOnWindowFocus: false
  });

  // Force trigger the query if conditions are met
  useEffect(() => {
    console.log("🔍 Exercise Query Effect:", {
      user: !!user,
      userRole: user?.rol,
      enabled: !!user && user.rol === "entrenador"
    });
  }, [user]);

  // Debug logging
  console.log("🔍 Exercise Query Debug:", {
    user: !!user,
    userRole: user?.rol,
    ejercicios,
    ejerciciosLoading,
    ejerciciosError,
    ejerciciosLength: Array.isArray(ejercicios) ? ejercicios.length : 0
  });

  // Mutations
  const createEjercicioMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log("🚀 Creating exercise with data:", data);
      
      let exerciseData = { ...data };
      
      // Upload media file if present
      if (data.mediaFile && data.mediaFile instanceof File) {
        const formData = new FormData();
        formData.append('file', data.mediaFile);
        formData.append('type', 'exercise-media');
        
        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        
        if (!uploadResponse.ok) {
          throw new Error("Error al subir archivo multimedia");
        }
        
        const uploadResult = await uploadResponse.json();
        
        // Set the appropriate URL based on media type
        if (data.mediaType === 'image') {
          exerciseData.imagenUrl = uploadResult.url;
        } else if (data.mediaType === 'video') {
          exerciseData.videoUrl = uploadResult.url;
        }
      }
      
      // Remove media-related fields that aren't needed in the API
      delete exerciseData.mediaFile;
      delete exerciseData.mediaType;
      delete exerciseData.videoDuration;
      
      const response = await fetch("/api/ejercicios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exerciseData),
      });
      if (!response.ok) throw new Error("Error al crear ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowExerciseDialog(false);
      setEditingExercise(null);
      ejercicioForm.reset();
      toast({
        title: "Ejercicio creado",
        description: "El ejercicio se ha creado correctamente",
      });
    },
    onError: (error) => {
      console.error("Error creating exercise:", error);
      toast({
        title: "Error",
        description: "No se pudo crear el ejercicio",
        variant: "destructive",
      });
    }
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      console.log("🚀 Updating exercise with data:", data);
      
      let exerciseData = { ...data };
      
      // Upload new media file if present
      if (data.mediaFile && data.mediaFile instanceof File) {
        const formData = new FormData();
        formData.append('file', data.mediaFile);
        formData.append('type', 'exercise-media');
        
        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        
        if (!uploadResponse.ok) {
          throw new Error("Error al subir archivo multimedia");
        }
        
        const uploadResult = await uploadResponse.json();
        
        // Set the appropriate URL based on media type
        if (data.mediaType === 'image') {
          exerciseData.imagenUrl = uploadResult.url;
          exerciseData.videoUrl = null; // Clear video when setting image
        } else if (data.mediaType === 'video') {
          exerciseData.videoUrl = uploadResult.url;
          exerciseData.imagenUrl = null; // Clear image when setting video
        }
      }
      // If no new media file but mediaType is null, clear existing media
      else if (!data.mediaFile && !data.mediaType) {
        exerciseData.imagenUrl = null;
        exerciseData.videoUrl = null;
      }
      
      // Remove media-related fields that aren't needed in the API
      delete exerciseData.mediaFile;
      delete exerciseData.mediaType;
      delete exerciseData.videoDuration;
      
      const response = await fetch(`/api/ejercicios/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exerciseData),
      });
      if (!response.ok) throw new Error("Error al actualizar ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowExerciseDialog(false);
      setEditingExercise(null);
      ejercicioForm.reset();
      toast({
        title: "Ejercicio actualizado",
        description: "El ejercicio se ha actualizado correctamente",
      });
    },
    onError: (error) => {
      console.error("Error updating exercise:", error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el ejercicio",
        variant: "destructive",
      });
    }
  });

  const deleteEjercicioMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/ejercicios/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Error al eliminar ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({
        title: "Ejercicio eliminado",
        description: "El ejercicio se ha eliminado correctamente",
      });
    },
    onError: (error) => {
      console.error("Error deleting exercise:", error);
      toast({
        title: "Error",
        description: "No se pudo eliminar el ejercicio",
        variant: "destructive",
      });
    }
  });

  // Handlers
  const handleNewExercise = () => {
    console.log("🆕 Opening new exercise dialog");
    setEditingExercise(null);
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
    setShowExerciseDialog(true);
  };

  const handleEditExercise = (ejercicio: any) => {
    console.log("📝 Editing exercise:", ejercicio);
    setEditingExercise(ejercicio);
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
    setShowExerciseDialog(true);
  };

  const handleViewExercise = (ejercicio: any) => {
    setSelectedExercise(ejercicio);
    setShowDetailModal(true);
  };

  const handleDeleteExercise = (id: number) => {
    if (confirm("¿Estás seguro de que quieres eliminar este ejercicio?")) {
      deleteEjercicioMutation.mutate(id);
    }
  };

  const handleExerciseSubmit = (data: EjercicioForm) => {
    console.log("🚀 Form submitted with data:", data);
    
    const exerciseData = {
      ...data,
      descripcion: data.descripcion || undefined,
      videoUrl: data.videoUrl || undefined,
      imagenUrl: data.imagenUrl || undefined
    };
    
    if (editingExercise) {
      console.log("📝 Updating exercise ID:", editingExercise.id);
      updateEjercicioMutation.mutate({ 
        id: editingExercise.id, 
        data: exerciseData 
      });
    } else {
      console.log("🆕 Creating new exercise");
      createEjercicioMutation.mutate(exerciseData);
    }
  };

  // Filtrar ejercicios
  const filteredEjercicios = Array.isArray(ejercicios) ? ejercicios.filter((ejercicio: any) => {
    const matchesSearch = ejercicio.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ejercicio.instrucciones?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || ejercicio.categoria === categoryFilter;
    return matchesSearch && matchesCategory;
  }) : [];

  // Get current time for greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Buenos días";
    if (hour < 18) return "Buenas tardes";
    return "Buenas noches";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />
      
      <main className="container mx-auto px-4 py-6 pb-20">
        <div className="max-w-7xl mx-auto">
          {/* Stats Header */}
          <div className="mb-8">
            <div className="bg-gradient-to-br from-blue-500 via-purple-600 to-indigo-700 rounded-3xl p-6 text-white">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <Dumbbell className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Gestión de Entrenamientos</h2>
                    <p className="text-blue-100">Ejercicios, rutinas y asignaciones</p>
                  </div>
                </div>
                
                <button
                  onClick={handleNewExercise}
                  className="w-12 h-12 bg-white/20 backdrop-blur-sm hover:bg-white/30 rounded-xl flex items-center justify-center transition-all duration-200 border border-white/20 shadow-lg hover:scale-105"
                >
                  <Plus className="w-6 h-6 text-white" />
                </button>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm border border-white/20">
                  <div className="text-3xl font-bold mb-1">{Array.isArray(ejercicios) ? ejercicios.length : 0}</div>
                  <div className="text-blue-100 text-sm">Ejercicios</div>
                </div>

                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm border border-white/20">
                  <div className="text-3xl font-bold mb-1">0</div>
                  <div className="text-blue-100 text-sm">Rutinas</div>
                </div>

                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm border border-white/20">
                  <div className="text-3xl font-bold mb-1">0</div>
                  <div className="text-blue-100 text-sm">Asignadas</div>
                </div>

                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm border border-white/20">
                  <div className="text-3xl font-bold mb-1">0</div>
                  <div className="text-blue-100 text-sm">Usuarios</div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
              <TabsTrigger value="exercises">Ejercicios</TabsTrigger>
              <TabsTrigger value="routines">Rutinas</TabsTrigger>
              <TabsTrigger value="assignments">Asignaciones</TabsTrigger>
            </TabsList>

            <TabsContent value="exercises" className="space-y-6">
              {/* Filters */}
              <div className="flex flex-col gap-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input
                    placeholder="Buscar ejercicios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-12 h-12 bg-white border-0 rounded-2xl shadow-sm text-gray-600 placeholder-gray-400"
                  />
                </div>

                {/* Category Circles */}
                <div className="relative px-1">
                  <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-hide">
                    {[
                      { key: "all", label: "TODAS", initial: "T", color: "from-slate-500 to-slate-600" },
                      { key: "pecho", label: "PECHO", initial: "P", color: "from-red-500 to-red-600" },
                      { key: "espalda", label: "ESPALDA", initial: "E", color: "from-blue-500 to-blue-600" },
                      { key: "hombros", label: "HOMBROS", initial: "H", color: "from-amber-500 to-amber-600" },
                      { key: "biceps", label: "BÍCEPS", initial: "B", color: "from-emerald-500 to-emerald-600" },
                      { key: "triceps", label: "TRÍCEPS", initial: "T", color: "from-purple-500 to-purple-600" },
                      { key: "abdomen", label: "ABDOMEN", initial: "A", color: "from-orange-500 to-orange-600" },
                      { key: "gluteos", label: "GLÚTEOS", initial: "G", color: "from-pink-500 to-pink-600" },
                      { key: "cuadriceps", label: "CUÁDRICEPS", initial: "C", color: "from-indigo-500 to-indigo-600" },
                      { key: "isquiotibiales", label: "ISQUIOS", initial: "I", color: "from-teal-500 to-teal-600" },
                      { key: "pantorrillas", label: "PANTORR", initial: "P", color: "from-cyan-500 to-cyan-600" }
                    ].map((category) => (
                      <div key={category.key} className="flex flex-col items-center gap-2 min-w-fit">
                        <button
                          onClick={() => setCategoryFilter(category.key)}
                          className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-sm transition-all duration-300 shadow-sm bg-gradient-to-br ${
                            categoryFilter === category.key 
                              ? `${category.color} ring-3 ring-blue-300 ring-offset-2 scale-105 shadow-lg` 
                              : `${category.color} opacity-80 hover:opacity-100 hover:scale-105 hover:shadow-md`
                          }`}
                        >
                          {category.initial}
                        </button>
                        <span className={`text-[10px] font-bold uppercase tracking-wide transition-colors leading-tight text-center ${
                          categoryFilter === category.key ? 'text-blue-600' : 'text-gray-500'
                        }`}>
                          {category.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Exercise List */}
              <div className="space-y-3 relative">
                {ejerciciosLoading ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Cargando ejercicios...</p>
                  </div>
                ) : filteredEjercicios.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-gray-200 p-8">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                        <Dumbbell className="w-8 h-8 text-blue-600" />
                      </div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">
                        {searchTerm || categoryFilter !== "all" 
                          ? "No se encontraron ejercicios" 
                          : "No hay ejercicios creados"}
                      </h3>
                      <p className="text-gray-600 mb-6 max-w-md mx-auto">
                        {searchTerm || categoryFilter !== "all" 
                          ? "Intenta con otros términos de búsqueda o ajusta los filtros" 
                          : "Crea ejercicios personalizados con instrucciones y multimedia para tus clientes"}
                      </p>

                      {!searchTerm && categoryFilter === "all" && (
                        <Button 
                          onClick={handleNewExercise}
                          className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 font-medium hover:scale-105"
                        >
                          <Plus className="w-5 h-5 mr-2" />
                          Crear Primer Ejercicio
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    {filteredEjercicios.map((ejercicio: any) => {
                      const getInitial = (name: string) => name.charAt(0).toUpperCase();
                      const getDifficultyColor = (nivel: string) => {
                        switch(nivel) {
                          case 'principiante': return 'bg-green-100 text-green-700 border-green-200';
                          case 'intermedio': return 'bg-amber-100 text-amber-700 border-amber-200';
                          case 'avanzado': return 'bg-red-100 text-red-700 border-red-200';
                          default: return 'bg-gray-100 text-gray-700 border-gray-200';
                        }
                      };

                      return (
                        <div key={ejercicio.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 hover:border-gray-200">
                          <div className="flex items-center gap-4">
                            {/* Avatar-style Initial */}
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-md">
                              {getInitial(ejercicio.nombre)}
                            </div>

                            {/* Exercise Info */}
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
                              
                              <div className="flex gap-2 mb-2">
                                <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full border border-blue-200 capitalize">
                                  {ejercicio.categoria?.replace('_', ' ')}
                                </span>
                                <span className={`px-3 py-1 text-xs font-medium rounded-full border capitalize ${getDifficultyColor(ejercicio.nivelDificultad)}`}>
                                  {ejercicio.nivelDificultad}
                                </span>
                              </div>
                              
                              <p className="text-gray-600 text-sm line-clamp-1 mb-3">
                                {ejercicio.instrucciones}
                              </p>
                              
                              <div className="flex items-center justify-between">
                                <div className="text-xs text-gray-500">
                                  {new Date(ejercicio.createdAt).toLocaleDateString('es-ES', { 
                                    day: 'numeric', 
                                    month: 'short' 
                                  })}
                                </div>
                                <div className="flex gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleViewExercise(ejercicio)}
                                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg px-3 py-1 text-xs font-medium"
                                  >
                                    Ver
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEditExercise(ejercicio)}
                                    className="text-gray-600 hover:text-gray-700 hover:bg-gray-50 rounded-lg px-3 py-1 text-xs font-medium"
                                  >
                                    <Edit className="w-3 h-3 mr-1" />
                                    Editar
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteExercise(ejercicio.id)}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg px-3 py-1 text-xs font-medium"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </TabsContent>

            <TabsContent value="routines" className="space-y-6">
              <div className="text-center py-12">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Gestión de Rutinas</h3>
                <p className="text-gray-600">Esta funcionalidad estará disponible próximamente</p>
              </div>
            </TabsContent>

            <TabsContent value="assignments" className="space-y-6">
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Asignaciones</h3>
                <p className="text-gray-600">Esta funcionalidad estará disponible próximamente</p>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Exercise Modal */}
        <ExerciseModal
          open={showExerciseDialog}
          onOpenChange={setShowExerciseDialog}
          form={ejercicioForm}
          onSubmit={handleExerciseSubmit}
          editingExercise={editingExercise}
          isPending={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
          onClose={() => {
            setShowExerciseDialog(false);
            setEditingExercise(null);
            ejercicioForm.reset();
          }}
        />

        {/* Exercise Detail Modal */}
        {selectedExercise && (
          <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader className="pb-4 border-b">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                    {selectedExercise.nombre.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-bold text-gray-900 mb-1">
                      {selectedExercise.nombre}
                    </DialogTitle>
                    <div className="flex gap-2">
                      <span className="px-3 py-1 bg-blue-50 text-blue-700 text-sm font-medium rounded-full border border-blue-200 capitalize">
                        {selectedExercise.categoria?.replace('_', ' ')}
                      </span>
                      <span className={`px-3 py-1 text-sm font-medium rounded-full border capitalize ${
                        selectedExercise.nivelDificultad === 'principiante' ? 'bg-green-100 text-green-700 border-green-200' :
                        selectedExercise.nivelDificultad === 'intermedio' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                        'bg-red-100 text-red-700 border-red-200'
                      }`}>
                        {selectedExercise.nivelDificultad}
                      </span>
                    </div>
                  </div>
                </div>
              </DialogHeader>

              <div className="py-6 space-y-6">
                {/* Media Section */}
                {(selectedExercise.videoUrl || selectedExercise.imagenUrl) && (
                  <div className="space-y-3">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <Camera className="w-5 h-5 text-blue-600" />
                      Multimedia
                    </h3>
                    <div className="bg-gray-100 rounded-xl overflow-hidden">
                      {selectedExercise.videoUrl ? (
                        <video 
                          controls 
                          className="w-full h-64 object-cover"
                          src={selectedExercise.videoUrl}
                        >
                          Tu navegador no soporta el elemento de video.
                        </video>
                      ) : selectedExercise.imagenUrl ? (
                        <img 
                          src={selectedExercise.imagenUrl} 
                          alt={selectedExercise.nombre}
                          className="w-full h-64 object-cover"
                        />
                      ) : null}
                    </div>
                  </div>
                )}

                {/* Exercise Type */}
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-blue-600" />
                    Tipo de Ejercicio
                  </h3>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <span className="px-4 py-2 bg-white text-gray-700 font-medium rounded-lg border capitalize">
                      {selectedExercise.tipoEjercicio}
                    </span>
                  </div>
                </div>

                {/* Instructions */}
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    Instrucciones
                  </h3>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {selectedExercise.instrucciones}
                    </p>
                  </div>
                </div>

                {/* Description */}
                {selectedExercise.descripcion && (
                  <div className="space-y-3">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <Info className="w-5 h-5 text-blue-600" />
                      Descripción Adicional
                    </h3>
                    <div className="bg-gray-50 rounded-xl p-4">
                      <p className="text-gray-700 leading-relaxed">
                        {selectedExercise.descripcion}
                      </p>
                    </div>
                  </div>
                )}

                {/* Creation Info */}
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-blue-600" />
                    Información
                  </h3>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-600">Creado el:</span>
                        <div className="text-gray-900">
                          {new Date(selectedExercise.createdAt).toLocaleDateString('es-ES', { 
                            year: 'numeric',
                            month: 'long', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600">Estado:</span>
                        <div className="text-green-600 font-medium">
                          {selectedExercise.activo ? 'Activo' : 'Inactivo'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <Button
                  onClick={() => {
                    setShowDetailModal(false);
                    handleEditExercise(selectedExercise);
                  }}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-3 rounded-xl"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Editar Ejercicio
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowDetailModal(false)}
                  className="px-6 py-3 rounded-xl"
                >
                  Cerrar
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </main>

      <TrainerBottomNavigation currentPath="/trainer-routines" />
    </div>
  );
}