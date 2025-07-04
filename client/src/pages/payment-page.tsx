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

  // Plan actual seleccionado en tiempo real para resumen y pago
  const currentPlan = membershipPlans[selectedPlan] || membershipPlans.mensual;
  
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
            {Object.entries(membershipPlans).map(([key, plan]) => (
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
            ))}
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

        {/* Información de Seguridad con Stripe */}
        <div className="mt-6 text-center">
          <p className="text-gray-300 text-sm mb-2">
            Pago 100% seguro procesado por
          </p>
          <div className="flex justify-center mb-3">
            <svg 
              width="50" 
              height="21" 
              viewBox="0 0 50 21" 
              className="opacity-90"
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <path 
                d="M49.3594 7.0282C49.3594 5.2816 48.0234 4.2188 46.0781 4.2188C44.1328 4.2188 42.7969 5.2816 42.7969 7.0282C42.7969 8.775 44.1328 9.8375 46.0781 9.8375C48.0234 9.8375 49.3594 8.775 49.3594 7.0282ZM46.0781 8.7094C44.7734 8.7094 43.9688 7.9688 43.9688 7.0282C43.9688 6.0875 44.7734 5.3469 46.0781 5.3469C47.3828 5.3469 48.1875 6.0875 48.1875 7.0282C48.1875 7.9688 47.3828 8.7094 46.0781 8.7094ZM42.1875 9.7031V4.3594H40.0625V1.7625H38.8906V4.3594H37.2969V5.4875H38.8906V7.8094C38.8906 9.275 39.5781 9.8375 41.0156 9.8375H42.1875V8.7094H41.2313C40.6063 8.7094 40.0625 8.6094 40.0625 7.8094V5.4875H42.1875V9.7031ZM35.1875 9.7031V7.2938C35.1875 5.8594 34.4688 5.2125 33.0938 5.2125C32.1531 5.2125 31.4875 5.6219 30.8938 6.3469L31.6875 7.2C32.0938 6.6531 32.6094 6.3 33.2938 6.3C33.8563 6.3 34.0156 6.6219 34.0156 7.1531V7.5094H32.7875C31.0938 7.5094 30.0938 8.2969 30.0938 9.4781C30.0938 10.6594 31.0938 11.4469 32.7875 11.4469H34.0156V11.8C34.0156 12.3312 33.8563 12.6531 33.2938 12.6531C32.6094 12.6531 32.0938 12.3 31.6875 11.7531L30.8938 12.6062C31.4875 13.3312 32.1531 13.7406 33.0938 13.7406C34.4688 13.7406 35.1875 13.0938 35.1875 11.6594V9.7031ZM34.0156 10.3594V8.5969H32.9938C32.2031 8.5969 31.7313 8.9344 31.7313 9.4781C31.7313 10.0219 32.2031 10.3594 32.9938 10.3594H34.0156ZM28.3594 13.5969V9.7031H26.5V7.2938C26.5 6.0594 27.1563 5.3469 28.5313 5.3469H28.8906V4.2188H28.2969C26.6094 4.2188 25.3281 5.4688 25.3281 7.2938V9.7031H24.0625V10.8312H25.3281V13.5969H28.3594ZM22.4063 13.7406C24.35 13.7406 25.6875 12.675 25.6875 10.9281C25.6875 9.1813 24.35 8.1188 22.4063 8.1188C20.4625 8.1188 19.125 9.1813 19.125 10.9281C19.125 12.675 20.4625 13.7406 22.4063 13.7406ZM22.4063 12.6125C21.1016 12.6125 20.2969 11.8719 20.2969 10.9281C20.2969 9.9844 21.1016 9.2469 22.4063 9.2469C23.7109 9.2469 24.5156 9.9844 24.5156 10.9281C24.5156 11.8719 23.7109 12.6125 22.4063 12.6125ZM17.3125 13.5969V8.2594H15.1875V5.6625H14.0156V8.2594H12.4219V9.3875H14.0156V11.7094C14.0156 13.175 14.7031 13.7375 16.1406 13.7375H17.3125V12.6094H16.3563C15.7313 12.6094 15.1875 12.5094 15.1875 11.7094V9.3875H17.3125V13.5969ZM11.25 13.5969V11.1875C11.25 9.4406 10.4063 8.7 8.90625 8.7C7.84375 8.7 7.0625 9.1625 6.40625 9.9625L7.25 10.9C7.71875 10.2656 8.3125 9.8281 9.09375 9.8281C9.75 9.8281 10.0781 10.2188 10.0781 10.8438V11.25H8.625C6.75 11.25 5.625 12.1469 5.625 13.4531C5.625 14.7594 6.75 15.6563 8.625 15.6563H10.0781V16.0625C10.0781 16.6875 9.75 17.0781 9.09375 17.0781C8.3125 17.0781 7.71875 16.6406 7.25 16.0063L6.40625 16.9531C7.0625 17.7531 7.84375 18.2156 8.90625 18.2156C10.4063 18.2156 11.25 17.4656 11.25 15.7188V13.5969ZM10.0781 14.5781V12.3781H8.84375C7.96875 12.3781 7.4375 12.7594 7.4375 13.4531C7.4375 14.1469 7.96875 14.5281 8.84375 14.5281H10.0781ZM3.84375 18V13.5969H2V11.1875C2 9.4406 2.84375 8.7 4.34375 8.7C5.40625 8.7 6.1875 9.1625 6.84375 9.9625L6 10.9C5.53125 10.2656 4.9375 9.8281 4.15625 9.8281C3.5 9.8281 3.17188 10.2188 3.17188 10.8438V11.25H4.625C6.5 11.25 7.625 12.1469 7.625 13.4531C7.625 14.7594 6.5 15.6563 4.625 15.6563H3.17188V16.0625C3.17188 16.6875 3.5 17.0781 4.15625 17.0781C4.9375 17.0781 5.53125 16.6406 6 16.0063L6.84375 16.9531C6.1875 17.7531 5.40625 18.2156 4.34375 18.2156C2.84375 18.2156 2 17.4656 2 15.7188V13.5969H0.734375V12.4688H2V9.8719H3.84375V18Z" 
                fill="#6772E5"
              />
            </svg>
          </div>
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