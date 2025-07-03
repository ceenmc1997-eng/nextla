import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { XCircle, ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PaymentError() {
  const [, setLocation] = useLocation();
  const [errorReason, setErrorReason] = useState<string>("");
  const [countdown, setCountdown] = useState(10);

  useEffect(() => {
    // Obtener la razón del error si está en la URL
    const urlParams = new URLSearchParams(window.location.search);
    const reason = urlParams.get('reason');
    if (reason) {
      setErrorReason(reason);
    }

    // Auto-redirigir al dashboard después de 10 segundos
    const timer = setTimeout(() => {
      setLocation('/dashboard');
    }, 10000);

    // Contador de tiempo restante
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearTimeout(timer);
      clearInterval(countdownInterval);
    };
  }, [setLocation]);

  const getErrorMessage = () => {
    switch (errorReason) {
      case 'cancelled':
        return 'El pago fue cancelado por el usuario.';
      case 'declined':
        return 'La tarjeta fue rechazada. Verifica tus datos e intenta nuevamente.';
      case 'insufficient_funds':
        return 'Fondos insuficientes en la tarjeta.';
      case 'invalid_card':
        return 'Los datos de la tarjeta son inválidos.';
      case 'timeout':
        return 'El pago excedió el tiempo límite.';
      default:
        return 'Ocurrió un error durante el procesamiento del pago.';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-xl border-0">
          <CardHeader className="text-center pb-6">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <XCircle className="w-8 h-8 text-red-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              Error en el Pago
            </CardTitle>
            <p className="text-gray-600 mt-2">
              No se pudo procesar tu pago
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="bg-red-50 rounded-lg p-4 border border-red-200">
              <h3 className="font-semibold text-red-800 mb-2">
                ¿Qué ocurrió?
              </h3>
              <p className="text-sm text-red-700">
                {getErrorMessage()}
              </p>
            </div>

            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <h3 className="font-semibold text-blue-800 mb-2">
                ¿Qué puedes hacer?
              </h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Verifica que tus datos de tarjeta sean correctos</li>
                <li>• Asegúrate de tener fondos suficientes</li>
                <li>• Intenta con otra tarjeta</li>
                <li>• Contacta a tu banco si el problema persiste</li>
              </ul>
            </div>

            <div className="text-center space-y-3">
              <Button 
                onClick={() => setLocation("/payment")}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium py-2.5"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Intentar Nuevamente
              </Button>
              
              <Button 
                variant="outline"
                onClick={() => setLocation("/dashboard")}
                className="w-full border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al Dashboard
              </Button>
            </div>

            <div className="text-center space-y-2">
              <p className="text-xs text-gray-500">
                ¿Necesitas ayuda? Contacta nuestro soporte técnico
              </p>
              <p className="text-xs text-gray-400">
                Redirigiendo al dashboard en {countdown} segundos...
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}