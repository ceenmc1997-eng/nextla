import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { Clock, Diamond, Gem, CreditCard } from 'lucide-react';

interface User {
  id: number;
  email: string;
  nombre: string;
  planMembresia: 'mensual' | 'trimestral' | 'semestral';
  estadoPago: string;
  rol: string;
}

interface MembershipPlan {
  name: string;
  price: number;
  originalPrice: number;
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
    originalPrice: 999,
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
    originalPrice: 2400,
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
    originalPrice: 3600,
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
  const [, setLocation] = useLocation();
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Obtener usuario actual
  const { data: user } = useQuery<User>({
    queryKey: ['/api/user'],
    staleTime: 5 * 60 * 1000,
  });

  // Mutación para cambiar plan
  const changePlanMutation = useMutation({
    mutationFn: async (planType: string) => {
      const response = await fetch('/api/user/plan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ planMembresia: planType }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al cambiar plan');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      toast({
        title: "Plan actualizado",
        description: "Tu plan ha sido guardado correctamente.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Mutación para procesar pago
  const processPaymentMutation = useMutation({
    mutationFn: async (paymentData: any) => {
      const response = await fetch('/api/payments/create-with-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(paymentData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al procesar pago');
      }

      return response.json();
    },
    onSuccess: (data) => {
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      }
    },
    onError: (error: Error) => {
      setIsProcessing(false);
      toast({
        title: "Error en el pago",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  const currentPlan = membershipPlans[user.planMembresia];
  if (!currentPlan) {
    setLocation('/extended-registration');
    return null;
  }

  const handlePlanChange = async (planType: string) => {
    if (user.planMembresia === planType) return;
    
    try {
      await changePlanMutation.mutateAsync(planType);
    } catch (error) {
      // Error ya manejado en onError
    }
  };

  const handlePayment = async () => {
    setIsProcessing(true);
    
    try {
      const paymentData = {
        planMembresia: user.planMembresia,
        monto: currentPlan.price,
        paymentId: currentPlan.paymentId,
        paymentUrl: currentPlan.paymentUrl
      };

      await processPaymentMutation.mutateAsync(paymentData);
    } catch (error) {
      // Error ya manejado en onError
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 py-8 px-4">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">
            Completa tu Pago
          </h1>
          <p className="text-gray-300">
            Activa tu membresía para comenzar tu transformación fitness
          </p>
        </div>

        {/* Selector de Planes */}
        <div className="mb-8">
          <h3 className="text-white font-semibold text-lg mb-4">
            Selecciona tu plan
          </h3>
          <div className="space-y-3">
            {Object.entries(membershipPlans).map(([key, plan]) => (
              <button
                key={key}
                type="button"
                onClick={() => handlePlanChange(key)}
                disabled={changePlanMutation.isPending}
                className={`relative p-4 rounded-xl border transition-all cursor-pointer w-full text-left ${
                  user?.planMembresia === key
                    ? 'border-pink-500 bg-pink-500/10'
                    : 'border-white/20 bg-white/5 hover:border-white/30'
                } ${changePlanMutation.isPending ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {plan.popular && (
                  <div className="absolute -top-2 right-4">
                    <span className="bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs px-2 py-1 rounded-full font-semibold">
                      MÁS POPULAR
                    </span>
                  </div>
                )}
                
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-white font-semibold">{plan.name}</h4>
                    <p className="text-gray-300 text-sm">Acceso completo por {plan.duration}</p>
                    {plan.originalPrice > plan.price && (
                      <p className="text-green-400 text-xs font-medium">Ahorra ${plan.originalPrice - plan.price} MXN</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-gray-400 text-sm line-through">${plan.originalPrice} MXN</p>
                    <p className="text-pink-400 text-lg font-bold">${plan.displayPrice} MXN</p>
                    {key === 'trimestral' && <p className="text-gray-300 text-xs">$600/mes</p>}
                    {key === 'semestral' && <p className="text-gray-300 text-xs">$400/mes</p>}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Resumen del Plan Seleccionado */}
        <div className="bg-white/5 rounded-xl p-6 mb-6 border border-white/10">
          <h3 className="text-white font-semibold text-lg mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-pink-400" />
            Resumen del Pago
          </h3>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Plan seleccionado:</span>
              <span className="text-white font-medium">{currentPlan.name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Duración:</span>
              <span className="text-white">{currentPlan.duration}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Precio regular:</span>
              <span className="text-gray-400 line-through">${currentPlan.originalPrice} MXN</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-white/10">
              <span className="text-white font-semibold">Total a pagar:</span>
              <div className="text-right">
                <span className="text-pink-400 font-bold text-xl">${currentPlan.price} MXN</span>
                <p className="text-green-400 text-sm">Ahorras ${currentPlan.originalPrice - currentPlan.price} MXN</p>
              </div>
            </div>
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="space-y-3">
          {/* Botón de Pago Principal */}
          <button 
            onClick={handlePayment}
            disabled={isProcessing || changePlanMutation.isPending || processPaymentMutation.isPending}
            className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white py-4 px-6 rounded-xl font-semibold text-lg transition-all duration-200 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                Procesando pago...
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <CreditCard className="w-5 h-5" />
                Pagar ${currentPlan.price} MXN con Clip
              </div>
            )}
          </button>

          {/* Botón Cancelar */}
          <button 
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setLocation('/dashboard');
            }}
            className="w-full bg-white/10 hover:bg-white/20 text-white py-3 px-6 rounded-xl font-medium transition-all duration-200 border border-white/20"
          >
            Cancelar
          </button>
        </div>

        {/* Información de Seguridad */}
        <div className="mt-6 text-center">
          <p className="text-gray-300 text-sm mb-2">
            Pago 100% seguro procesado por Clip
          </p>
          <div className="flex items-center justify-center gap-4 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              SSL Seguro
            </span>
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              Datos Protegidos
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}