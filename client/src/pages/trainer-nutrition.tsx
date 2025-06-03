import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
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
  Check
} from "lucide-react";

// Schema para asignación de dieta
const asignacionSchema = z.object({
  usuarioId: z.number(),
  dietaId: z.number(),
  fechaInicio: z.date().optional(),
  fechaFin: z.date().optional()
});

export default function TrainerNutrition() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados del diálogo
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [selectedDiet, setSelectedDiet] = useState<any>(null);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: dietas = [], isLoading: dietasLoading, error: dietasError } = useQuery({
    queryKey: ["/api/dietas"],
    queryFn: () => apiRequest("/api/dietas"),
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutos
    retry: 2
  });

  const { data: usuarios = [], isLoading: usuariosLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    queryFn: () => apiRequest("/api/usuarios"),
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    retry: 2
  });

  // Forms
  const assignForm = useForm<z.infer<typeof asignacionSchema>>({
    resolver: zodResolver(asignacionSchema),
    defaultValues: {
      usuarioId: 0,
      dietaId: 0
    }
  });

  // Mutations
  const assignDietMutation = useMutation({
    mutationFn: async (data: z.infer<typeof asignacionSchema>) => {
      // Si hay usuarios seleccionados múltiples, asignar a cada uno
      if (selectedUsers.length > 0) {
        const promises = selectedUsers.map(usuarioId =>
          apiRequest("/api/dietas/asignar", {
            method: "POST",
            body: JSON.stringify({
              ...data,
              usuarioId
            })
          })
        );
        return Promise.all(promises);
      } else {
        // Asignación individual
        return await apiRequest("/api/dietas/asignar", {
          method: "POST",
          body: JSON.stringify(data)
        });
      }
    },
    onSuccess: () => {
      const count = selectedUsers.length > 0 ? selectedUsers.length : 1;
      toast({
        title: "✅ Dieta asignada",
        description: `La dieta ha sido asignada exitosamente a ${count} usuario(s)`
      });
      setShowAssignDialog(false);
      setSelectedUsers([]);
      assignForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo asignar la dieta",
        variant: "destructive"
      });
    }
  });

  

  const onSubmitAssign = (data: z.infer<typeof asignacionSchema>) => {
    if (selectedUsers.length === 0 && !data.usuarioId) {
      toast({
        title: "⚠️ Selección requerida",
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }
    assignDietMutation.mutate(data);
  };

  if (dietasLoading || usuariosLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 p-4">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-muted-foreground">Cargando datos...</p>
            </div>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/trainer/nutrition" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="p-4">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Planes Nutricionales</h1>
              <p className="text-muted-foreground">Crea y asigna dietas semanales personalizadas</p>
            </div>
            <Button onClick={() => setLocation("/trainer/nutrition/create")} className="bg-primary">
              <Plus className="h-4 w-4 mr-2" />
              Nueva Dieta
            </Button>
          </div>

          {/* Lista de dietas */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ChefHat className="h-5 w-5" />
                Dietas Creadas
              </CardTitle>
              <CardDescription>
                Gestiona todas las dietas semanales que has creado
              </CardDescription>
            </CardHeader>
            <CardContent>
              {dietasError ? (
                <div className="text-center py-8">
                  <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">Error al cargar dietas</h3>
                  <p className="text-muted-foreground mb-4">
                    No se pudieron cargar las dietas. Por favor intenta de nuevo.
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/dietas"] })}
                  >
                    Reintentar
                  </Button>
                </div>
              ) : dietas && Array.isArray(dietas) && dietas.length > 0 ? (
                <div className="grid gap-4">
                  {dietas.map((dieta: any) => {
                    const comidas = Array.isArray(dieta.comidas) ? dieta.comidas : 
                                   typeof dieta.comidas === 'string' ? JSON.parse(dieta.comidas || '[]') : [];
                    const totalComidas = comidas.length;
                    const diasConComidas = new Set(comidas.map((c: any) => c.dia)).size;

                    return (
                      <Card key={dieta.id} className="border border-border hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lg mb-2">{dieta.nombre}</h3>
                              <p className="text-muted-foreground text-sm mb-3">{dieta.descripcion}</p>
                              <div className="flex gap-4 text-sm text-muted-foreground mb-3">
                                <div className="flex items-center gap-1">
                                  <Target className="h-4 w-4" />
                                  {dieta.objetivoCaloriasdiarias} cal/día
                                </div>
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-4 w-4" />
                                  {diasConComidas} días
                                </div>
                                <div className="flex items-center gap-1">
                                  <Utensils className="h-4 w-4" />
                                  {totalComidas} comidas
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <Badge variant="secondary">Plan Semanal</Badge>
                                <Badge variant="outline">{totalComidas > 0 ? "Completa" : "En progreso"}</Badge>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  setSelectedDiet(dieta);
                                  setShowDetailsDialog(true);
                                }}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Ver
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  setSelectedDiet(dieta);
                                  setSelectedUsers([]);
                                  assignForm.reset();
                                  setShowAssignDialog(true);
                                }}
                              >
                                <Users className="h-4 w-4 mr-1" />
                                Asignar
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <ChefHat className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">No hay dietas creadas</h3>
                  <p className="text-muted-foreground mb-4">
                    Crea tu primera dieta semanal para comenzar a asignarla a tus clientes
                  </p>
                  <Button onClick={() => setLocation("/trainer/nutrition/create")}>
                    <Plus className="h-4 w-4 mr-2" />
                    Crear Primera Dieta
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        

        {/* Dialog para asignar dieta mejorado */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden p-0">
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="p-6 border-b bg-gradient-to-r from-primary/5 to-accent/5">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <Users className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <div className="text-lg">Asignar Dieta a Usuarios</div>
                      <div className="text-sm text-muted-foreground font-normal">
                        "{selectedDiet?.nombre}"
                      </div>
                    </div>
                  </DialogTitle>
                </DialogHeader>

                {selectedDiet && (
                  <div className="mt-4 p-3 bg-white rounded-lg border">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <Target className="h-4 w-4 text-primary" />
                          <span className="font-medium">{selectedDiet.objetivoCaloriasdiarias} cal/día</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4 text-accent" />
                          <span>Plan semanal</span>
                        </div>
                      </div>
                      <Badge variant="secondary">
                        {selectedDiet.comidas ? 
                          (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas.length : 
                           JSON.parse(selectedDiet.comidas || '[]').length) : 0} comidas
                      </Badge>
                    </div>
                  </div>
                )}
              </div>

              {/* Contenido */}
              <div className="flex-1 overflow-y-auto p-6">
                <Form {...assignForm}>
                  <form onSubmit={assignForm.handleSubmit(onSubmitAssign)} className="space-y-6">
                    {/* Selección múltiple de usuarios */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-base font-medium">Seleccionar Usuarios</Label>
                        <div className="text-sm text-muted-foreground">
                          {Array.isArray(usuarios) ? usuarios.filter((u: any) => u.rol === 'usuario').length : 0} usuarios disponibles
                        </div>
                      </div>

                      {/* Lista de usuarios con checkboxes */}
                      <div className="space-y-2 max-h-[300px] overflow-y-auto border rounded-lg p-3">
                        {Array.isArray(usuarios) && usuarios.filter((u: any) => u.rol === 'usuario').length > 0 ? (
                          usuarios.filter((u: any) => u.rol === 'usuario').map((usuario: any) => (
                            <div key={usuario.id} className="flex items-center space-x-3 p-3 hover:bg-muted/30 rounded-lg transition-colors">
                              <input
                                type="checkbox"
                                id={`user-${usuario.id}`}
                                className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    assignForm.setValue("usuarioId", usuario.id);
                                  }
                                }}
                              />
                              <label htmlFor={`user-${usuario.id}`} className="flex-1 cursor-pointer">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <div className="font-medium">{usuario.nombre}</div>
                                    <div className="text-sm text-muted-foreground">{usuario.email}</div>
                                  </div>
                                  <div className="text-right text-xs text-muted-foreground">
                                    <div>Edad: {usuario.edad || 'N/A'}</div>
                                    <div>Objetivo: {usuario.objetivo || 'N/A'}</div>
                                  </div>
                                </div>
                              </label>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-8">
                            <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                            <h4 className="font-semibold mb-2">No hay usuarios disponibles</h4>
                            <p className="text-muted-foreground text-sm">
                              No tienes usuarios registrados para asignar esta dieta
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Opciones adicionales */}
                      <div className="space-y-3">
                        <FormField
                          control={assignForm.control}
                          name="fechaInicio"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Fecha de Inicio (Opcional)
                              </FormLabel>
                              <FormControl>
                                <Input 
                                  type="date" 
                                  {...field}
                                  value={field.value ? new Date(field.value).toISOString().split('T')[0] : ''}
                                  onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={assignForm.control}
                          name="fechaFin"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Fecha de Finalización (Opcional)
                              </FormLabel>
                              <FormControl>
                                <Input 
                                  type="date" 
                                  {...field}
                                  value={field.value ? new Date(field.value).toISOString().split('T')[0] : ''}
                                  onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Resumen de asignación */}
                      <div className="p-4 bg-primary/5 rounded-lg">
                        <h4 className="font-medium mb-2 flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-primary" />
                          Resumen de Asignación
                        </h4>
                        <div className="text-sm text-muted-foreground space-y-1">
                          <div>• Los usuarios recibirán notificación de la nueva dieta</div>
                          <div>• El plan estará disponible inmediatamente en su sección de nutrición</div>
                          <div>• Podrás hacer seguimiento del progreso desde el dashboard</div>
                        </div>
                      </div>
                    </div>
                  </form>
                </Form>
              </div>

              {/* Footer */}
              <div className="border-t p-6">
                <div className="flex justify-between gap-3">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowAssignDialog(false)}
                    className="px-6"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancelar
                  </Button>
                  <Button 
                    type="button" 
                    onClick={() => {
                      assignForm.setValue("dietaId", selectedDiet?.id);
                      assignForm.handleSubmit(onSubmitAssign)();
                    }}
                    disabled={assignDietMutation.isPending}
                    className="px-6 bg-primary hover:bg-primary/90"
                  >
                    {assignDietMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Asignando...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Asignar Dieta
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para ver detalles */}
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detalles de la Dieta</DialogTitle>
              <DialogDescription>
                Plan semanal completo: {selectedDiet?.nombre}
              </DialogDescription>
            </DialogHeader>

            {selectedDiet && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <Target className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-sm text-muted-foreground">Objetivo Diario</p>
                    <p className="text-lg font-bold">{selectedDiet.objetivoCaloriasdiarias} cal</p>
                  </div>
                  <div className="text-center">
                    <Calendar className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-sm text-muted-foreground">Duración</p>
                    <p className="text-lg font-bold">7 días</p>
                  </div>
                  <div className="text-center">
                    <Utensils className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-sm text-muted-foreground">Total Comidas</p>
                    <p className="text-lg font-bold">
                      {selectedDiet.comidas ? 
                        (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas.length : 
                         JSON.parse(selectedDiet.comidas || '[]').length) : 0}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-4">Plan Semanal Detallado</h4>
                  <div className="space-y-4">
                    {diasSemana.map((dia) => {
                      const comidasDelDia = selectedDiet.comidas ? 
                        (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas : 
                         JSON.parse(selectedDiet.comidas || '[]')).filter((c: any) => c.dia === dia.id) : [];

                      return (
                        <Card key={dia.id}>
                          <CardHeader className="pb-3">
                            <div className="flex justify-between items-center">
                              <h5 className="font-medium">{dia.nombre}</h5>
                              <Badge variant="outline">
                                {comidasDelDia.reduce((total: number, c: any) => total + (c.calorias || 0), 0)} cal
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent>
                            {comidasDelDia.length > 0 ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                {tiposComida.map((tipo) => {
                                  const comida = comidasDelDia.find((c: any) => c.tipo === tipo);
                                  return (
                                    <div key={tipo} className="p-3 border rounded-lg">
                                      <h6 className="font-medium capitalize mb-2">{tipo}</h6>
                                      {comida ? (
                                        <div className="text-sm space-y-1">
                                          <p className="font-medium">{comida.nombre}</p>
                                          <p className="text-muted-foreground">{comida.calorias} cal</p>
                                          <p className="text-xs text-muted-foreground">
                                            {comida.ingredientes?.length || 0} ingredientes
                                          </p>
                                        </div>
                                      ) : (
                                        <p className="text-xs text-muted-foreground">Sin asignar</p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-muted-foreground text-sm">No hay comidas programadas para este día</p>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/nutrition" />
    </div>
  );
}