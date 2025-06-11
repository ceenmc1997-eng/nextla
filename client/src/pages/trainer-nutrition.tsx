import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertDietaSchema, type InsertDieta } from "@shared/schema";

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
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  Search, 
  Filter, 
  Users,
  Eye,
  Edit,
  Trash2,
  ChefHat,
  Apple,
  Calendar,
  Target,
  Utensils,
  Clock,
  Save,
  X,
  CheckCircle,
  AlertCircle,
  Dumbbell,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Activity,
  TrendingUp
} from "lucide-react";

// Schema para comidas individuales
const comidaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  tipo: z.enum(["desayuno", "almuerzo", "merienda", "cena"]),
  calorias: z.number().min(0),
  proteinas: z.number().min(0),
  carbohidratos: z.number().min(0),
  grasas: z.number().min(0),
  ingredientes: z.array(z.string()),
  instrucciones: z.string().optional(),
  dia: z.number().min(1).max(7)
});

// Tipos de comida para cada día
const tiposComida = ["desayuno", "almuerzo", "merienda", "cena"] as const;
const diasSemana = [
  { id: 1, nombre: "Lunes" },
  { id: 2, nombre: "Martes" },
  { id: 3, nombre: "Miércoles" },
  { id: 4, nombre: "Jueves" },
  { id: 5, nombre: "Viernes" },
  { id: 6, nombre: "Sábado" },
  { id: 7, nombre: "Domingo" }
];

// Componente principal de Trainer Nutrition
export default function TrainerNutrition() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDiet, setSelectedDiet] = useState(null);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [dietModalView, setDietModalView] = useState<'weekly' | 'calendar' | 'detailed'>('weekly');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Verificar autenticación
  if (!user) {
    return <div>Cargando...</div>;
  }

  if (user.rol !== 'entrenador') {
    setLocation('/dashboard');
    return null;
  }

  // Consultas
  const { data: dietas = [], isLoading: isLoadingDietas } = useQuery({
    queryKey: ['/api/dietas'],
    queryFn: () => apiRequest<any[]>('/api/dietas')
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ['/api/usuarios'],
    queryFn: () => apiRequest<any[]>('/api/usuarios')
  });

  const { data: asignaciones = [] } = useQuery({
    queryKey: ['/api/dietas/asignaciones'],
    queryFn: () => apiRequest<any[]>('/api/dietas/asignaciones')
  });

  // Filtrar dietas
  const filteredDietas = dietas.filter(dieta =>
    dieta.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dieta.descripcion?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="p-4">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-br from-green-50 to-teal-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-green-200">
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-bold mb-2">Planes Nutricionales</h1>
                    <p className="text-gray-600">Gestiona y asigna dietas personalizadas</p>
                  </div>
                  <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center">
                    <Apple className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </div>

            {/* Estadísticas */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Dietas</p>
                      <p className="text-2xl font-bold">{dietas.length}</p>
                    </div>
                    <ChefHat className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Asignaciones</p>
                      <p className="text-2xl font-bold">{asignaciones.filter(a => a.activa).length}</p>
                    </div>
                    <Users className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Usuarios Activos</p>
                      <p className="text-2xl font-bold">
                        {new Set(asignaciones.filter(a => a.activa).map(a => a.usuarioId)).size}
                      </p>
                    </div>
                    <Activity className="h-8 w-8 text-purple-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Promedio Cal/día</p>
                      <p className="text-2xl font-bold">
                        {Math.round(dietas.reduce((acc, d) => acc + (d.objetivoCaloriasdiarias || 0), 0) / Math.max(dietas.length, 1))}
                      </p>
                    </div>
                    <Target className="h-8 w-8 text-orange-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Barra de búsqueda */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar dietas por nombre o descripción..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Lista de dietas */}
            {isLoadingDietas ? (
              <div className="text-center py-8">Cargando dietas...</div>
            ) : (
              <div className="grid gap-4">
                {filteredDietas.map((dieta) => {
                  const usuariosAsignados = asignaciones
                    .filter(a => a.dietaId === dieta.id && a.activa)
                    .map(a => a.usuarioId);

                  return (
                    <Card key={dieta.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold mb-2">{dieta.nombre}</h3>
                            <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                              {dieta.descripcion}
                            </p>

                            <div className="flex flex-wrap gap-3 text-sm text-gray-500 mb-4">
                              <div className="flex items-center">
                                <Target className="w-4 h-4 mr-1" />
                                {dieta.objetivoCaloriasdiarias} cal/día
                              </div>
                              <div className="flex items-center">
                                <Calendar className="w-4 h-4 mr-1" />
                                {dieta.duracionDias || 7} días
                              </div>
                              <div className="flex items-center">
                                <Users className="w-4 h-4 mr-1" />
                                {usuariosAsignados.length} asignados
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedDiet(dieta);
                                setDietModalView('weekly');
                              }}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              Ver
                            </Button>

                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedDiet(dieta);
                                setShowAssignModal(true);
                              }}
                            >
                              <Users className="w-4 h-4 mr-1" />
                              Asignar
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {filteredDietas.length === 0 && !isLoadingDietas && (
              <div className="text-center py-12">
                <ChefHat className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {searchTerm ? 'No se encontraron dietas' : 'No hay dietas creadas'}
                </h3>
                <p className="text-gray-600">
                  {searchTerm 
                    ? 'Intenta con otro término de búsqueda'
                    : 'Comienza creando tu primera dieta para tus usuarios'
                  }
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <TrainerBottomNavigation />

      {/* Modal de detalles de dieta */}
      <Dialog open={!!selectedDiet && !showAssignModal} onOpenChange={() => setSelectedDiet(null)}>
        <DialogContent className="w-full h-full max-w-none max-h-none dialog-content-mobile">
          <div className="flex flex-col h-full bg-gray-50">
            <DialogHeader className="flex-shrink-0 bg-white border-b border-gray-200 p-4 pt-8 sm:p-6 sm:pt-6">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <DialogTitle className="text-lg font-bold text-gray-900 line-clamp-1">
                    {selectedDiet?.nombre}
                  </DialogTitle>
                  <DialogDescription className="text-sm text-gray-600 mt-1 line-clamp-2">
                    {selectedDiet?.descripcion}
                  </DialogDescription>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedDiet(null)}
                  className="flex-shrink-0 ml-4"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </DialogHeader>

            <div className="flex-shrink-0 bg-white border-b border-gray-200 p-4">
              <Tabs value={dietModalView} onValueChange={(value: any) => setDietModalView(value)}>
                <TabsList className="diet-modal-tabs">
                  <div className="diet-modal-tabs-list">
                    <TabsTrigger value="weekly" className="diet-modal-tab-trigger">
                      <Activity className="diet-modal-tab-icon" />
                      <span className="diet-modal-tab-text">Vista Semanal</span>
                    </TabsTrigger>
                    <TabsTrigger value="calendar" className="diet-modal-tab-trigger">
                      <Calendar className="diet-modal-tab-icon" />
                      <span className="diet-modal-tab-text">Calendario</span>
                    </TabsTrigger>
                    <TabsTrigger value="detailed" className="diet-modal-tab-trigger">
                      <Eye className="diet-modal-tab-icon" />
                      <span className="diet-modal-tab-text">Detallada</span>
                    </TabsTrigger>
                  </div>
                </TabsList>
              </Tabs>
            </div>

            <div className="flex-1 overflow-y-auto p-4 touch-scroll">
              {selectedDiet && (
                <div className="space-y-4">
                  <div className="bg-white rounded-lg p-4 border">
                    <h4 className="font-semibold mb-2">Información de la Dieta</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Calorías objetivo:</span>
                        <p className="font-medium">{selectedDiet.objetivoCaloriasdiarias} cal/día</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Duración:</span>
                        <p className="font-medium">{selectedDiet.duracionDias || 7} días</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de asignación */}
      <Dialog open={showAssignModal} onOpenChange={setShowAssignModal}>
        <DialogContent className="w-full h-full max-w-none max-h-none dialog-content-mobile">
          {selectedDiet && (
            <AssignmentModal
              selectedDiet={selectedDiet}
              usuarios={usuarios}
              asignaciones={asignaciones}
              onClose={() => setShowAssignModal(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Componente para modal de asignación
function AssignmentModal({ 
  selectedDiet, 
  usuarios, 
  asignaciones,
  onClose
}: {
  selectedDiet: any;
  usuarios: any[];
  asignaciones: any[];
  onClose: () => void;
}) {
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  const usuariosAsignados = asignaciones
    .filter((a: any) => a.dietaId === selectedDiet?.id && a.activa)
    .map((a: any) => a.usuarioId);

  const usuariosDisponibles = usuarios.filter((u: any) => {
    if (u.rol !== 'usuario' || usuariosAsignados.includes(u.id)) return false;

    const matchesSearch = u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         u.email.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  const handleAssign = async () => {
    if (selectedUsers.length === 0) {
      toast({
        title: "Selección requerida",
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Función en desarrollo",
      description: "La asignación de dietas estará disponible próximamente",
    });
  };

  return (
    <div className="flex flex-col h-full w-full bg-white">
      <div className="p-4 pt-8 border-b">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold">Asignar Dieta</h3>
            <p className="text-sm text-gray-600">{selectedDiet?.nombre}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Buscar usuarios..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-3">
          {usuariosDisponibles.map((usuario: any) => (
            <div
              key={usuario.id}
              className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                selectedUsers.includes(usuario.id)
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-blue-300'
              }`}
              onClick={() => {
                if (selectedUsers.includes(usuario.id)) {
                  setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                } else {
                  setSelectedUsers([...selectedUsers, usuario.id]);
                }
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">{usuario.nombre}</h4>
                  <p className="text-sm text-gray-600">{usuario.email}</p>
                </div>
                {selectedUsers.includes(usuario.id) && (
                  <Check className="h-5 w-5 text-blue-500" />
                )}
              </div>
            </div>
          ))}

          {usuariosDisponibles.length === 0 && (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {searchTerm ? 'No se encontraron usuarios' : 'No hay usuarios disponibles para asignar'}
              </p>
            </div>
          )}
        </div>
      </div>

      {selectedUsers.length > 0 && (
        <div className="p-4 border-t bg-gray-50">
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setSelectedUsers([])} className="flex-1">
              Cancelar
            </Button>
            <Button onClick={handleAssign} className="flex-1">
              Asignar a {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}