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
    displayPrice: "299",
    duration: "1 mes",
    icon: Crown,
    color: "from-blue-500 to-blue-600",
    paymentId: "PLAN_MENSUAL_299",
    paymentUrl: "https://clip.mx/payment/plan-mensual-299",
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
    displayPrice: "799",
    duration: "3 meses",
    icon: Diamond,
    color: "from-purple-500 to-purple-600",
    popular: true,
    paymentId: "PLAN_TRIMESTRAL_799",
    paymentUrl: "https://clip.mx/payment/plan-trimestral-799",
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
    displayPrice: "1,399",
    duration: "6 meses",
    icon: Gem,
    color: "from-orange-500 to-orange-600",
    paymentId: "PLAN_SEMESTRAL_1399",
    paymentUrl: "https://clip.mx/payment/plan-semestral-1399",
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
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPlan, setSelectedPlan] = useState<string>("mensual");
  const [isProcessing, setIsProcessing] = useState(false);

  // Obtener el plan de la URL o usar el plan actual del usuario
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const planFromUrl = urlParams.get('plan');
    
    console.log('Inicializando página de pago:', {
      planFromUrl,
      userPlan: user?.planMembresia,
      currentSelected: selectedPlan
    });
    
    if (planFromUrl && membershipPlans[planFromUrl as keyof typeof membershipPlans]) {
      console.log(`Usando plan de URL: ${planFromUrl}`);
      setSelectedPlan(planFromUrl);
    } else if (user?.planMembresia && user.planMembresia !== "gratuito") {
      console.log(`Usando plan del usuario: ${user.planMembresia}`);
      setSelectedPlan(user.planMembresia);
    } else {
      console.log('Usando plan por defecto: mensual');
      setSelectedPlan('mensual');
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
      // Invalidación optimizada para actualizar UI instantáneamente
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
    },
    onError: (error) => {
      console.error('Error al cambiar plan:', error);
      // Revertir selección si falla
      setSelectedPlan(user?.planMembresia || 'mensual');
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
      console.log('Iniciando pago con enlace específico:', { 
        plan: selectedPlan, 
        monto: plan.price,
        paymentId: plan.paymentId,
        paymentUrl: plan.paymentUrl
      });
      
      const response = await fetch('/api/payments/create-with-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          planMembresia: selectedPlan,
          monto: plan.price,
          paymentId: plan.paymentId,
          paymentUrl: plan.paymentUrl
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error en el pago');
      }
      
      return await response.json();
    },
    onSuccess: (data: any) => {
      console.log('Respuesta del pago:', data);
      
      if (data?.success) {
        // Actualizar datos del usuario en cache
        queryClient.invalidateQueries({ queryKey: ['/api/user'] });
        
        toast({
          title: "¡Pago exitoso!",
          description: `Tu membresía ${selectedPlan} ha sido activada`,
          variant: "default"
        });
        
        // Redirigir al dashboard inmediatamente tras pago exitoso
        setTimeout(() => {
          setLocation("/dashboard");
        }, 500);
      } else if (data?.paymentUrl) {
        // Si hay URL de Clip, redirigir
        window.location.href = data.paymentUrl;
      }
      
      setIsProcessing(false);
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

  const handlePlanChange = (newPlan: string) => {
    if (newPlan !== selectedPlan) {
      // Actualización INSTANTÁNEA de la UI
      setSelectedPlan(newPlan);
      
      // Guardar en background sin bloquear la UI
      changePlanMutation.mutate(newPlan);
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-32 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-32 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl"></div>
      </div>

      {/* Header */}
      <div className="relative z-10 p-6">
        
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent">
            Completar Membresía
          </h1>
          <p className="text-gray-300 text-sm font-medium">
            Selecciona tu plan y completa el pago
          </p>
        </div>
      </div>

      <div className="relative z-10 max-w-md mx-auto px-6">
        {/* Selección de Plan */}
        <div className="mb-8">
          <div className="text-center space-y-2 mb-6">
            <h3 className="text-lg font-semibold text-white">Selecciona tu Plan de Membresía</h3>
            <p className="text-gray-300 text-sm">Acceso completo a entrenamientos, dietas y seguimiento personalizado</p>
          </div>
          
          <div className="space-y-3">
            {/* Plan Mensual */}
            <button
              type="button"
              className={`relative p-4 rounded-xl border transition-all cursor-pointer w-full text-left ${
                selectedPlan === 'mensual' 
                  ? 'border-pink-500 bg-pink-500/10' 
                  : 'border-white/20 bg-white/5 hover:border-white/30'
              }`}
              onClick={() => handlePlanChange('mensual')}
            >
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-white font-semibold">Plan Mensual</h4>
                  <p className="text-gray-300 text-sm">Acceso completo por 1 mes</p>
                </div>
                <div className="text-right">
                  <p className="text-gray-400 text-sm line-through">$400 MXN</p>
                  <p className={`text-lg font-bold transition-all duration-300 ${
                    selectedPlan === 'mensual' ? 'text-pink-300 scale-110' : 'text-pink-400'
                  }`}>$299 MXN</p>
                </div>
              </div>
            </button>

            {/* Plan Trimestral */}
            <button
              type="button"
              className={`relative p-4 rounded-xl border transition-all cursor-pointer w-full text-left ${
                selectedPlan === 'trimestral' 
                  ? 'border-pink-500 bg-pink-500/10' 
                  : 'border-white/20 bg-white/5 hover:border-white/30'
              }`}
              onClick={() => handlePlanChange('trimestral')}
            >
              <div className="absolute -top-2 right-4">
                <span className="bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs px-2 py-1 rounded-full font-semibold">
                  MÁS POPULAR
                </span>
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-white font-semibold">Plan Trimestral</h4>
                  <p className="text-gray-300 text-sm">Acceso completo por 3 meses</p>
                  <p className="text-green-400 text-xs font-medium">Ahorra $600 MXN</p>
                </div>
                <div className="text-right">
                  <p className="text-gray-400 text-sm line-through">$1,200 MXN</p>
                  <p className={`text-lg font-bold transition-all duration-300 ${
                    selectedPlan === 'trimestral' ? 'text-pink-300 scale-110' : 'text-pink-400'
                  }`}>$799 MXN</p>
                  <p className="text-gray-300 text-xs">$266/mes</p>
                </div>
              </div>
            </button>

            {/* Plan Semestral */}
            <button
              type="button"
              className={`relative p-4 rounded-xl border transition-all cursor-pointer w-full text-left ${
                selectedPlan === 'semestral' 
                  ? 'border-pink-500 bg-pink-500/10' 
                  : 'border-white/20 bg-white/5 hover:border-white/30'
              }`}
              onClick={() => handlePlanChange('semestral')}
            >
              <div className="absolute -top-2 right-4">
                <span className="bg-gradient-to-r from-green-500 to-green-600 text-white text-xs px-2 py-1 rounded-full font-semibold">
                  MEJOR VALOR
                </span>
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-white font-semibold">Plan Semestral</h4>
                  <p className="text-gray-300 text-sm">Acceso completo por 6 meses</p>
                  <p className="text-green-400 text-xs font-medium">Ahorra $1,500 MXN</p>
                </div>
                <div className="text-right">
                  <p className="text-gray-400 text-sm line-through">$1,800 MXN</p>
                  <p className={`text-lg font-bold transition-all duration-300 ${
                    selectedPlan === 'semestral' ? 'text-pink-300 scale-110' : 'text-pink-400'
                  }`}>$1,399 MXN</p>
                  <p className="text-gray-300 text-xs">$233/mes</p>
                </div>
              </div>
            </button>
          </div>

          <div className="bg-white/5 rounded-xl p-4 border border-white/10 mt-6">
            <h4 className="text-white font-medium mb-2">Incluido en todos los planes:</h4>
            <div className="space-y-1 text-gray-300 text-sm">
              <p>✓ Rutinas de entrenamiento personalizadas</p>
              <p>✓ Planes nutricionales completos</p>
              <p>✓ Seguimiento de progreso detallado</p>
            </div>
          </div>
        </div>

        {/* Resumen del Pago */}
        <div className="bg-white/5 rounded-xl p-4 border border-white/10 mb-6">
          <h4 className="text-white font-medium mb-3 flex items-center gap-2">
            <CreditCard className="w-4 h-4" />
            Resumen del Pago
          </h4>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-sm">Plan seleccionado:</span>
              <span className="text-white font-semibold">{currentPlan.name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-sm">Duración:</span>
              <span className="text-white">{currentPlan.duration}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-white/10">
              <span className="text-gray-300 font-medium">Total a pagar:</span>
              <span className="text-pink-400 text-xl font-bold">
                ${membershipPlans[selectedPlan as keyof typeof membershipPlans].price.toLocaleString()} MXN
              </span>
            </div>
          </div>
        </div>

        {/* Información de Seguridad */}
        <div className="bg-blue-500/10 rounded-xl p-4 border border-blue-500/20 mb-6">
          <div className="flex items-start gap-3">
            <Shield className="w-4 h-4 text-blue-400 mt-1" />
            <div>
              <h4 className="font-semibold text-blue-300 mb-1 text-sm">Pago Seguro</h4>
              <p className="text-xs text-blue-200">
                Tu pago está protegido por Clip, una plataforma segura de pagos.
                Tus datos financieros están encriptados y seguros.
              </p>
            </div>
          </div>
        </div>

        {/* Botón de Pago */}
        <div className="text-center space-y-4">
          <Button 
            size="lg"
            className="w-full py-4 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-semibold text-lg border-0 shadow-lg"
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
                Pagar ${membershipPlans[selectedPlan as keyof typeof membershipPlans]?.price.toLocaleString() || '799'} MXN
              </>
            )}
          </Button>

          {/* Botón Cancelar */}
          <Button 
            variant="outline"
            size="lg"
            className="w-full py-4 border-white/30 text-white hover:bg-white/10 hover:text-white hover:border-white/50 font-semibold text-lg bg-transparent"
            onClick={() => {
              // Redirigir según el rol del usuario
              if (user?.rol === 'entrenador') {
                setLocation('/trainer/dashboard');
              } else {
                setLocation('/user/dashboard');
              }
            }}
            disabled={isProcessing || changePlanMutation.isPending || processPaymentMutation.isPending}
          >
            Cancelar
          </Button>
          
          <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
            Al hacer clic en "Pagar", serás redirigido a Clip para completar tu pago de forma segura.
            Tu membresía se activará inmediatamente después del pago exitoso.
          </p>
        </div>
      </div>
    </div>
  );
}