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
  Filter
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
  videoUrl: z.string().optional(),
  imagenUrl: z.string().optional()
});

type EjercicioForm = z.infer<typeof ejercicioSchema>;

export default function TrainerRoutines() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados
  const [activeTab, setActiveTab] = useState<'exercises' | 'routines' | 'assignments'>('exercises');
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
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
    mutationFn: async (data: EjercicioForm) => {
      console.log("🚀 Creating exercise with data:", data);
      const response = await fetch("/api/ejercicios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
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
    mutationFn: async ({ id, data }: { id: number; data: EjercicioForm }) => {
      console.log("🚀 Updating exercise with data:", data);
      const response = await fetch(`/api/ejercicios/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <MobileHeader user={user} />
      
      <main className="container mx-auto px-4 py-6 pb-20">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  Gestión de Entrenamientos
                </h1>
                <p className="text-gray-600">
                  Administra ejercicios, rutinas y asignaciones para tus clientes
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  onClick={handleNewExercise}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Nuevo Ejercicio
                </Button>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ejercicios</CardTitle>
                <Dumbbell className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{Array.isArray(ejercicios) ? ejercicios.length : 0}</div>
                <p className="text-xs text-muted-foreground">
                  Total disponibles
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Rutinas</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">0</div>
                <p className="text-xs text-muted-foreground">
                  Rutinas creadas
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Asignaciones</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">0</div>
                <p className="text-xs text-muted-foreground">
                  Rutinas asignadas
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Progreso</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">+12%</div>
                <p className="text-xs text-muted-foreground">
                  vs mes anterior
                </p>
              </CardContent>
            </Card>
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
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar ejercicios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                
                <div className="flex gap-2">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">Todas las categorías</option>
                    <option value="pecho">Pecho</option>
                    <option value="espalda">Espalda</option>
                    <option value="hombros">Hombros</option>
                    <option value="biceps">Bíceps</option>
                    <option value="triceps">Tríceps</option>
                    <option value="abdomen">Abdomen</option>
                    <option value="gluteos">Glúteos</option>
                    <option value="cuadriceps">Cuádriceps</option>
                    <option value="isquiotibiales">Isquiotibiales</option>
                    <option value="pantorrillas">Pantorrillas</option>
                  </select>
                </div>
              </div>

              {/* Exercise List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ejerciciosLoading ? (
                  <div className="col-span-full text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-2 text-gray-600">Cargando ejercicios...</p>
                  </div>
                ) : filteredEjercicios.length === 0 ? (
                  <div className="col-span-full text-center py-12">
                    <Dumbbell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {searchTerm || categoryFilter !== "all" ? "No se encontraron ejercicios" : "No hay ejercicios"}
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {searchTerm || categoryFilter !== "all" 
                        ? "Intenta con otros términos de búsqueda" 
                        : "Comienza creando tu primer ejercicio"}
                    </p>
                    {!searchTerm && categoryFilter === "all" && (
                      <Button onClick={handleNewExercise}>
                        <Plus className="w-4 h-4 mr-2" />
                        Crear Ejercicio
                      </Button>
                    )}
                  </div>
                ) : (
                  filteredEjercicios.map((ejercicio: any) => (
                    <Card key={ejercicio.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="text-lg mb-2">{ejercicio.nombre}</CardTitle>
                            <div className="flex gap-2 mb-2">
                              <Badge variant="secondary" className="capitalize">
                                {ejercicio.categoria?.replace('_', ' ')}
                              </Badge>
                              <Badge variant="outline" className="capitalize">
                                {ejercicio.nivelDificultad}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                          {ejercicio.instrucciones}
                        </p>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditExercise(ejercicio)}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Editar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteExercise(ejercicio.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Eliminar
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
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
      </main>

      <TrainerBottomNavigation currentPath="/trainer-routines" />
    </div>
  );
}