import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { usePlanSelection } from '@/hooks/usePlanSelection';
import { Clock, Diamond, Gem, CreditCard, RefreshCw, Zap, Shield } from 'lucide-react';

interface User {
  id: number;
  email: string;
  nombre: string;
  planMembresia: 'mensual' | 'trimestral' | 'semestral';
  estadoPago: string;
  rol: string;
  precioMensualPersonalizado?: string;
  precioTrimestralPersonalizado?: string;
  precioSemestralPersonalizado?: string;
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

// Configuración de planes para Stripe
const membershipPlans: Record<string, MembershipPlan> = {
  mensual: {
    name: "Plan Mensual", 
    price: 799,
    originalPrice: 900,
    displayPrice: "799",
    duration: "1 mes",
    icon: Clock,
    color: "from-blue-500 to-blue-600",
    paymentId: "mensual",
    paymentUrl: "",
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
    paymentId: "trimestral",
    paymentUrl: "",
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
    originalPrice: 3900,
    displayPrice: "2,400",
    duration: "6 meses",
    icon: Gem,
    color: "from-orange-500 to-orange-600",
    paymentId: "semestral",
    paymentUrl: "",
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

  // Detectar si es una renovación desde la URL
  const urlParams = new URLSearchParams(window.location.search);
  const isRenewal = urlParams.get('renovacion') === 'true';

  // Hook para selección de planes en tiempo real
  const { selectedPlan, selectPlan, isUpdating, isLoading } = usePlanSelection(
    isRenewal ? 'renovacion' : 'pago_inicial'
  );

  // Obtener usuario actual con precios personalizados
  const { data: user } = useQuery<User>({
    queryKey: ['/api/user'],
    staleTime: 0, // Siempre obtener datos frescos para precios en tiempo real
    refetchOnWindowFocus: true,
    refetchInterval: 30000, // Actualizar cada 30 segundos
  });

  // Función para obtener precios dinámicos basados en precios personalizados del usuario
  const getDynamicPricing = (planType: string) => {
    const basePlan = membershipPlans[planType];
    
    if (!user) return basePlan;
    
    let customPrice = null;
    
    // Verificar si hay precios personalizados
    switch (planType) {
      case 'mensual':
        if (user.precioMensualPersonalizado) {
          customPrice = parseFloat(user.precioMensualPersonalizado);
        }
        break;
      case 'trimestral':
        if (user.precioTrimestralPersonalizado) {
          customPrice = parseFloat(user.precioTrimestralPersonalizado);
        }
        break;
      case 'semestral':
        if (user.precioSemestralPersonalizado) {
          customPrice = parseFloat(user.precioSemestralPersonalizado);
        }
        break;
    }
    
    // Si no hay precio personalizado, devolver el plan base
    if (!customPrice) {
      return basePlan;
    }
    
    // Si hay precio personalizado, mantener el precio original real y usar el precio personalizado
    return {
      ...basePlan,
      price: customPrice,
      displayPrice: customPrice.toLocaleString(),
      // Mantener siempre los precios originales reales para mostrar el ahorro correcto
      originalPrice: basePlan.originalPrice
    };
  };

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
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      const planName = membershipPlans[variables as keyof typeof membershipPlans]?.name;
      toast({
        title: "Plan seleccionado",
        description: `${planName} ha sido guardado correctamente.`,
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

  // Mutación para crear sesión de checkout de Stripe
  const createCheckoutSessionMutation = useMutation({
    mutationFn: async (paymentData: any) => {
      const response = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(paymentData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al crear sesión de pago');
      }

      return response.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        // Redirigir a Stripe Checkout o página de éxito en modo desarrollo
        window.location.href = data.url;
      } else if (data.success && data.membership?.status === 'active') {
        // En modo desarrollo, redirigir directamente al dashboard
        queryClient.invalidateQueries({ queryKey: ['/api/user'] });
        toast({
          title: "¡Pago exitoso!",
          description: `Membresía ${data.membership.plan} activada correctamente.`,
        });
        setLocation('/dashboard');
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

  // Plan actual seleccionado en tiempo real para resumen y pago con precios personalizados
  const currentPlan = getDynamicPricing(selectedPlan) || getDynamicPricing('mensual');
  
  // Verificar si el usuario no tiene plan (registro no completado)
  if (!user.planMembresia) {
    setLocation('/extended-registration');
    return null;
  }

  const handlePlanChange = async (planType: string) => {
    // Solo cambiar si es diferente al plan seleccionado actualmente
    if (selectedPlan === planType) {
      return; // No hacer nada si ya está seleccionado
    }
    
    console.log(`Cambiando plan de ${selectedPlan} a ${planType}`);
    
    // Usar el hook de selección en tiempo real que guarda inmediatamente en la base de datos
    selectPlan(planType);
  };

  const handlePayment = async () => {
    setIsProcessing(true);
    
    try {
      const paymentData = {
        planMembresia: selectedPlan,
        monto: currentPlan.price
      };

      await createCheckoutSessionMutation.mutateAsync(paymentData);
    } catch (error) {
      // Error ya manejado en onError
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 py-2 px-3">
      <div className="max-w-sm mx-auto bg-white/10 backdrop-blur-lg rounded-3xl shadow-2xl border border-white/20 p-4">
        {/* Header Profesional */}
        <div className="text-center mb-6">
          <h1 className="text-xl font-bold text-white mb-2">
            {isRenewal ? 'Renovar Membresía' : 'Completa tu Pago'}
          </h1>
          <p className="text-gray-200 text-xs leading-relaxed">
            {isRenewal ? 'Continúa tu transformación fitness sin interrupciones' : 'Activa tu membresía para comenzar tu transformación fitness'}
          </p>
        </div>

        {/* Banner de Renovación */}
        {isRenewal && (
          <div className="mb-8 bg-gradient-to-r from-amber-500/20 to-orange-500/20 backdrop-blur-lg rounded-2xl border border-amber-400/30 p-6">
            <div className="flex items-center gap-3 mb-3">
              <RefreshCw className="w-6 h-6 text-amber-400" />
              <h3 className="text-xl font-bold text-amber-100">
                Renovación de Membresía
              </h3>
            </div>
            <p className="text-amber-100/90 text-base leading-relaxed">
              Estás renovando tu membresía por otro período. Mantén tu acceso completo a todas las funciones premium y continúa tu progreso sin interrupciones.
            </p>
          </div>
        )}

        {/* Banner de Precios Personalizados */}
        {user && (user.precioMensualPersonalizado || user.precioTrimestralPersonalizado || user.precioSemestralPersonalizado) && (
          <div className="mb-3 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 backdrop-blur-lg rounded-xl border border-emerald-400/30 p-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-5 h-5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center flex-shrink-0">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3.293 9.707a1 1 0 010-1.414l6-6a1 1 0 011.414 0l6 6a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L4.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <h3 className="text-xs font-bold text-emerald-100">
                Precios Personalizados
              </h3>
            </div>
            <p className="text-emerald-100/90 text-xs leading-snug">
              Tu entrenador ha configurado precios especiales para ti.
            </p>
          </div>
        )}

        {/* Selector de Planes */}
        <div className="mb-4">
          <div className="mb-3 flex items-center">
            <CreditCard className="w-4 h-4 text-pink-400 mr-2" />
            <h3 className="text-white font-semibold text-sm">
              Elige tu Plan de Membresía
            </h3>
          </div>
          <p className="text-gray-300 text-xs mb-3">
            Puedes cambiar tu plan antes de proceder al pago
          </p>
          <div className="space-y-2">
            {Object.entries(membershipPlans).map(([key]) => {
              const plan = getDynamicPricing(key);
              const isSelected = selectedPlan === key;
              return (
              <button
                key={key}
                type="button"
                onClick={() => handlePlanChange(key)}
                disabled={isUpdating || isLoading}
                className={`relative p-3 rounded-xl border-2 transition-all duration-200 w-full text-left ${
                  isSelected
                    ? 'border-pink-500 bg-pink-500/10'
                    : 'border-white/20 bg-white/5 hover:border-pink-300'
                } ${isUpdating || isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {plan.popular && (
                  <div className="absolute -top-2 right-4">
                    <span className="bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs px-2 py-1 rounded-full font-bold">
                      MÁS POPULAR
                    </span>
                  </div>
                )}
                
                {/* Indicador de selección */}
                {isSelected && (
                  <div className="absolute top-3 right-3">
                    <div className="w-5 h-5 bg-pink-500 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                )}
                
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0 pr-3">
                    <div className="flex flex-wrap items-center gap-1 mb-1">
                      <h4 className="text-white font-bold text-sm">
                        {plan.name}
                      </h4>
                      {user && (
                        (key === 'mensual' && user.precioMensualPersonalizado) ||
                        (key === 'trimestral' && user.precioTrimestralPersonalizado) ||
                        (key === 'semestral' && user.precioSemestralPersonalizado)
                      ) && (
                        <span className="px-1.5 py-0.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full text-xs font-semibold text-white">
                          PERSONALIZADO
                        </span>
                      )}
                      {isSelected && (
                        <span className="text-xs bg-pink-500 text-white px-1.5 py-0.5 rounded-full">SELECCIONADO</span>
                      )}
                    </div>
                    <p className="text-gray-300 text-xs">Acceso completo por {plan.duration}</p>
                    {plan.originalPrice > plan.price && (
                      <p className="text-green-400 text-xs font-semibold flex items-center gap-1 mt-0.5">
                        <svg className="w-3 h-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className="truncate">Ahorra ${(plan.originalPrice - plan.price).toLocaleString()} MXN</span>
                      </p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-gray-400 text-xs line-through">${plan.originalPrice.toLocaleString()}</p>
                    <p className="text-pink-400 text-xl font-bold">${plan.displayPrice}</p>
                    <p className="text-gray-400 text-xs">MXN</p>
                    {key === 'trimestral' && <p className="text-gray-300 text-xs">$600/mes</p>}
                    {key === 'semestral' && <p className="text-gray-300 text-xs">$400/mes</p>}
                  </div>
                </div>
              </button>
              );
            })}
          </div>
        </div>

        {/* Resumen del Plan Seleccionado */}
        <div className="bg-white/5 rounded-xl p-3 mb-3 border border-white/10">
          <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-pink-400" />
            Resumen del Pago
          </h3>
          
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-xs">Plan seleccionado:</span>
              <span className="text-white font-semibold text-xs">{currentPlan.name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-xs">Duración:</span>
              <span className="text-white text-xs">{currentPlan.duration}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-xs">Precio regular:</span>
              <span className="text-gray-400 line-through text-xs">${currentPlan.originalPrice.toLocaleString()} MXN</span>
            </div>
            <div className="border-t border-white/20 pt-2">
              <div className="flex justify-between items-center">
                <span className="text-white font-bold text-sm">Total a pagar:</span>
                <div className="text-right">
                  <span className="text-pink-400 font-bold text-lg">${currentPlan.price.toLocaleString()} MXN</span>
                </div>
              </div>
              <div className="flex justify-end mt-1">
                <span className="text-green-400 text-xs font-semibold">Ahorras ${(currentPlan.originalPrice - currentPlan.price).toLocaleString()} MXN</span>
              </div>
            </div>
          </div>
        </div>

        {/* Información de Seguridad de Stripe */}
        <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl p-3 mb-3 border border-blue-400/30">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 1l3 6 6 3-6 3-3 6-3-6-6-3 6-3 3-6z"/>
              </svg>
            </div>
            <div>
              <h4 className="text-white font-bold text-sm">Pago Seguro con Stripe</h4>
              <p className="text-blue-200 text-xs">Protección avanzada para tus datos bancarios</p>
            </div>
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="space-y-2">
          {/* Botón de Pago Principal */}
          <button 
            onClick={handlePayment}
            disabled={isProcessing || changePlanMutation.isPending || createCheckoutSessionMutation.isPending}
            className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white py-3 px-4 rounded-xl font-bold text-sm transition-all duration-200 disabled:cursor-not-allowed shadow-lg shadow-pink-500/25 hover:shadow-pink-500/40"
          >
            {isProcessing ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                Procesando pago...
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2">
                {isRenewal ? <RefreshCw className="w-4 h-4" /> : <CreditCard className="w-4 h-4" />}
                {isRenewal ? 'Renovar' : 'Pagar'} ${currentPlan.price.toLocaleString()} MXN
              </div>
            )}
          </button>

          {/* Botón Cancelar */}
          <button 
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Botón cancelar presionado - navegando a dashboard');
              setLocation('/user/dashboard');
            }}
            className="w-full bg-white/10 hover:bg-white/20 text-white py-3 px-6 rounded-xl font-semibold transition-all duration-200 border border-white/30 hover:border-white/50"
          >
            Cancelar
          </button>
        </div>

        {/* Información de Seguridad */}
        <div className="mt-4 text-center">
          <p className="text-gray-300 text-xs mb-2">
            Pago 100% seguro procesado por Stripe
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