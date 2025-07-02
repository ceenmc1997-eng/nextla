import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  Crown, 
  Diamond, 
  Gem, 
  Check, 
  CreditCard,
  Shield,
  Clock,
  Users,
  Zap,
  Star,
  AlertTriangle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Información de los planes de membresía
const membershipPlans = {
  mensual: {
    name: "Plan Mensual",
    price: 299,
    duration: "1 mes",
    icon: Crown,
    color: "from-blue-500 to-blue-600",
    features: [
      "Acceso completo por 30 días",
      "Planes de entrenamiento personalizados",
      "Seguimiento nutricional",
      "Comunicación con entrenadores",
      "Soporte prioritario"
    ]
  },
  trimestral: {
    name: "Plan Trimestral",
    price: 799,
    duration: "3 meses",
    icon: Diamond,
    color: "from-purple-500 to-purple-600",
    popular: true,
    features: [
      "Acceso completo por 90 días",
      "Todo del plan mensual",
      "15% de descuento",
      "Evaluaciones mensuales",
      "Planes avanzados de nutrición",
      "Seguimiento de progreso detallado"
    ]
  },
  semestral: {
    name: "Plan Semestral",
    price: 1399,
    duration: "6 meses",
    icon: Gem,
    color: "from-orange-500 to-orange-600",
    features: [
      "Acceso completo por 180 días",
      "Todo del plan trimestral",
      "25% de descuento",
      "Consultas nutricionales personalizadas",
      "Planes de entrenamiento avanzados",
      "Sesiones de seguimiento semanales",
      "Acceso a contenido premium"
    ]
  }
};

export default function PaymentPage() {
  const { user, refetchUser } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPlan, setSelectedPlan] = useState<string>("mensual");
  const [isProcessing, setIsProcessing] = useState(false);

  // Obtener el plan de la URL o usar el plan actual del usuario
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const planFromUrl = urlParams.get('plan');
    if (planFromUrl && membershipPlans[planFromUrl as keyof typeof membershipPlans]) {
      setSelectedPlan(planFromUrl);
    } else if (user?.planMembresia && user.planMembresia !== "gratuito") {
      setSelectedPlan(user.planMembresia);
    }
  }, [user]);

  // Mutation para cambiar el plan de membresía
  const changePlanMutation = useMutation({
    mutationFn: async (newPlan: string) => {
      return await apiRequest(`/api/users/${user?.id}/membership`, {
        method: 'PATCH',
        body: JSON.stringify({ planMembresia: newPlan })
      });
    },
    onSuccess: () => {
      refetchUser();
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      toast({
        title: "Plan actualizado",
        description: "Tu plan de membresía ha sido actualizado exitosamente",
        variant: "default"
      });
    },
    onError: (error) => {
      console.error('Error al cambiar plan:', error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el plan. Intenta nuevamente.",
        variant: "destructive"
      });
    }
  });

  // Mutation para procesar el pago
  const processPaymentMutation = useMutation({
    mutationFn: async () => {
      const plan = membershipPlans[selectedPlan as keyof typeof membershipPlans];
      return await apiRequest('/api/payments/create', {
        method: 'POST',
        body: JSON.stringify({
          planMembresia: selectedPlan,
          monto: plan.price
        })
      });
    },
    onSuccess: (data) => {
      if (data.paymentUrl) {
        // Redirigir a Clip para completar el pago
        window.location.href = data.paymentUrl;
      }
    },
    onError: (error) => {
      console.error('Error al procesar pago:', error);
      toast({
        title: "Error en el pago",
        description: "No se pudo procesar el pago. Intenta nuevamente.",
        variant: "destructive"
      });
      setIsProcessing(false);
    }
  });

  const handlePlanChange = async (newPlan: string) => {
    if (newPlan !== selectedPlan) {
      setSelectedPlan(newPlan);
      if (user?.planMembresia !== newPlan) {
        await changePlanMutation.mutateAsync(newPlan);
      }
    }
  };

  const handlePayment = async () => {
    if (!user) return;
    
    setIsProcessing(true);
    
    try {
      // Primero actualizar el plan si es diferente
      if (user.planMembresia !== selectedPlan) {
        await changePlanMutation.mutateAsync(selectedPlan);
      }
      
      // Luego procesar el pago
      await processPaymentMutation.mutateAsync();
    } catch (error) {
      console.error('Error en el proceso de pago:', error);
      setIsProcessing(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  const currentPlan = membershipPlans[selectedPlan as keyof typeof membershipPlans];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setLocation('/dashboard')}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver al Dashboard
            </Button>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Completar Membresía</h1>
              <p className="text-sm text-gray-600">Selecciona tu plan y completa el pago</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Selección de Plan */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Elige tu Plan de Membresía
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.entries(membershipPlans).map(([key, plan]) => {
              const IconComponent = plan.icon;
              const isSelected = selectedPlan === key;
              
              return (
                <Card 
                  key={key}
                  className={`relative cursor-pointer transition-all duration-300 ${
                    isSelected 
                      ? 'ring-2 ring-blue-500 shadow-lg scale-105' 
                      : 'hover:shadow-lg hover:scale-102'
                  } ${plan.popular ? 'border-purple-500' : ''}`}
                  onClick={() => handlePlanChange(key)}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                      <Badge className="bg-purple-500 text-white px-3 py-1">
                        <Star className="w-3 h-3 mr-1" />
                        Más Popular
                      </Badge>
                    </div>
                  )}
                  
                  <CardHeader className="text-center pb-4">
                    <div className={`mx-auto w-12 h-12 rounded-full bg-gradient-to-r ${plan.color} flex items-center justify-center mb-4`}>
                      <IconComponent className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="text-lg">{plan.name}</CardTitle>
                    <div className="text-3xl font-bold text-gray-900">
                      ${plan.price}
                      <span className="text-sm font-normal text-gray-600 ml-1">MXN</span>
                    </div>
                    <p className="text-sm text-gray-600">{plan.duration}</p>
                  </CardHeader>
                  
                  <CardContent className="pt-0">
                    <ul className="space-y-3">
                      {plan.features.map((feature, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Resumen del Pago */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Resumen del Pago
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b">
                <span className="font-medium">Plan seleccionado:</span>
                <span className="text-lg font-bold">{currentPlan.name}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="font-medium">Duración:</span>
                <span>{currentPlan.duration}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="font-medium">Total a pagar:</span>
                <span className="text-2xl font-bold text-green-600">
                  ${currentPlan.price} MXN
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Información de Seguridad */}
        <Card className="mb-8 bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-blue-600 mt-1" />
              <div>
                <h3 className="font-semibold text-blue-900 mb-2">Pago Seguro</h3>
                <p className="text-sm text-blue-800">
                  Tu pago está protegido por Clip, una plataforma segura de pagos.
                  Tus datos financieros están encriptados y nunca son almacenados en nuestros servidores.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Botón de Pago */}
        <div className="text-center">
          <Button 
            size="lg"
            className="w-full md:w-auto px-12 py-4 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold text-lg"
            onClick={handlePayment}
            disabled={isProcessing || changePlanMutation.isPending || processPaymentMutation.isPending}
          >
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                Procesando...
              </>
            ) : (
              <>
                <CreditCard className="w-5 h-5 mr-3" />
                Pagar ${currentPlan.price} MXN
              </>
            )}
          </Button>
          
          <p className="text-xs text-gray-600 mt-4 max-w-md mx-auto">
            Al hacer clic en "Pagar", serás redirigido a Clip para completar tu pago de forma segura.
            Tu membresía se activará inmediatamente después del pago exitoso.
          </p>
        </div>
      </div>
    </div>
  );
}