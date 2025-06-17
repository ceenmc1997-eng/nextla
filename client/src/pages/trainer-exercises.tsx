import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import {
  Plus,
  Search,
  Filter,
  Play,
  Image as ImageIcon,
  Dumbbell,
  Target,
  Clock,
  Flame,
  Users,
  Edit,
  Trash2,
  Eye,
  Video,
  Upload
} from "lucide-react";

// Schema para ejercicios
const exerciseSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().min(1, "La descripción es requerida"),
  categoria: z.string().min(1, "La categoría es requerida"),
  equipoNecesario: z.array(z.string()).default([]),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  instrucciones: z.string().min(1, "Las instrucciones son requeridas"),
  videoUrl: z.string().optional(),
  imagenUrl: z.string().optional(),
  tipoEjercicio: z.string().default("fuerza"),
});

type Exercise = z.infer<typeof exerciseSchema> & {
  id: number;
  creadoPor: number;
  createdAt: string;
  activo: boolean;
};

export default function TrainerExercises() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterGroup, setFilterGroup] = useState("todos");
  const [filterDifficulty, setFilterDifficulty] = useState("todos");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  // Formulario para crear/editar ejercicios
  const form = useForm<z.infer<typeof exerciseSchema>>({
    resolver: zodResolver(exerciseSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      grupoMuscular: "",
      equipamiento: "",
      dificultad: "principiante",
      instrucciones: "",
      videoUrl: "",
      imagenUrl: "",
    },
  });

  // Query para obtener ejercicios
  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ["/api/ejercicios"],
    queryFn: async () => {
      const response = await apiRequest("/api/ejercicios");
      return response as Exercise[];
    },
  });

  // Mutation para crear ejercicio
  const createExerciseMutation = useMutation({
    mutationFn: async (data: z.infer<typeof exerciseSchema>) => {
      return await apiRequest("/api/ejercicios", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setIsCreateModalOpen(false);
      form.reset();
      toast({
        title: "Ejercicio creado",
        description: "El ejercicio se ha creado exitosamente.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo crear el ejercicio.",
        variant: "destructive",
      });
    },
  });

  // Mutation para editar ejercicio
  const editExerciseMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: z.infer<typeof exerciseSchema> }) => {
      return await apiRequest(`/api/ejercicios/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setIsEditModalOpen(false);
      setSelectedExercise(null);
      form.reset();
      toast({
        title: "Ejercicio actualizado",
        description: "El ejercicio se ha actualizado exitosamente.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el ejercicio.",
        variant: "destructive",
      });
    },
  });

  // Mutation para eliminar ejercicio
  const deleteExerciseMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/ejercicios/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({
        title: "Ejercicio eliminado",
        description: "El ejercicio se ha eliminado exitosamente.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo eliminar el ejercicio.",
        variant: "destructive",
      });
    },
  });

  // Filtrar ejercicios
  const filteredExercises = exercises.filter((exercise) => {
    const matchesSearch = exercise.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         exercise.descripcion.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGroup = filterGroup === "todos" || exercise.grupoMuscular === filterGroup;
    const matchesDifficulty = filterDifficulty === "todos" || exercise.dificultad === filterDifficulty;
    
    return matchesSearch && matchesGroup && matchesDifficulty;
  });

  // Manejar envío del formulario
  const onSubmit = (data: z.infer<typeof exerciseSchema>) => {
    if (selectedExercise) {
      editExerciseMutation.mutate({ id: selectedExercise.id, data });
    } else {
      createExerciseMutation.mutate(data);
    }
  };

  // Abrir modal de edición
  const openEditModal = (exercise: Exercise) => {
    setSelectedExercise(exercise);
    form.reset({
      nombre: exercise.nombre,
      descripcion: exercise.descripcion,
      grupoMuscular: exercise.grupoMuscular,
      equipamiento: exercise.equipamiento,
      dificultad: exercise.dificultad,
      instrucciones: exercise.instrucciones,
      videoUrl: exercise.videoUrl || "",
      imagenUrl: exercise.imagenUrl || "",
    });
    setIsEditModalOpen(true);
  };

  // Abrir modal de vista
  const openViewModal = (exercise: Exercise) => {
    setSelectedExercise(exercise);
    setIsViewModalOpen(true);
  };

  // Grupos musculares disponibles
  const muscleGroups = [
    "pecho", "espalda", "hombros", "brazos", "piernas", "abdomen", "glúteos", "cardio", "funcional"
  ];

  // Niveles de dificultad
  const difficultyLevels = ["principiante", "intermedio", "avanzado"];

  // Colores para dificultad
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "principiante": return "bg-green-100 text-green-800";
      case "intermedio": return "bg-yellow-100 text-yellow-800";
      case "avanzado": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  // Iconos para grupos musculares
  const getMuscleGroupIcon = (group: string) => {
    switch (group) {
      case "pecho": return "💪";
      case "espalda": return "🏋️";
      case "hombros": return "🤲";
      case "brazos": return "💪";
      case "piernas": return "🦵";
      case "abdomen": return "🏃";
      case "glúteos": return "🍑";
      case "cardio": return "❤️";
      case "funcional": return "⚡";
      default: return "🏋️";
    }
  };

  return (
    <div className="container mx-auto p-4 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500 rounded-xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">
                <Dumbbell className="h-6 w-6" />
              </div>
              Biblioteca de Ejercicios
            </h1>
            <p className="text-white/90 mt-2">
              Gestiona tu colección de ejercicios personalizados para crear rutinas efectivas
            </p>
          </div>
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button className="bg-white/20 hover:bg-white/30 text-white border-white/30">
                <Plus className="h-4 w-4 mr-2" />
                Nuevo Ejercicio
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Crear Nuevo Ejercicio</DialogTitle>
              </DialogHeader>
              <ExerciseForm
                form={form}
                onSubmit={onSubmit}
                isLoading={createExerciseMutation.isPending}
                muscleGroups={muscleGroups}
                difficultyLevels={difficultyLevels}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filtros y búsqueda */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Buscar ejercicios..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Select value={filterGroup} onValueChange={setFilterGroup}>
          <SelectTrigger>
            <SelectValue placeholder="Grupo muscular" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los grupos</SelectItem>
            {muscleGroups.map((group) => (
              <SelectItem key={group} value={group}>
                {getMuscleGroupIcon(group)} {group.charAt(0).toUpperCase() + group.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
          <SelectTrigger>
            <SelectValue placeholder="Dificultad" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todas las dificultades</SelectItem>
            {difficultyLevels.map((level) => (
              <SelectItem key={level} value={level}>
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{exercises.length}</div>
            <div className="text-sm text-gray-600">Total Ejercicios</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">
              {new Set(exercises.map(e => e.grupoMuscular)).size}
            </div>
            <div className="text-sm text-gray-600">Grupos Musculares</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">
              {exercises.filter(e => e.videoUrl).length}
            </div>
            <div className="text-sm text-gray-600">Con Video</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">
              {filteredExercises.length}
            </div>
            <div className="text-sm text-gray-600">Filtrados</div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de ejercicios */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredExercises.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Dumbbell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No se encontraron ejercicios
            </h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || filterGroup !== "todos" || filterDifficulty !== "todos"
                ? "Prueba ajustando los filtros de búsqueda"
                : "Crea tu primer ejercicio para comenzar"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredExercises.map((exercise) => (
            <Card key={exercise.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <span className="text-xl">{getMuscleGroupIcon(exercise.grupoMuscular)}</span>
                      {exercise.nombre}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge className={getDifficultyColor(exercise.dificultad)}>
                        {exercise.dificultad}
                      </Badge>
                      <Badge variant="outline">
                        {exercise.grupoMuscular}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {exercise.videoUrl && (
                      <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
                        <Video className="h-3 w-3 text-red-600" />
                      </div>
                    )}
                    {exercise.imagenUrl && (
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                        <ImageIcon className="h-3 w-3 text-blue-600" />
                      </div>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                  {exercise.descripcion}
                </p>
                <div className="text-xs text-gray-500 mb-4">
                  <strong>Equipamiento:</strong> {exercise.equipamiento}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openViewModal(exercise)}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Ver
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(exercise)}
                    >
                      <Edit className="h-3 w-3 mr-1" />
                      Editar
                    </Button>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteExerciseMutation.mutate(exercise.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal de edición */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Ejercicio</DialogTitle>
          </DialogHeader>
          <ExerciseForm
            form={form}
            onSubmit={onSubmit}
            isLoading={editExerciseMutation.isPending}
            muscleGroups={muscleGroups}
            difficultyLevels={difficultyLevels}
          />
        </DialogContent>
      </Dialog>

      {/* Modal de vista */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="text-2xl">{selectedExercise ? getMuscleGroupIcon(selectedExercise.grupoMuscular) : ""}</span>
              {selectedExercise?.nombre}
            </DialogTitle>
          </DialogHeader>
          {selectedExercise && (
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <Badge className={getDifficultyColor(selectedExercise.dificultad)}>
                  {selectedExercise.dificultad}
                </Badge>
                <Badge variant="outline">
                  {selectedExercise.grupoMuscular}
                </Badge>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Descripción</h4>
                <p className="text-gray-600">{selectedExercise.descripcion}</p>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Equipamiento</h4>
                <p className="text-gray-600">{selectedExercise.equipamiento}</p>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Instrucciones</h4>
                <p className="text-gray-600 whitespace-pre-wrap">{selectedExercise.instrucciones}</p>
              </div>
              
              {selectedExercise.videoUrl && (
                <div>
                  <h4 className="font-semibold mb-2">Video</h4>
                  <div className="bg-gray-100 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">URL: {selectedExercise.videoUrl}</p>
                  </div>
                </div>
              )}
              
              {selectedExercise.imagenUrl && (
                <div>
                  <h4 className="font-semibold mb-2">Imagen</h4>
                  <div className="bg-gray-100 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">URL: {selectedExercise.imagenUrl}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Componente del formulario de ejercicio
function ExerciseForm({
  form,
  onSubmit,
  isLoading,
  muscleGroups,
  difficultyLevels
}: {
  form: any;
  onSubmit: (data: any) => void;
  isLoading: boolean;
  muscleGroups: string[];
  difficultyLevels: string[];
}) {
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="nombre"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre del Ejercicio</FormLabel>
                <FormControl>
                  <Input placeholder="Ej: Press de banca" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="grupoMuscular"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Grupo Muscular</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un grupo" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {muscleGroups.map((group) => (
                      <SelectItem key={group} value={group}>
                        {group.charAt(0).toUpperCase() + group.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="descripcion"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Describe brevemente el ejercicio..."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="equipamiento"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Equipamiento</FormLabel>
                <FormControl>
                  <Input placeholder="Ej: Mancuernas, barra" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="dificultad"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Dificultad</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona dificultad" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {difficultyLevels.map((level) => (
                      <SelectItem key={level} value={level}>
                        {level.charAt(0).toUpperCase() + level.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="instrucciones"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Instrucciones</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Explica paso a paso cómo realizar el ejercicio..."
                  rows={4}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="videoUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>URL del Video (Opcional)</FormLabel>
                <FormControl>
                  <Input placeholder="https://..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="imagenUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>URL de la Imagen (Opcional)</FormLabel>
                <FormControl>
                  <Input placeholder="https://..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Guardando..." : "Guardar Ejercicio"}
          </Button>
        </div>
      </form>
    </Form>
  );
}