import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { Clock, Diamond, Gem, CreditCard } from 'lucide-react';

interface MembershipPlan {
  name: string;
  price: number;
  displayPrice: string;
  duration: string;
  icon: any;
  color: string;
  paymentId: string;
  paymentUrl: string;
  features: string[];
  popular?: boolean;
}

// Configuración de planes con enlaces reales de Clip
const membershipPlans: Record<string, MembershipPlan> = {
  mensual: {
    name: "Plan Mensual",
    price: 799,
    displayPrice: "799",
    duration: "1 mes",
    icon: Clock,
    color: "from-blue-500 to-blue-600",
    paymentId: "PLM001MS",
    paymentUrl: "https://pago.clip.mx/v3/4e3407d5-d2cc-4df0-9231-6d5589e45b1d",
    features: [
      "Acceso completo por 30 días",
      "Rutinas personalizadas",
      "Planes nutricionales",
      "Seguimiento de progreso",
      "Comunicación con entrenadores",
      "Soporte prioritario"
    ]
  },
  trimestral: {
    name: "Plan Trimestral",
    price: 1800,
    displayPrice: "1,800",
    duration: "3 meses",
    icon: Diamond,
    color: "from-purple-500 to-purple-600",
    popular: true,
    paymentId: "PLT003MS",
    paymentUrl: "https://pago.clip.mx/v3/[TRIMESTRAL-LINK]", // Pendiente del enlace
    features: [
      "Acceso completo por 90 días",
      "Todo del plan mensual",
      "Ahorra $600 MXN",
      "Evaluaciones mensuales",
      "Planes avanzados de nutrición",
      "Seguimiento de progreso detallado"
    ]
  },
  semestral: {
    name: "Plan Semestral",
    price: 2400,
    displayPrice: "2,400",
    duration: "6 meses",
    icon: Gem,
    color: "from-orange-500 to-orange-600",
    paymentId: "PLS006MS",
    paymentUrl: "https://pago.clip.mx/v3/[SEMESTRAL-LINK]", // Pendiente del enlace
    features: [
      "Acceso completo por 180 días",
      "Todo del plan trimestral",
      "Ahorra $1,500 MXN",
      "Consultas nutricionales personalizadas",
      "Planes de entrenamiento avanzados",
      "Sesiones de seguimiento semanales",
      "Acceso a contenido premium"
    ]
  }
};

export default function PaymentPage() {
  const [selectedPlan, setSelectedPlan] = useState('mensual');
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  // Mutation para cambiar plan seleccionado
  const changePlanMutation = useMutation({
    mutationFn: async (newPlan: string) => {
      console.log('Cambiando plan seleccionado a:', newPlan);
      
      const response = await fetch('/api/payments/change-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ planMembresia: newPlan })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al cambiar plan');
      }
      
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
    }
  });

  // Mutation para procesar el pago con enlaces específicos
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
        // Redirigir al enlace específico del plan
        window.location.href = data.paymentUrl;
      }
      
      setIsProcessing(false);
    },
    onError: (error) => {
      console.error('Error al procesar pago:', error);
      setIsProcessing(false);
      toast({
        title: "Error en el pago",
        description: error.message || "No se pudo procesar el pago. Inténtalo de nuevo.",
        variant: "destructive"
      });
    }
  });

  const handlePlanChange = async (plan: string) => {
    if (plan === selectedPlan) return;
    
    setSelectedPlan(plan);
    try {
      await changePlanMutation.mutateAsync(plan);
      toast({
        title: "Plan actualizado",
        description: `Plan ${plan} seleccionado`,
        variant: "default"
      });
    } catch (error) {
      console.error('Error cambiando plan:', error);
    }
  };

  const handlePayment = async () => {
    if (isProcessing || processPaymentMutation.isPending) return;
    
    setIsProcessing(true);
    try {
      await processPaymentMutation.mutateAsync();
    } catch (error) {
      console.error('Error en el pago:', error);
      setIsProcessing(false);
    }
  };

  const currentPlan = membershipPlans[selectedPlan as keyof typeof membershipPlans];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-purple-700 to-purple-800 p-4">
      <div className="max-w-md mx-auto py-8">
        
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">
            Completar Membresía
          </h1>
          <p className="text-purple-100/80 text-sm">
            Selecciona tu plan y completa el pago
          </p>
        </div>

        {/* Selección de Plan */}
        <div className="space-y-4 mb-8">
          {/* Plan Mensual */}
          <div className={`bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl p-4 border-2 transition-all cursor-pointer ${
            selectedPlan === 'mensual' ? 'border-orange-500 shadow-lg' : 'border-orange-200'
          }`} onClick={() => handlePlanChange('mensual')}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="text-gray-800 font-semibold text-lg">Plan Mensual</h4>
                  <p className="text-gray-600 text-sm">Completa tu pago para activar tu membresía</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-gray-500 text-sm line-through">$900 MXN</p>
                <p className="text-pink-500 font-bold text-xl">$799 MXN</p>
              </div>
            </div>
          </div>

          {/* Plan Trimestral */}
          <div className={`bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl p-4 border-2 transition-all cursor-pointer relative ${
            selectedPlan === 'trimestral' ? 'border-orange-500 shadow-lg' : 'border-orange-200'
          }`} onClick={() => handlePlanChange('trimestral')}>
            {/* Badge de "Más Popular" */}
            <div className="absolute -top-2 right-4">
              <span className="bg-orange-500 text-white text-xs px-3 py-1 rounded-full font-semibold">
                MÁS POPULAR
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center">
                  <Diamond className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="text-gray-800 font-semibold text-lg">Plan Trimestral</h4>
                  <p className="text-gray-600 text-sm">Completa tu pago para activar tu membresía</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-gray-500 text-sm line-through">$2,400 MXN</p>
                <p className="text-pink-500 font-bold text-xl">$1,800 MXN</p>
                <p className="text-green-600 text-xs">Ahorra $600 MXN</p>
                <p className="text-gray-600 text-xs">$600/mes</p>
              </div>
            </div>
          </div>

          {/* Plan Semestral */}
          <div className={`bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl p-4 border-2 transition-all cursor-pointer ${
            selectedPlan === 'semestral' ? 'border-orange-500 shadow-lg' : 'border-orange-200'
          }`} onClick={() => handlePlanChange('semestral')}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center">
                  <Gem className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="text-gray-800 font-semibold text-lg">Plan Semestral</h4>
                  <p className="text-gray-600 text-sm">Completa tu pago para activar tu membresía</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-gray-500 text-sm line-through">$3,900 MXN</p>
                <p className="text-pink-500 font-bold text-xl">$2,400 MXN</p>
                <p className="text-green-600 text-xs">Ahorra $1,500 MXN</p>
                <p className="text-gray-600 text-xs">$400/mes</p>
              </div>
            </div>
          </div>
        </div>

        {/* Plan Seleccionado - Estilo de la imagen */}
        <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl p-4 border-2 border-orange-200 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-gray-600 text-sm font-medium">🕒 Pendiente</p>
                <h4 className="text-gray-800 font-semibold text-lg">{currentPlan.name}</h4>
                <p className="text-gray-600 text-sm">Completa tu pago para activar tu membresía</p>
              </div>
            </div>
            <button 
              onClick={handlePayment}
              disabled={isProcessing || changePlanMutation.isPending || processPaymentMutation.isPending}
              className="bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white px-6 py-2 rounded-xl font-medium transition-colors disabled:cursor-not-allowed"
            >
              {isProcessing ? 'Procesando...' : 'Pagar Ahora'}
            </button>
          </div>
        </div>

        {/* Resumen del Plan */}
        <div className="bg-white/10 rounded-xl p-4 border border-white/20">
          <h4 className="text-white font-medium mb-3 flex items-center gap-2">
            <CreditCard className="w-4 h-4" />
            Resumen del Plan
          </h4>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-purple-100/80 text-sm">Plan:</span>
              <span className="text-white font-semibold">{currentPlan.name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-purple-100/80 text-sm">Duración:</span>
              <span className="text-white">{currentPlan.duration}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-white/20">
              <span className="text-purple-100/80 font-medium">Total:</span>
              <span className="text-orange-400 text-xl font-bold">
                ${currentPlan.price.toLocaleString()} MXN
              </span>
            </div>
          </div>
        </div>

        {/* Incluido en el plan */}
        <div className="bg-white/5 rounded-xl p-4 border border-white/10 mt-4">
          <h4 className="text-white font-medium mb-2">Incluido en todos los planes:</h4>
          <div className="space-y-1 text-purple-100/80 text-sm">
            <p>✓ Rutinas de entrenamiento personalizadas</p>
            <p>✓ Planes nutricionales completos</p>
            <p>✓ Seguimiento de progreso detallado</p>
            <p>✓ Chat con entrenadores profesionales</p>
            <p>✓ Acceso a biblioteca de ejercicios</p>
          </div>
        </div>
      </div>
    </div>
  );
}