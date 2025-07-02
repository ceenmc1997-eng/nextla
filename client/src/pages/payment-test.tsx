import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";

export default function PaymentTest() {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Obtener estado de membresía actual
  const { data: membershipStatus, isLoading: loadingMembership } = useQuery({
    queryKey: ["/api/membership/status"],
    enabled: true
  });

  // Obtener planes disponibles
  const { data: availablePlans } = useQuery({
    queryKey: ["/api/membership/plans"],
    enabled: true
  });

  // Mutación para procesar pago
  const processPaymentMutation = useMutation({
    mutationFn: async (paymentData: any) => {
      return apiRequest("/api/payments/process", {
        method: "POST",
        body: JSON.stringify(paymentData),
        headers: {
          "Content-Type": "application/json"
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/membership/status"] });
    }
  });

  const handlePayment = async (planType: string) => {
    const paymentData = {
      planType,
      amount: planType === "basico" ? 299 : planType === "premium" ? 599 : 999,
      paymentMethod: "clip",
      clipPaymentId: `test_${Date.now()}`,
      metadata: {
        testPayment: true,
        timestamp: new Date().toISOString()
      }
    };

    try {
      await processPaymentMutation.mutateAsync(paymentData);
      alert("Pago procesado exitosamente");
    } catch (error) {
      console.error("Error procesando pago:", error);
      alert("Error procesando pago");
    }
  };

  const plans = [
    {
      id: "basico",
      name: "Plan Básico",
      price: 299,
      duration: "mensual",
      features: ["Rutinas básicas", "Seguimiento de progreso", "Chat con entrenador"]
    },
    {
      id: "premium",
      name: "Plan Premium",
      price: 599,
      duration: "trimestral",
      features: ["Rutinas personalizadas", "Planes nutricionales", "Seguimiento avanzado", "Soporte prioritario"]
    },
    {
      id: "anual",
      name: "Plan Anual",
      price: 999,
      duration: "anual",
      features: ["Todas las características Premium", "Descuento especial", "Consultas nutricionales", "Análisis corporal"]
    }
  ];

  if (loadingMembership) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Cargando estado de membresía...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">Sistema de Pagos - Prueba</h1>
          <p className="text-gray-600 mt-2">Prueba el sistema de membresías y pagos</p>
        </div>

        {/* Estado actual de membresía */}
        {membershipStatus && (
          <Card>
            <CardHeader>
              <CardTitle>Estado de Membresía Actual</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <Badge 
                  variant={membershipStatus.status === "active" ? "default" : "destructive"}
                  className={membershipStatus.status === "active" ? "bg-green-500" : ""}
                >
                  {membershipStatus.badge?.text || membershipStatus.status}
                </Badge>
                {membershipStatus.expirationDate && (
                  <span className="text-sm text-gray-600">
                    Expira: {new Date(membershipStatus.expirationDate).toLocaleDateString()}
                  </span>
                )}
                <span className="text-sm text-gray-600">
                  Días restantes: {membershipStatus.daysRemaining}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Planes disponibles */}
        <div className="grid md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <Card key={plan.id} className={`cursor-pointer transition-colors ${
              selectedPlan === plan.id ? "ring-2 ring-blue-500" : ""
            }`}>
              <CardHeader>
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <CardDescription>
                  <span className="text-2xl font-bold text-green-600">${plan.price}</span>
                  <span className="text-sm text-gray-500"> / {plan.duration}</span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 mb-4">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="text-sm text-gray-600 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button 
                  onClick={() => handlePayment(plan.id)}
                  className="w-full"
                  disabled={processPaymentMutation.isPending}
                >
                  {processPaymentMutation.isPending ? "Procesando..." : "Seleccionar Plan"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Información de prueba */}
        <Card className="bg-yellow-50 border-yellow-200">
          <CardHeader>
            <CardTitle className="text-yellow-800">Modo de Prueba</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-yellow-700 text-sm">
              Esta es una página de prueba del sistema de pagos. Los pagos procesados aquí son simulados 
              y actualizarán tu estado de membresía inmediatamente. En producción, esto se integraría 
              con el gateway de pagos Clip para procesar pagos reales.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}