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
            {/* Header del modal */}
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

            {/* Navegación de vistas */}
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

            {/* Contenido del modal */}
            <div className="flex-1 overflow-y-auto p-4 touch-scroll">
              {selectedDiet && (
                <>
                  {dietModalView === 'weekly' && <WeeklyView selectedDiet={selectedDiet} />}
                  {dietModalView === 'calendar' && <CalendarView selectedDiet={selectedDiet} />}
                  {dietModalView === 'detailed' && <DetailedView selectedDiet={selectedDiet} />}
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de asignación */}
      <Dialog open={showAssignModal} onOpenChange={setShowAssignModal}>
        <DialogContent className="w-full h-full max-w-none max-h-none dialog-content-mobile">
          {selectedDiet && (
            <ProfessionalAssignmentModal
              selectedDiet={selectedDiet}
              usuarios={usuarios}
              asignaciones={asignaciones}
              selectedUsers={selectedUsers}
              setSelectedUsers={setSelectedUsers}
              onClose={() => setShowAssignModal(false)}
              onAssign={() => {}}
              onUnassign={() => {}}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Componente profesional para asignación de dietas con diseño mejorado
function ProfessionalAssignmentModal({ 
  selectedDiet, 
  usuarios, 
  asignaciones,
  selectedUsers, 
  setSelectedUsers, 
  onClose, 
  onAssign,
  onUnassign 
}: {
  selectedDiet: any;
  usuarios: any[];
  asignaciones: any[];
  selectedUsers: number[];
  setSelectedUsers: (users: number[]) => void;
  onClose: () => void;
  onAssign: (userIds: number[]) => Promise<void>;
  onUnassign: (userIds: number[]) => Promise<void>;
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'assign' | 'manage'>('assign');
  const [filterBy, setFilterBy] = useState<'all' | 'objective' | 'activity'>('all');

  // Obtener usuarios ya asignados a esta dieta
  const usuariosAsignados = asignaciones
    .filter((a: any) => a.dietaId === selectedDiet?.id && a.activa)
    .map((a: any) => a.usuarioId);

  // Filtrar usuarios disponibles con lógica mejorada
  const usuariosDisponibles = usuarios.filter((u: any) => {
    if (u.rol !== 'usuario' || usuariosAsignados.includes(u.id)) return false;
    
    const matchesSearch = u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         u.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filterBy === 'objective') {
      return matchesSearch && ['perder_peso', 'ganar_masa'].includes(u.objetivo);
    } else if (filterBy === 'activity') {
      return matchesSearch && ['medio', 'alto', 'muy_activo'].includes(u.nivelActividad);
    }
    
    return matchesSearch;
  });

  // Usuarios actualmente asignados con filtro
  const usuariosConDieta = usuarios.filter((u: any) => 
    usuariosAsignados.includes(u.id) &&
    (u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
     u.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleAssign = async () => {
    if (selectedUsers.length === 0) {
      toast({
        title: "⚠️ Selección requerida",
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      await onAssign(selectedUsers);
      toast({
        title: "✅ Dieta asignada exitosamente",
        description: `La dieta "${selectedDiet?.nombre}" ha sido asignada a ${selectedUsers.length} usuario(s)`,
      });
      setSelectedUsers([]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUnassign = async () => {
    if (selectedUsers.length === 0) {
      toast({
        title: "⚠️ Selección requerida", 
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      await onUnassign(selectedUsers);
      toast({
        title: "✅ Dieta desasignada exitosamente",
        description: `La dieta ha sido removida de ${selectedUsers.length} usuario(s)`,
      });
      setSelectedUsers([]);
    } finally {
      setIsProcessing(false);
    }
  };

  const getObjectiveIcon = (objetivo: string) => {
    switch (objetivo) {
      case 'perder_peso': return '🔥';
      case 'ganar_masa': return '💪';
      case 'mantenimiento': return '⚖️';
      default: return '🎯';
    }
  };

  const getActivityColor = (nivel: string) => {
    switch (nivel) {
      case 'bajo': return 'bg-gray-100 text-gray-700 border-gray-300';
      case 'medio': return 'bg-blue-100 text-blue-700 border-blue-300';
      case 'alto': return 'bg-green-100 text-green-700 border-green-300';
      case 'muy_activo': return 'bg-purple-100 text-purple-700 border-purple-300';
      default: return 'bg-gray-100 text-gray-500 border-gray-300';
    }
  };

  const getCompatibilityScore = (usuario: any) => {
    let score = 0;
    const dietObjective = selectedDiet?.objetivoCaloriasdiarias || 2000;
    
    // Compatibilidad por objetivo
    if (usuario.objetivo === 'perder_peso' && dietObjective < 1800) score += 3;
    else if (usuario.objetivo === 'ganar_masa' && dietObjective > 2200) score += 3;
    else if (usuario.objetivo === 'mantenimiento' && dietObjective >= 1800 && dietObjective <= 2200) score += 3;
    else score += 1;
    
    // Compatibilidad por nivel de actividad
    if (usuario.nivelActividad === 'muy_activo' && dietObjective > 2000) score += 2;
    else if (usuario.nivelActividad === 'medio' && dietObjective >= 1600 && dietObjective <= 2200) score += 2;
    else score += 1;
    
    return Math.min(score, 5);
  };

  const getCompatibilityBadge = (score: number) => {
    if (score >= 4) return { text: 'Alta Compatibilidad', class: 'bg-green-500 text-white' };
    if (score >= 3) return { text: 'Media Compatibilidad', class: 'bg-yellow-500 text-white' };
    return { text: 'Baja Compatibilidad', class: 'bg-red-500 text-white' };
  };

  return (
    <div className="flex flex-col h-full w-full bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header profesional mejorado */}
      <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 p-4 pt-8 sm:p-6 sm:pt-6 text-white relative overflow-hidden flex-shrink-0">
        {/* Efectos decorativos mejorados */}
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-4 right-4 w-24 h-24 bg-white rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-2 left-2 w-20 h-20 bg-pink-200 rounded-full blur-2xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 w-16 h-16 bg-blue-200 rounded-full blur-xl animate-pulse delay-500"></div>
        </div>

        <div className="relative z-10">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-start gap-4 flex-1 min-w-0">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-3xl flex items-center justify-center flex-shrink-0 shadow-lg">
                <Users className="h-8 w-8 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-2xl font-bold mb-3 leading-tight">Gestión de Asignaciones</h3>
                <div className="bg-white/20 backdrop-blur rounded-lg p-3 border border-white/30">
                  <p className="text-white/95 text-sm font-medium leading-tight line-clamp-2">
                    📋 "{selectedDiet?.nombre}"
                  </p>
                  <p className="text-white/80 text-xs mt-1">
                    {selectedDiet?.descripcion && selectedDiet.descripcion.length > 60 
                      ? selectedDiet.descripcion.substring(0, 60) + "..." 
                      : selectedDiet?.descripcion
                    }
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-12 h-12 bg-white/15 backdrop-blur hover:bg-white/25 rounded-full flex items-center justify-center transition-all duration-300 flex-shrink-0 hover:scale-110 shadow-lg"
            >
              <X className="w-6 h-6 text-white" />
            </button>
          </div>

          {/* Información de la dieta mejorada */}
          <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-5 border border-white/30 shadow-lg">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Target className="h-6 w-6 text-white" />
                </div>
                <div className="text-xl font-bold">{selectedDiet?.objetivoCaloriasdiarias}</div>
                <div className="text-white/90 text-xs font-medium">Calorías/día</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                <div className="text-xl font-bold">{selectedDiet?.duracionDias || 7}</div>
                <div className="text-white/90 text-xs font-medium">Días de plan</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
                <div className="text-xl font-bold">{usuariosAsignados.length}</div>
                <div className="text-white/90 text-xs font-medium">Ya asignados</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Plus className="h-6 w-6 text-white" />
                </div>
                <div className="text-xl font-bold">{usuariosDisponibles.length}</div>
                <div className="text-white/90 text-xs font-medium">Disponibles</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navegación por pestañas mejorada */}
      <div className="bg-white/80 backdrop-blur border-b border-gray-200 px-4 sm:px-6 shadow-sm">
        <div className="flex">
          <button
            onClick={() => {
              setActiveTab('assign');
              setSelectedUsers([]);
              setSearchTerm('');
            }}
            className={`flex-1 py-5 px-6 text-sm font-semibold border-b-3 transition-all duration-300 relative ${
              activeTab === 'assign'
                ? 'border-indigo-500 text-indigo-600 bg-white shadow-sm'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-3">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                activeTab === 'assign' ? 'bg-indigo-100' : 'bg-gray-100'
              }`}>
                <Plus className={`h-4 w-4 ${activeTab === 'assign' ? 'text-indigo-600' : 'text-gray-500'}`} />
              </div>
              <div className="text-left">
                <div className="font-bold">Asignar Nuevos</div>
                <div className="text-xs opacity-75">{usuariosDisponibles.length} disponibles</div>
              </div>
            </div>
            {activeTab === 'assign' && (
              <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-indigo-500 rounded-t-full"></div>
            )}
          </button>
          <button
            onClick={() => {
              setActiveTab('manage');
              setSelectedUsers([]);
              setSearchTerm('');
            }}
            className={`flex-1 py-5 px-6 text-sm font-semibold border-b-3 transition-all duration-300 relative ${
              activeTab === 'manage'
                ? 'border-purple-500 text-purple-600 bg-white shadow-sm'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-3">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                activeTab === 'manage' ? 'bg-purple-100' : 'bg-gray-100'
              }`}>
                <Users className={`h-4 w-4 ${activeTab === 'manage' ? 'text-purple-600' : 'text-gray-500'}`} />
              </div>
              <div className="text-left">
                <div className="font-bold">Gestionar Asignados</div>
                <div className="text-xs opacity-75">{usuariosConDieta.length} asignados</div>
              </div>
            </div>
            {activeTab === 'manage' && (
              <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-purple-500 rounded-t-full"></div>
            )}
          </button>
        </div>
      </div>

      {/* Barra de búsqueda y filtros mejorada */}
      <div className="p-4 sm:p-6 bg-white/90 backdrop-blur border-b border-gray-200">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Búsqueda mejorada */}
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Buscar por nombre, email o características..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-12 border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-xl text-base bg-white/80 backdrop-blur"
            />
          </div>
          
          {/* Filtros mejorados */}
          {activeTab === 'assign' && (
            <div className="flex gap-3">
              <Select value={filterBy} onValueChange={(value: any) => setFilterBy(value)}>
                <SelectTrigger className="w-52 h-12 border-gray-300 rounded-xl bg-white/80 backdrop-blur">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los usuarios</SelectItem>
                  <SelectItem value="objective">Con objetivos específicos</SelectItem>
                  <SelectItem value="activity">Alta actividad física</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        
        {/* Estadísticas de filtrado mejoradas */}
        <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-gray-200">
          <div className="text-sm text-gray-700 font-medium">
            📊 <span className="font-bold text-indigo-600">
              {activeTab === 'assign' ? usuariosDisponibles.length : usuariosConDieta.length}
            </span> usuarios {activeTab === 'assign' ? 'disponibles' : 'asignados'}
          </div>
          {searchTerm && (
            <div className="text-sm bg-indigo-100 text-indigo-700 px-3 py-2 rounded-full border border-indigo-200">
              🔍 Filtrado por: "{searchTerm}"
            </div>
          )}
          {filterBy !== 'all' && activeTab === 'assign' && (
            <div className="text-sm bg-purple-100 text-purple-700 px-3 py-2 rounded-full border border-purple-200">
              🎯 {filterBy === 'objective' ? 'Objetivos específicos' : 'Alta actividad'}
            </div>
          )}
        </div>
      </div>

      {/* Contenido principal mejorado */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-gradient-to-br from-white to-gray-50" style={{
        WebkitOverflowScrolling: 'touch',
        overscrollBehavior: 'contain'
      }}>
        {activeTab === 'assign' ? (
          <div className="space-y-6">
            {/* Header de asignación mejorado */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg">
                    <Plus className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-gray-900">Usuarios Disponibles</h4>
                    <p className="text-gray-600 text-sm">
                      Selecciona usuarios para asignar la dieta. Los más compatibles aparecen primero.
                    </p>
                  </div>
                </div>
                {selectedUsers.length > 0 && (
                  <div className="bg-indigo-100 text-indigo-800 px-4 py-2 rounded-xl border border-indigo-200 font-medium">
                    {selectedUsers.length} seleccionado{selectedUsers.length !== 1 ? 's' : ''}
                  </div>
                )}
              </div>
              
              {usuariosDisponibles.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (selectedUsers.length === usuariosDisponibles.length) {
                        setSelectedUsers([]);
                      } else {
                        setSelectedUsers(usuariosDisponibles.map(u => u.id));
                      }
                    }}
                    className="border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    {selectedUsers.length === usuariosDisponibles.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
                  </Button>
                </div>
              )}
            </div>

            {/* Lista de usuarios disponibles mejorada */}
            {usuariosDisponibles.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {usuariosDisponibles.map((usuario: any) => (
                  <div
                    key={usuario.id}
                    className={`p-5 rounded-2xl border-2 transition-all duration-300 cursor-pointer hover:shadow-lg transform hover:scale-[1.02] ${
                      selectedUsers.includes(usuario.id)
                        ? 'border-indigo-500 bg-gradient-to-br from-indigo-50 to-blue-50 shadow-lg scale-[1.02]'
                        : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-md'
                    }`}
                    onClick={() => {
                      if (selectedUsers.includes(usuario.id)) {
                        setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                      } else {
                        setSelectedUsers([...selectedUsers, usuario.id]);
                      }
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="relative">
                        <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                          {usuario.nombre.charAt(0).toUpperCase()}
                        </div>
                        {selectedUsers.includes(usuario.id) && (
                          <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white">
                            <Check className="h-3 w-3 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1 min-w-0">
                              <h5 className="font-bold text-gray-900 truncate text-lg">{usuario.nombre}</h5>
                              <p className="text-sm text-gray-600 truncate">{usuario.email}</p>
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <div className="flex items-center gap-3">
                              <span className="text-xl">{getObjectiveIcon(usuario.objetivo)}</span>
                              <div className="flex-1">
                                <span className="text-sm text-gray-700 font-medium capitalize">
                                  {usuario.objetivo?.replace('_', ' ') || 'Sin objetivo definido'}
                                </span>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-3">
                              <Activity className="h-4 w-4 text-gray-500" />
                              <span className={`text-xs px-3 py-1 rounded-full border font-medium ${getActivityColor(usuario.nivelActividad)}`}>
                                {usuario.nivelActividad || 'No definido'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-16">
                    <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Users className="w-10 h-10 text-gray-400" />
                    </div>
                    <h5 className="text-xl font-bold text-gray-900 mb-3">
                      {searchTerm ? 'No se encontraron usuarios' : 'Todos los usuarios ya tienen esta dieta'}
                    </h5>
                    <p className="text-gray-600 max-w-md mx-auto leading-relaxed">
                      {searchTerm 
                        ? 'Intenta con otro término de búsqueda o ajusta los filtros para encontrar usuarios específicos.'
                        : 'Todos los usuarios disponibles ya tienen esta dieta asignada. Revisa la pestaña "Gestionar Asignados" para ver los usuarios con esta dieta.'
                      }
                    </p>
                  </div>
                )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header de gestión mejorado */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                    <Users className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-gray-900">Usuarios con Dieta Asignada</h4>
                    <p className="text-gray-600 text-sm">
                      Gestiona los usuarios que actualmente tienen esta dieta nutricional.
                    </p>
                  </div>
                </div>
                {selectedUsers.length > 0 && (
                  <div className="bg-red-100 text-red-800 px-4 py-2 rounded-xl border border-red-200 font-medium">
                    {selectedUsers.length} para desasignar
                  </div>
                )}
              </div>
              
              {usuariosConDieta.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (selectedUsers.length === usuariosConDieta.length) {
                        setSelectedUsers([]);
                      } else {
                        setSelectedUsers(usuariosConDieta.map(u => u.id));
                      }
                    }}
                    className="border-purple-300 text-purple-700 hover:bg-purple-50"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    {selectedUsers.length === usuariosConDieta.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
                  </Button>
                </div>
              )}
            </div>

            {/* Lista de usuarios asignados mejorada */}
            {usuariosConDieta.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {usuariosConDieta.map((usuario: any) => (
                  <div
                    key={usuario.id}
                    className={`p-5 rounded-2xl border-2 transition-all duration-300 cursor-pointer hover:shadow-lg transform hover:scale-[1.02] ${
                      selectedUsers.includes(usuario.id)
                        ? 'border-red-500 bg-gradient-to-br from-red-50 to-pink-50 shadow-lg scale-[1.02]'
                        : 'border-gray-200 bg-white hover:border-red-300 hover:shadow-md'
                    }`}
                    onClick={() => {
                      if (selectedUsers.includes(usuario.id)) {
                        setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                      } else {
                        setSelectedUsers([...selectedUsers, usuario.id]);
                      }
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="relative">
                        <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-teal-600 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                          {usuario.nombre.charAt(0).toUpperCase()}
                        </div>
                        {selectedUsers.includes(usuario.id) && (
                          <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white">
                            <X className="h-3 w-3 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1 min-w-0">
                              <h5 className="font-bold text-gray-900 truncate text-lg">{usuario.nombre}</h5>
                              <p className="text-sm text-gray-600 truncate">{usuario.email}</p>
                            </div>
                            <div className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium border border-green-200">
                              ✓ Asignado
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <div className="flex items-center gap-3">
                              <span className="text-xl">{getObjectiveIcon(usuario.objetivo)}</span>
                              <span className="text-sm text-gray-700 font-medium capitalize">
                                {usuario.objetivo?.replace('_', ' ') || 'Sin objetivo definido'}
                              </span>
                            </div>
                            
                            <div className="flex items-center gap-3">
                              <Activity className="h-4 w-4 text-gray-500" />
                              <span className={`text-xs px-3 py-1 rounded-full border font-medium ${getActivityColor(usuario.nivelActividad)}`}>
                                {usuario.nivelActividad || 'No definido'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-16">
                    <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Users className="w-10 h-10 text-gray-400" />
                    </div>
                    <h5 className="text-xl font-bold text-gray-900 mb-3">
                      {searchTerm ? 'No se encontraron usuarios asignados' : 'Ningún usuario tiene esta dieta asignada'}
                    </h5>
                    <p className="text-gray-600 max-w-md mx-auto leading-relaxed">
                      {searchTerm 
                        ? 'Intenta con otro término de búsqueda para encontrar usuarios específicos.'
                        : 'Esta dieta no tiene usuarios asignados aún. Utiliza la pestaña "Asignar Nuevos" para comenzar a asignar esta dieta.'
                      }
                    </p>
                  </div>
                )}
          </div>
        )}
      </div>

      {/* Footer con acciones mejorado */}
      {selectedUsers.length > 0 && (
        <div className="bg-white/95 backdrop-blur border-t border-gray-200 p-4 sm:p-6 flex-shrink-0 shadow-lg">
          <div className="bg-gradient-to-r from-gray-50 to-white rounded-2xl p-4 border border-gray-200">
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="flex-1 text-center sm:text-left">
                <div className="text-sm font-medium text-gray-900">
                  {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''} seleccionado{selectedUsers.length !== 1 ? 's' : ''}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  {activeTab === 'assign' 
                    ? 'La dieta se asignará inmediatamente tras confirmar'
                    : 'Los usuarios serán desasignados de esta dieta'
                  }
                </div>
              </div>
              
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setSelectedUsers([])}
                  className="px-6 border-gray-300 hover:bg-gray-50"
                >
                  Cancelar selección
                </Button>
                {activeTab === 'assign' ? (
                  <Button
                    onClick={handleAssign}
                    disabled={isProcessing}
                    className="px-6 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white shadow-lg"
                  >
                    {isProcessing ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Asignando...
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Asignar a {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''}
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    onClick={handleUnassign}
                    disabled={isProcessing}
                    className="px-6 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white shadow-lg"
                  >
                    {isProcessing ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Desasignando...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4 mr-2" />
                        Desasignar de {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''}
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}