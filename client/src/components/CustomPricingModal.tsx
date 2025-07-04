import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useUserCustomPricing, useUpdateUserCustomPricing } from "@/hooks/useUserCustomPricing";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { DollarSign, Save, X } from "lucide-react";
import { DEFAULT_PRICES, getEffectivePrice, formatPrice } from "@shared/pricing-utils";
import type { User } from "@shared/schema";

interface CustomPricingModalProps {
  user: User;
  isOpen: boolean;
  onClose: () => void;
}

export function CustomPricingModal({ user, isOpen, onClose }: CustomPricingModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: customPricing, isLoading } = useUserCustomPricing(user.id);
  const updatePricingMutation = useUpdateUserCustomPricing();

  const [formData, setFormData] = useState({
    precioMensualPersonalizado: null as number | null,
    precioTrimestralPersonalizado: null as number | null,
    precioSemestralPersonalizado: null as number | null,
  });

  useEffect(() => {
    if (customPricing) {
      setFormData({
        precioMensualPersonalizado: customPricing.precioMensualPersonalizado,
        precioTrimestralPersonalizado: customPricing.precioTrimestralPersonalizado,
        precioSemestralPersonalizado: customPricing.precioSemestralPersonalizado,
      });
    }
  }, [customPricing]);

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    const numericValue = value === "" ? null : parseFloat(value);
    setFormData(prev => ({
      ...prev,
      [field]: numericValue,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await updatePricingMutation.mutateAsync({
        userId: user.id,
        pricing: formData,
      });

      toast({
        title: "Precios actualizados",
        description: `Los precios personalizados para ${user.nombre} han sido actualizados exitosamente.`,
      });

      // Invalidar múltiples cachés para actualización automática
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios", user.id] });
      queryClient.invalidateQueries({ queryKey: ["user-custom-pricing", user.id] });

      onClose();
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron actualizar los precios. Inténtalo de nuevo.",
        variant: "destructive",
      });
    }
  };

  const resetToDefault = () => {
    setFormData({
      precioMensualPersonalizado: null,
      precioTrimestralPersonalizado: null,
      precioSemestralPersonalizado: null,
    });
  };

  const getCurrentPrice = (planType: "mensual" | "trimestral" | "semestral") => {
    const userPricing = {
      userId: user.id,
      precioMensualPersonalizado: formData.precioMensualPersonalizado,
      precioTrimestralPersonalizado: formData.precioTrimestralPersonalizado,
      precioSemestralPersonalizado: formData.precioSemestralPersonalizado,
    };
    return getEffectivePrice(planType, userPricing);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-4">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold text-gray-900 flex items-center gap-3">
              <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl text-white">
                <DollarSign className="w-6 h-6" />
              </div>
              Precios Personalizados
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-xl border border-blue-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                {user.nombre.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{user.nombre}</h3>
                <p className="text-sm text-gray-600">{user.email}</p>
              </div>
            </div>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800">
                <strong>Nota:</strong> Los precios personalizados solo afectan a este usuario específico. 
                Deja los campos vacíos para usar los precios estándar.
              </p>
            </div>

            <div className="grid gap-6">
              {/* Plan Mensual */}
              <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-semibold text-gray-900">Plan Mensual</h4>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Precio estándar</p>
                    <p className="text-lg font-bold text-gray-900">{formatPrice(DEFAULT_PRICES.mensual)}</p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="mensual" className="text-sm font-medium text-gray-700">
                    Precio personalizado (opcional)
                  </Label>
                  <Input
                    id="mensual"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={`Precio estándar: ${DEFAULT_PRICES.mensual}`}
                    value={formData.precioMensualPersonalizado ?? ""}
                    onChange={(e) => handleInputChange("precioMensualPersonalizado", e.target.value)}
                    className="text-lg"
                  />
                  <p className="text-sm text-gray-600">
                    Precio efectivo: <span className="font-semibold text-purple-600">{formatPrice(getCurrentPrice("mensual"))}</span>
                  </p>
                </div>
              </div>

              {/* Plan Trimestral */}
              <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-semibold text-gray-900">Plan Trimestral</h4>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Precio estándar</p>
                    <p className="text-lg font-bold text-gray-900">{formatPrice(DEFAULT_PRICES.trimestral)}</p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="trimestral" className="text-sm font-medium text-gray-700">
                    Precio personalizado (opcional)
                  </Label>
                  <Input
                    id="trimestral"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={`Precio estándar: ${DEFAULT_PRICES.trimestral}`}
                    value={formData.precioTrimestralPersonalizado ?? ""}
                    onChange={(e) => handleInputChange("precioTrimestralPersonalizado", e.target.value)}
                    className="text-lg"
                  />
                  <p className="text-sm text-gray-600">
                    Precio efectivo: <span className="font-semibold text-purple-600">{formatPrice(getCurrentPrice("trimestral"))}</span>
                  </p>
                </div>
              </div>

              {/* Plan Semestral */}
              <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-semibold text-gray-900">Plan Semestral</h4>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Precio estándar</p>
                    <p className="text-lg font-bold text-gray-900">{formatPrice(DEFAULT_PRICES.semestral)}</p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="semestral" className="text-sm font-medium text-gray-700">
                    Precio personalizado (opcional)
                  </Label>
                  <Input
                    id="semestral"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={`Precio estándar: ${DEFAULT_PRICES.semestral}`}
                    value={formData.precioSemestralPersonalizado ?? ""}
                    onChange={(e) => handleInputChange("precioSemestralPersonalizado", e.target.value)}
                    className="text-lg"
                  />
                  <p className="text-sm text-gray-600">
                    Precio efectivo: <span className="font-semibold text-purple-600">{formatPrice(getCurrentPrice("semestral"))}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-6 border-t border-gray-200">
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
        )}
      </DialogContent>
    </Dialog>
  );
}