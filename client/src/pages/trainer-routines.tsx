import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { type Rutina } from "@shared/schema";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  Target, 
  Dumbbell, 
  Users,
  Eye,
  Edit,
  Trash2
} from "lucide-react";

const routineFormSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().min(1, "La descripción es requerida"),
  dificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  tiempoEstimado: z.number().min(1, "El tiempo debe ser mayor a 0"),
  esPublica: z.boolean().default(false),
  ejercicios: z.array(z.object({
    ejercicioId: z.number(),
    series: z.number(),
    repeticiones: z.string(),
    peso: z.number().optional(),
    tiempoDescanso: z.number().optional(),
    notas: z.string().optional()
  }))
});

type RoutineFormData = z.infer<typeof routineFormSchema>;

export default function TrainerRoutinesPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState<string>("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: rutinas = [], isLoading: loadingRoutines } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user
  });

  // Form
  const form = useForm<RoutineFormData>({
    resolver: zodResolver(routineFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      dificultad: "intermedio",
      tiempoEstimado: 60,
      esPublica: false,
      ejercicios: []
    }
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="container mx-auto p-4 space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold mb-2">Gestión de Rutinas</h1>
                  <p className="text-gray-600">Crea y administra rutinas de ejercicio para tus clientes</p>
                </div>
                <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center">
                  <Dumbbell className="w-8 h-8 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Controles */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar rutinas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Dificultad" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="principiante">Principiante</SelectItem>
                  <SelectItem value="intermedio">Intermedio</SelectItem>
                  <SelectItem value="avanzado">Avanzado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nueva Rutina
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Crear Nueva Rutina</DialogTitle>
                  <DialogDescription>
                    Diseña una rutina de ejercicios personalizada
                  </DialogDescription>
                </DialogHeader>
                <div className="p-4">
                  <p className="text-center text-muted-foreground">
                    Funcionalidad en desarrollo
                  </p>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Lista de rutinas */}
          <div className="grid gap-4">
            {loadingRoutines ? (
              <div className="text-center py-8">Cargando rutinas...</div>
            ) : !rutinas || rutinas.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Dumbbell className="mx-auto h-12 w-12 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No hay rutinas creadas</h3>
                <p>Comienza creando tu primera rutina de ejercicios</p>
              </div>
            ) : (
              rutinas.map((rutina: Rutina) => (
                <Card key={rutina.id} className="border border-border hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg mb-2">{rutina.nombre}</h3>
                        <p className="text-muted-foreground mb-3">{rutina.descripcion}</p>

                        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                          <div className="flex items-center gap-1">
                            <Target className="h-4 w-4" />
                            {rutina.dificultad}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {rutina.tiempoEstimado} min
                          </div>
                          {rutina.esPublica && (
                            <Badge variant="secondary" className="text-xs">
                              Pública
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          Ver
                        </Button>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4 mr-1" />
                          Editar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/routines" />
    </div>
  );
}