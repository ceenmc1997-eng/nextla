import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  DollarSign, 
  Save, 
  RotateCcw,
  ExternalLink
} from "lucide-react";
import type { User } from "@/../../shared/schema";

export default function StandalonePricingPage() {
  const [match, params] = useRoute("/pricing/:userId");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const userId = parseInt(params?.userId || '0');

  const [formData, setFormData] = useState({
    precioMensualPersonalizado: "",
    precioTrimestralPersonalizado: "",
    precioSemestralPersonalizado: "",
  });

  // Query para obtener información del usuario
  const { data: targetUser, isLoading: loadingUser, refetch: refetchUser } = useQuery<User>({
    queryKey: ["standalone-user", userId],
    queryFn: async () => {
      console.log(`[Standalone] Fetching user data for ID: ${userId}`);
      const response = await fetch(`/api/usuarios/${userId}`, {
        credentials: 'include',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[Standalone] Error fetching user: ${response.status} - ${errorText}`);
        throw new Error(`Error ${response.status}: ${errorText}`);
      }
      
      const userData = await response.json();
      console.log("[Standalone] User data fetched:", userData);
      return userData;
    },
    enabled: !!userId && userId > 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    staleTime: 0,
    retry: 3,
    retryDelay: 1000
  });

  // Cargar precios personalizados actuales
  useEffect(() => {
    if (targetUser) {
      console.log("[Standalone] Loading pricing data:", {
        mensual: targetUser.precioMensualPersonalizado,
        trimestral: targetUser.precioTrimestralPersonalizado,
        semestral: targetUser.precioSemestralPersonalizado
      });
      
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
      console.log("[Standalone] Updating pricing:", pricing);
      const response = await fetch(`/api/usuarios/${userId}/pricing`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: 'include',
        body: JSON.stringify(pricing),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error ${response.status}: ${errorText}`);
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Precios actualizados",
        description: `Los precios personalizados para ${targetUser?.nombre} han sido actualizados exitosamente.`,
      });
      
      // Invalidar múltiples cachés para actualización automática
      queryClient.invalidateQueries({ queryKey: ["standalone-user", userId] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios", userId] });
      
      // Refetch inmediato de los datos del usuario
      refetchUser();
    },
    onError: (error: any) => {
      console.error("[Standalone] Error updating pricing:", error);
      toast({
        title: "Error",
        description: error.message || "No se pudieron actualizar los precios. Inténtalo de nuevo.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const pricing = {
      precioMensualPersonalizado: formData.precioMensualPersonalizado ? parseFloat(formData.precioMensualPersonalizado) : null,
      precioTrimestralPersonalizado: formData.precioTrimestralPersonalizado ? parseFloat(formData.precioTrimestralPersonalizado) : null,
      precioSemestralPersonalizado: formData.precioSemestralPersonalizado ? parseFloat(formData.precioSemestralPersonalizado) : null,
    };

    updatePricingMutation.mutate(pricing);
  };

  const resetToDefault = () => {
    setFormData({
      precioMensualPersonalizado: "",
      precioTrimestralPersonalizado: "",
      precioSemestralPersonalizado: "",
    });
  };

  const getEffectivePrice = (standardPrice: number, customPrice: string) => {
    if (customPrice && !isNaN(parseFloat(customPrice))) {
      return `$${parseFloat(customPrice).toLocaleString()} MXN`;
    }
    return `$${standardPrice.toLocaleString()} MXN (estándar)`;
  };

  const closeWindow = () => {
    // Volver a la página anterior en el historial
    window.history.back();
  };

  if (loadingUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-48 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!targetUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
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
              <Button onClick={closeWindow} variant="outline" className="w-full">
                Cerrar ventana
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-purple-600 via-pink-600 to-orange-500 text-white p-6">
        <div className="container mx-auto">
          <div className="flex items-center justify-between mb-6">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={closeWindow}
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
              <h2 className="text-xl font-semibold">{targetUser.nombre}</h2>
              <p className="text-white/80">{targetUser.email}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Plan Mensual */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span>Plan Mensual</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="mensual">Precio personalizado (MXN)</Label>
                <Input
                  id="mensual"
                  type="number"
                  placeholder="799 (precio estándar)"
                  value={formData.precioMensualPersonalizado}
                  onChange={(e) => setFormData({ ...formData, precioMensualPersonalizado: e.target.value })}
                />
              </div>
              <div className="text-sm text-gray-600">
                <strong>Precio efectivo:</strong> {getEffectivePrice(799, formData.precioMensualPersonalizado)}
              </div>
            </CardContent>
          </Card>

          {/* Plan Trimestral */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Plan Trimestral</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="trimestral">Precio personalizado (MXN)</Label>
                <Input
                  id="trimestral"
                  type="number"
                  placeholder="1,800 (precio estándar)"
                  value={formData.precioTrimestralPersonalizado}
                  onChange={(e) => setFormData({ ...formData, precioTrimestralPersonalizado: e.target.value })}
                />
              </div>
              <div className="text-sm text-gray-600">
                <strong>Precio efectivo:</strong> {getEffectivePrice(1800, formData.precioTrimestralPersonalizado)}
              </div>
            </CardContent>
          </Card>

          {/* Plan Semestral */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span>Plan Semestral</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="semestral">Precio personalizado (MXN)</Label>
                <Input
                  id="semestral"
                  type="number"
                  placeholder="2,400 (precio estándar)"
                  value={formData.precioSemestralPersonalizado}
                  onChange={(e) => setFormData({ ...formData, precioSemestralPersonalizado: e.target.value })}
                />
              </div>
              <div className="text-sm text-gray-600">
                <strong>Precio efectivo:</strong> {getEffectivePrice(2400, formData.precioSemestralPersonalizado)}
              </div>
            </CardContent>
          </Card>

          {/* Acciones */}
          <div className="flex gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={resetToDefault}
              className="flex-1"
            >
              Restaurar precios estándar
            </Button>
            <Button
              type="submit"
              disabled={updatePricingMutation.isPending}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {updatePricingMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Guardar precios
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}