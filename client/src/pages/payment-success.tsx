import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { CheckCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export default function PaymentSuccess() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [planType, setPlanType] = useState<string>("");

  useEffect(() => {
    // Obtener el plan de la URL
    const urlParams = new URLSearchParams(window.location.search);
    const plan = urlParams.get('plan');
    if (plan) {
      setPlanType(plan);
    }

    // Refrescar datos del usuario para obtener la membresía actualizada
    queryClient.invalidateQueries({ queryKey: ['/api/user'] });
  }, [queryClient]);

  const planNames = {
    'mensual': 'Plan Mensual',
    'trimestral': 'Plan Trimestral', 
    'semestral': 'Plan Semestral'
  };

  const planPrices = {
    'mensual': '$799 MXN',
    'trimestral': '$1,800 MXN',
    'semestral': '$2,400 MXN'
  };

  const planName = planNames[planType as keyof typeof planNames] || 'Plan seleccionado';
  const planPrice = planPrices[planType as keyof typeof planPrices] || '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-xl border-0">
          <CardHeader className="text-center pb-6">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              ¡Pago Exitoso!
            </CardTitle>
            <p className="text-gray-600 mt-2">
              Tu membresía ha sido activada correctamente
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
              <h3 className="font-semibold text-green-800 mb-2">
                Detalles de tu membresía
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-green-700">Plan:</span>
                  <span className="font-medium text-green-800">{planName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-700">Precio:</span>
                  <span className="font-medium text-green-800">{planPrice}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-700">Estado:</span>
                  <span className="font-medium text-green-800">Activa</span>
                </div>
              </div>
            </div>

            <div className="text-center space-y-4">
              <p className="text-gray-600 text-sm">
                ¡Bienvenido a NextLevel Fitness! Ya puedes acceder a todas las funcionalidades de tu plan.
              </p>
              
              <div className="space-y-3">
                <Button 
                  onClick={() => setLocation("/dashboard")}
                  className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-medium py-2.5"
                >
                  Ir al Dashboard
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                
                <Button 
                  variant="outline"
                  onClick={() => setLocation("/dashboard")}
                  className="w-full border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                >
                  Explorar mis planes
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}