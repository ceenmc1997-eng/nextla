
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Search, 
  Users,
  Eye,
  ChefHat,
  Apple,
  Target,
  Activity,
  X,
  Check,
  Plus
} from "lucide-react";

// Componente principal de Trainer Nutrition
export default function TrainerNutrition() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDiet, setSelectedDiet] = useState(null);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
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
    queryFn: () => apiRequest<any[]>('/api/dietas'),
    retry: 3,
    retryDelay: 1000
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ['/api/usuarios'],
    queryFn: () => apiRequest<any[]>('/api/usuarios'),
    retry: 3,
    retryDelay: 1000
  });

  const { data: asignaciones = [] } = useQuery({
    queryKey: ['/api/dietas/asignaciones'],
    queryFn: () => apiRequest<any[]>('/api/dietas/asignaciones'),
    retry: 3,
    retryDelay: 1000
  });

  // Mutation para asignar dieta
  const asignarDietaMutation = useMutation({
    mutationFn: async (data: { usuarioId: number; dietaId: number }) => {
      const response = await fetch('/api/dietas/asignar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          usuarioId: data.usuarioId,
          dietaId: data.dietaId,
          fechaInicio: new Date().toISOString()
        })
      });
      if (!response.ok) throw new Error('Error al asignar dieta');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dietas/asignaciones'] });
      setShowAssignModal(false);
      setSelectedUsers([]);
      toast({ title: "Dieta asignada exitosamente" });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Error", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  // Filtrar dietas
  const filteredDietas = dietas.filter(dieta =>
    dieta.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dieta.descripcion?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAssignDiet = () => {
    if (selectedUsers.length === 0 || !selectedDiet) {
      toast({
        title: "Selección requerida",
        description: "Por favor selecciona usuarios y una dieta",
        variant: "destructive"
      });
      return;
    }

    // Asignar a todos los usuarios seleccionados
    selectedUsers.forEach(usuarioId => {
      asignarDietaMutation.mutate({
        usuarioId,
        dietaId: selectedDiet.id
      });
    });
  };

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
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                <p>Cargando dietas...</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredDietas.length === 0 ? (
                  <Card className="p-8 text-center">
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
                  </Card>
                ) : (
                  filteredDietas.map((dieta) => {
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
                                  <Users className="w-4 h-4 mr-1" />
                                  {usuariosAsignados.length} asignados
                                </div>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedDiet(dieta)}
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
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <TrainerBottomNavigation />

      {/* Modal de detalles de dieta */}
      <Dialog open={!!selectedDiet && !showAssignModal} onOpenChange={() => setSelectedDiet(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalles de la Dieta</DialogTitle>
            <DialogDescription>
              {selectedDiet?.nombre}
            </DialogDescription>
          </DialogHeader>
          
          {selectedDiet && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm text-gray-600">Calorías objetivo:</span>
                  <p className="font-medium">{selectedDiet.objetivoCaloriasdiarias} cal/día</p>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Duración:</span>
                  <p className="font-medium">{selectedDiet.duracionDias || 7} días</p>
                </div>
              </div>
              
              <div>
                <span className="text-sm text-gray-600">Descripción:</span>
                <p className="mt-1">{selectedDiet.descripcion}</p>
              </div>

              {selectedDiet.comidas && selectedDiet.comidas.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Comidas del plan:</h4>
                  <div className="space-y-2">
                    {selectedDiet.comidas.map((comida, index) => (
                      <div key={index} className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between items-start">
                          <div>
                            <h5 className="font-medium">{comida.nombre}</h5>
                            <p className="text-sm text-gray-600">{comida.descripcion}</p>
                          </div>
                          <Badge variant="outline">{comida.calorias} cal</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal de asignación */}
      <Dialog open={showAssignModal} onOpenChange={setShowAssignModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Asignar Dieta</DialogTitle>
            <DialogDescription>
              Selecciona los usuarios para asignar: {selectedDiet?.nombre}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 max-h-64 overflow-y-auto">
            {usuarios
              .filter(u => u.rol === 'usuario')
              .map((usuario) => (
                <div
                  key={usuario.id}
                  className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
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
          </div>

          <div className="flex gap-3 pt-4">
            <Button variant="outline" onClick={() => setShowAssignModal(false)} className="flex-1">
              Cancelar
            </Button>
            <Button 
              onClick={handleAssignDiet} 
              disabled={selectedUsers.length === 0 || asignarDietaMutation.isPending}
              className="flex-1"
            >
              {asignarDietaMutation.isPending ? "Asignando..." : `Asignar (${selectedUsers.length})`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
