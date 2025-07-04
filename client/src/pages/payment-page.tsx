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
    originalPrice: 999,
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
    originalPrice: 3600,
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
    if (!user) return membershipPlans[planType];
    
    const basePlan = membershipPlans[planType];
    let customPrice = basePlan.price;
    
    // Aplicar precios personalizados si existen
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
    
    return {
      ...basePlan,
      price: customPrice,
      displayPrice: customPrice.toLocaleString(),
      // Recalcular ahorro si hay precio personalizado
      originalPrice: customPrice > basePlan.originalPrice ? customPrice : basePlan.originalPrice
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
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 py-8 px-4">
      <div className="max-w-lg mx-auto bg-white/10 backdrop-blur-lg rounded-3xl shadow-2xl border border-white/20 p-8">
        {/* Header Profesional */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-white mb-3">
            {isRenewal ? 'Renovar Membresía' : 'Completa tu Pago'}
          </h1>
          <p className="text-gray-200 text-lg">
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
          <div className="mb-6 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 backdrop-blur-lg rounded-2xl border border-emerald-400/30 p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3.293 9.707a1 1 0 010-1.414l6-6a1 1 0 011.414 0l6 6a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L4.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-emerald-100">
                Precios Personalizados Aplicados
              </h3>
            </div>
            <p className="text-emerald-100/90 text-sm leading-relaxed">
              Tu entrenador ha configurado precios especiales para ti. Los precios mostrados reflejan tu tarifa personalizada.
            </p>
          </div>
        )}

        {/* Selector de Planes */}
        <div className="mb-8">
          <h3 className="text-white font-semibold text-lg mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-pink-400" />
            Elige tu Plan de Membresía
          </h3>
          <p className="text-gray-300 text-sm mb-6">
            Puedes cambiar tu plan antes de proceder al pago
          </p>
          <div className="space-y-4">
            {Object.entries(membershipPlans).map(([key]) => {
              const plan = getDynamicPricing(key);
              return (
              <button
                key={key}
                type="button"
                onClick={() => handlePlanChange(key)}
                disabled={isUpdating || isLoading}
                className={`relative p-5 rounded-2xl border-2 transition-all duration-300 cursor-pointer w-full text-left transform hover:scale-[1.02] ${
                  selectedPlan === key
                    ? 'border-pink-500 bg-gradient-to-r from-pink-500/20 to-purple-600/20 shadow-lg shadow-pink-500/25 ring-2 ring-pink-500/40'
                    : 'border-white/20 bg-white/5 hover:border-pink-300 hover:bg-gradient-to-r hover:from-pink-500/10 hover:to-purple-600/10'
                } ${isUpdating || isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 right-6">
                    <span className="bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs px-3 py-1.5 rounded-full font-bold shadow-lg">
                      MÁS POPULAR
                    </span>
                  </div>
                )}
                
                {/* Indicador de selección en tiempo real */}
                {selectedPlan === key && (
                  <div className="absolute top-4 left-4">
                    <div className="w-6 h-6 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg shadow-pink-500/50 animate-pulse">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                )}
                
                {/* Loading indicator para plan siendo cambiado en tiempo real */}
                {(isUpdating || isLoading) && selectedPlan === key && (
                  <div className="absolute inset-0 bg-black/20 rounded-2xl flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  </div>
                )}
                
                <div className="flex justify-between items-start">
                  <div className="flex-1 ml-8">
                    <h4 className="text-white font-bold text-lg mb-1 flex items-center gap-2">
                      {plan.name}
                      {user && (
                        (key === 'mensual' && user.precioMensualPersonalizado) ||
                        (key === 'trimestral' && user.precioTrimestralPersonalizado) ||
                        (key === 'semestral' && user.precioSemestralPersonalizado)
                      ) && (
                        <span className="px-2 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full text-xs font-semibold text-white">
                          PERSONALIZADO
                        </span>
                      )}
                      {selectedPlan === key && (
                        <span className="text-xs bg-pink-500 text-white px-2 py-1 rounded-full">SELECCIONADO</span>
                      )}
                    </h4>
                    <p className="text-gray-300 text-sm mb-2">Acceso completo por {plan.duration}</p>
                    {plan.originalPrice > plan.price && (
                      <p className="text-green-400 text-sm font-semibold flex items-center gap-1">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Ahorra ${(plan.originalPrice - plan.price).toLocaleString()} MXN
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-gray-400 text-sm line-through">${plan.originalPrice.toLocaleString()} MXN</p>
                    <p className="text-pink-400 text-2xl font-bold">${plan.displayPrice} MXN</p>
                    {key === 'trimestral' && <p className="text-gray-300 text-sm">$600/mes</p>}
                    {key === 'semestral' && <p className="text-gray-300 text-sm">$400/mes</p>}
                  </div>
                </div>
              </button>
              );
            })}
          </div>
        </div>

        {/* Información de Seguridad de Stripe */}
        <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl p-6 mb-6 border border-blue-400/30">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 1l3 6 6 3-6 3-3 6-3-6-6-3 6-3 3-6z"/>
              </svg>
            </div>
            <div>
              <h4 className="text-white font-bold text-lg">Pago Seguro con Stripe</h4>
              <p className="text-blue-200 text-sm">Protección avanzada para tus datos bancarios</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2 text-blue-100">
              <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Encriptación SSL 256-bit
            </div>
            <div className="flex items-center gap-2 text-blue-100">
              <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              PCI DSS Nivel 1
            </div>
            <div className="flex items-center gap-2 text-blue-100">
              <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Protección contra fraude
            </div>
            <div className="flex items-center gap-2 text-blue-100">
              <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Usado por millones
            </div>
          </div>
        </div>

        {/* Resumen del Plan Seleccionado */}
        <div className="bg-white/5 rounded-xl p-6 mb-6 border border-white/10">
          <h3 className="text-white font-semibold text-lg mb-6 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-pink-400" />
            Resumen del Pago
          </h3>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-base">Plan seleccionado:</span>
              <span className="text-white font-semibold">{currentPlan.name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-base">Duración:</span>
              <span className="text-white">{currentPlan.duration}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-base">Precio regular:</span>
              <span className="text-gray-400 line-through text-base">${currentPlan.originalPrice.toLocaleString()} MXN</span>
            </div>
            <div className="border-t border-white/20 pt-4">
              <div className="flex justify-between items-center">
                <span className="text-white font-bold text-lg">Total a pagar:</span>
                <div className="text-right">
                  <span className="text-pink-400 font-bold text-2xl">${currentPlan.price.toLocaleString()} MXN</span>
                </div>
              </div>
              <div className="flex justify-end mt-2">
                <span className="text-green-400 text-base font-semibold">Ahorras ${(currentPlan.originalPrice - currentPlan.price).toLocaleString()} MXN</span>
              </div>
            </div>
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="space-y-4">
          {/* Botón de Pago Principal */}
          <button 
            onClick={handlePayment}
            disabled={isProcessing || changePlanMutation.isPending || createCheckoutSessionMutation.isPending}
            className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white py-4 px-6 rounded-xl font-bold text-lg transition-all duration-200 disabled:cursor-not-allowed shadow-lg shadow-pink-500/25 hover:shadow-pink-500/40 transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {isProcessing ? (
              <div className="flex items-center justify-center gap-3">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                Procesando pago...
              </div>
            ) : (
              <div className="flex items-center justify-center gap-3">
                {isRenewal ? <RefreshCw className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
                {isRenewal ? 'Renovar' : 'Pagar'} ${currentPlan.price.toLocaleString()} MXN con Stripe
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
            className="w-full bg-white/10 hover:bg-white/20 text-white py-3 px-6 rounded-xl font-semibold transition-all duration-200 border border-white/30 hover:border-white/50 transform hover:scale-[1.01] active:scale-[0.99]"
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