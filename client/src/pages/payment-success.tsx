import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, ArrowRight, Calendar, CreditCard } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface User {
  id: number;
  email: string;
  nombre: string;
  planMembresia: 'mensual' | 'trimestral' | 'semestral';
  estadoPago: string;
  fechaExpiracionMembresia: string;
  rol: string;
}

export default function PaymentSuccess() {
  const [, setLocation] = useLocation();
  const [searchParams] = useState(() => new URLSearchParams(window.location.search));
  const sessionId = searchParams.get('session_id');
  const plan = searchParams.get('plan');
  const isDev = searchParams.get('dev') === 'true';
  const queryClient = useQueryClient();

  // Obtener usuario actualizado
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ['/api/user'],
    staleTime: 0, // Forzar actualización
  });

  // Verificar pago automáticamente si existe sessionId
  const verifyPaymentMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      return apiRequest(`/api/payments/verify/${sessionId}`, {
        method: 'GET',
      });
    },
    onSuccess: () => {
      // Actualizar datos del usuario después de verificar el pago
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
    }
  });

  useEffect(() => {
    // Verificar el pago automáticamente si existe sessionId y no es modo desarrollo
    if (sessionId && !isDev && !verifyPaymentMutation.isPending) {
      verifyPaymentMutation.mutate(sessionId);
    }
  }, [sessionId, isDev]);

  useEffect(() => {
    // Auto-redirigir al dashboard después de 5 segundos
    const timer = setTimeout(() => {
      // Redirect to the correct dashboard based on user role
      if (user?.rol === 'usuario') {
        setLocation('/user/dashboard');
      } else if (user?.rol === 'entrenador') {
        setLocation('/trainer/dashboard');
      } else {
        setLocation('/user/dashboard'); // Default to user dashboard
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [setLocation, user]);

  const planNames = {
    mensual: 'Plan Mensual',
    trimestral: 'Plan Trimestral', 
    semestral: 'Plan Semestral'
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleGoToDashboard = () => {
    // Redirect to the correct dashboard based on user role
    if (user?.rol === 'usuario') {
      setLocation('/user/dashboard');
    } else if (user?.rol === 'entrenador') {
      setLocation('/trainer/dashboard');
    } else {
      setLocation('/user/dashboard'); // Default to user dashboard
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100">
        <div className="animate-spin w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 py-8 px-4">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* Header de Éxito */}
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-center">
          <CheckCircle className="w-16 h-16 text-white mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">
            ¡Pago Exitoso!
          </h1>
          <p className="text-green-100">
            Tu membresía ha sido activada correctamente
          </p>
        </div>

        {/* Contenido */}
        <div className="p-8 space-y-6">
          {/* Información de la Transacción */}
          <div className="bg-gray-50 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Detalles de tu Membresía
            </h2>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Plan adquirido:</span>
                <span className="font-semibold text-green-600">
                  {plan ? planNames[plan as keyof typeof planNames] : user?.planMembresia}
                </span>
              </div>
              
              {user?.fechaExpiracionMembresia && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Válido hasta:</span>
                  <span className="font-semibold text-gray-800">
                    {formatDate(user.fechaExpiracionMembresia)}
                  </span>
                </div>
              )}
              
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Estado:</span>
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                  Activa
                </span>
              </div>
              
              {sessionId && !isDev && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">ID de Transacción:</span>
                  <span className="font-mono text-sm text-gray-800">
                    {sessionId.slice(-8)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Información Adicional */}
          <div className="bg-blue-50 rounded-xl p-6">
            <div className="flex items-start space-x-3">
              <Calendar className="w-5 h-5 text-blue-500 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-800 mb-1">
                  ¿Qué sigue ahora?
                </h3>
                <p className="text-blue-600 text-sm">
                  Ya puedes acceder a todas las funciones premium: rutinas personalizadas, 
                  planes nutricionales y seguimiento de progreso.
                </p>
              </div>
            </div>
          </div>

          {isDev && (
            <div className="bg-yellow-50 rounded-xl p-4">
              <div className="flex items-center space-x-2">
                <CreditCard className="w-4 h-4 text-yellow-600" />
                <span className="text-yellow-800 text-sm font-medium">
                  Modo Desarrollo - Pago Simulado
                </span>
              </div>
            </div>
          )}

          {/* Botón de Acción */}
          <button
            onClick={handleGoToDashboard}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-3 px-6 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center space-x-2 group"
          >
            <span>Ir al Dashboard</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Auto-redirect Notice */}
          <p className="text-center text-gray-500 text-sm">
            Serás redirigido automáticamente en 5 segundos
          </p>
        </div>
      </div>
    </div>
  );
}