import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  DollarSign, 
  Save, 
  RotateCcw
} from "lucide-react";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import type { User } from "@/../../shared/schema";

export default function UserPricingPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/trainer/users/:userId/pricing");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const userId = parseInt(params?.userId || '0');

  const [formData, setFormData] = useState({
    precioMensualPersonalizado: "",
    precioTrimestralPersonalizado: "",
    precioSemestralPersonalizado: "",
  });

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Query para obtener información del usuario con refetch automático
  const { data: targetUser, isLoading: loadingUser, refetch: refetchUser } = useQuery<User>({
    queryKey: ["/api/usuarios", userId],
    queryFn: async () => {
      console.log(`Fetching user data for ID: ${userId}`);
      const response = await fetch(`/api/usuarios/${userId}`, {
        credentials: 'include', // Para incluir cookies de sesión
      });
      console.log(`Response status: ${response.status}`);
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Error fetching user: ${response.status} - ${errorText}`);
        throw new Error(`Error ${response.status}: Usuario no encontrado`);
      }
      const userData = await response.json();
      console.log("User data fetched:", userData);
      return userData;
    },
    enabled: !!userId && userId > 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    staleTime: 0, // Los datos siempre son considerados obsoletos para forzar refetch
  });

  // Cargar precios personalizados actuales
  useEffect(() => {
    if (targetUser) {
      setFormData({
        precioMensualPersonalizado: targetUser.precioMensualPersonalizado ? targetUser.precioMensualPersonalizado.toString() : "",
        precioTrimestralPersonalizado: targetUser.precioTrimestralPersonalizado ? targetUser.precioTrimestralPersonalizado.toString() : "",
        precioSemestralPersonalizado: targetUser.precioSemestralPersonalizado ? targetUser.precioSemestralPersonalizado.toString() : "",
      });
    }
  }, [targetUser]);

  // Mutation para actualizar precios
  const updatePricingMutation = useMutation({
    mutationFn: async (pricing: any) => {
      return apiRequest(`/api/usuarios/${userId}/pricing`, {
        method: "PUT",
        body: pricing,
      });
    },
    onSuccess: () => {
      toast({
        title: "Precios actualizados",
        description: `Los precios personalizados para ${targetUser?.nombre} han sido actualizados exitosamente.`,
      });
      // Invalidar cache y refetch inmediato para datos actualizados
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios", userId] });
      refetchUser(); // Refetch inmediato de los datos del usuario
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudieron actualizar los precios. Inténtalo de nuevo.",
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const pricing = {
      precioMensualPersonalizado: formData.precioMensualPersonalizado ? parseFloat(formData.precioMensualPersonalizado) : null,
      precioTrimestralPersonalizado: formData.precioTrimestralPersonalizado ? parseFloat(formData.precioTrimestralPersonalizado) : null,
      precioSemestralPersonalizado: formData.precioSemestralPersonalizado ? parseFloat(formData.precioSemestralPersonalizado) : null,
    };

    await updatePricingMutation.mutateAsync(pricing);
  };

  const resetToDefault = () => {
    setFormData({
      precioMensualPersonalizado: "",
      precioTrimestralPersonalizado: "",
      precioSemestralPersonalizado: "",
    });
  };

  const handleBack = () => {
    setLocation("/trainer/users");
  };

  const getEffectivePrice = (standardPrice: number, customPrice: string) => {
    if (customPrice && !isNaN(parseFloat(customPrice))) {
      return `$${parseFloat(customPrice).toLocaleString()} MXN`;
    }
    return `$${standardPrice.toLocaleString()} MXN (estándar)`;
  };

  if (loadingUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 px-4 py-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-48 bg-gray-200 rounded"></div>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/trainer/users" />
      </div>
    );
  }

  if (!targetUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 px-4 py-6">
          <div className="text-center py-12">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-700 mb-2">Error de carga</h2>
              <p className="text-gray-500 mb-4">No se pudo cargar la información del usuario</p>
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                <p className="font-medium mb-2">Posibles causas:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Sesión expirada</li>
                  <li>Usuario no encontrado (ID: {userId})</li>
                  <li>Permisos insuficientes</li>
                </ul>
              </div>
            </div>
            <div className="space-y-3">
              <Button onClick={() => refetchUser()} className="w-full">
                <RotateCcw className="w-4 h-4 mr-2" />
                Reintentar
              </Button>
              <Button onClick={handleBack} variant="outline" className="w-full">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver a usuarios
              </Button>
              <Button onClick={() => setLocation("/auth")} variant="outline" className="w-full">
                Ir a inicio de sesión
              </Button>
            </div>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/trainer/users" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-br from-purple-600 via-pink-600 to-orange-500 rounded-3xl p-6 text-white relative overflow-hidden shadow-2xl">
            <div className="absolute inset-0 bg-black bg-opacity-10"></div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white bg-opacity-10 rounded-full -mr-16 -mt-16"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white bg-opacity-5 rounded-full -ml-12 -mb-12"></div>

            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleBack}
                  className="text-white hover:bg-white/20 p-2 backdrop-blur-sm rounded-xl transition-all duration-200"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => refetchUser()}
                  className="text-white hover:bg-white/20 p-2 backdrop-blur-sm rounded-xl transition-all duration-200"
                >
                  <RotateCcw className="w-5 h-5" />
                </Button>
              </div>

              <div className="flex items-center space-x-4 mb-4">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <DollarSign className="w-5 h-5" />
                </div>
                <h1 className="text-2xl font-bold">Precios Personalizados</h1>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center text-white font-bold">
                  {targetUser.nombre.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-semibold">{targetUser.nombre}</h2>
                  <p className="text-white/80 text-sm">{targetUser.email}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Formulario de precios */}
        <section className="px-4">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Nota informativa */}
            <Card className="bg-yellow-50 border-yellow-200">
              <CardContent className="p-4">
                <p className="text-sm text-yellow-800">
                  <strong>Nota:</strong> Los precios personalizados solo afectan a este usuario específico. 
                  Deja los campos vacíos para usar los precios estándar del sistema.
                </p>
              </CardContent>
            </Card>

            {/* Plan Mensual */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg">
                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold mr-3">
                    1
                  </div>
                  Plan Mensual
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">Precio estándar del sistema</p>
                  <p className="text-lg font-bold text-gray-900">$799 MXN</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="mensual" className="text-sm font-medium">
                    Precio personalizado (opcional)
                  </Label>
                  <Input
                    id="mensual"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Ingresa precio personalizado"
                    value={formData.precioMensualPersonalizado}
                    onChange={(e) => handleInputChange("precioMensualPersonalizado", e.target.value)}
                    className="text-lg"
                  />
                  <p className="text-sm text-gray-600">
                    Precio efectivo: <span className="font-semibold text-blue-600">
                      {getEffectivePrice(799, formData.precioMensualPersonalizado)}
                    </span>
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Plan Trimestral */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg">
                  <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold mr-3">
                    3
                  </div>
                  Plan Trimestral
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">Precio estándar del sistema</p>
                  <p className="text-lg font-bold text-gray-900">$1,800 MXN</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="trimestral" className="text-sm font-medium">
                    Precio personalizado (opcional)
                  </Label>
                  <Input
                    id="trimestral"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Ingresa precio personalizado"
                    value={formData.precioTrimestralPersonalizado}
                    onChange={(e) => handleInputChange("precioTrimestralPersonalizado", e.target.value)}
                    className="text-lg"
                  />
                  <p className="text-sm text-gray-600">
                    Precio efectivo: <span className="font-semibold text-purple-600">
                      {getEffectivePrice(1800, formData.precioTrimestralPersonalizado)}
                    </span>
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Plan Semestral */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-xs font-bold mr-3">
                    6
                  </div>
                  Plan Semestral
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">Precio estándar del sistema</p>
                  <p className="text-lg font-bold text-gray-900">$2,400 MXN</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="semestral" className="text-sm font-medium">
                    Precio personalizado (opcional)
                  </Label>
                  <Input
                    id="semestral"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Ingresa precio personalizado"
                    value={formData.precioSemestralPersonalizado}
                    onChange={(e) => handleInputChange("precioSemestralPersonalizado", e.target.value)}
                    className="text-lg"
                  />
                  <p className="text-sm text-gray-600">
                    Precio efectivo: <span className="font-semibold text-green-600">
                      {getEffectivePrice(2400, formData.precioSemestralPersonalizado)}
                    </span>
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Botones de acción */}
            <div className="space-y-3 pb-6">
              <Button
                type="submit"
                disabled={updatePricingMutation.isPending}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white h-12"
              >
                {updatePricingMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Guardando precios...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Guardar precios personalizados
                  </>
                )}
              </Button>
              
              <Button
                type="button"
                variant="outline"
                onClick={resetToDefault}
                className="w-full h-12"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Restaurar precios estándar
              </Button>
            </div>
          </form>
        </section>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/users" />
    </div>
  );
}