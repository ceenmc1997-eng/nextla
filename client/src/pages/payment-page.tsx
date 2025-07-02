import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  CreditCard, 
  Shield, 
  Check, 
  Star,
  Crown,
  Zap,
  ArrowLeft,
  Loader
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function PaymentPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Obtener el plan desde la URL
  const urlParams = new URLSearchParams(window.location.search);
  const selectedPlan = urlParams.get('plan') || user?.planMembresia || 'basico';

  useEffect(() => {
    if (!user) {
      setLocation("/auth");
      return;
    }

    // Si el usuario ya tiene pago completado, redirigir al dashboard
    if (user.estadoPago === "pagado") {
      setLocation("/dashboard");
      return;
    }
  }, [user, setLocation]);

  if (!user) {
    return null;
  }

  const planDetails = {
    basico: {
      name: "Plan Básico",
      price: "1,200",
      originalPrice: "1,600",
      monthly: "400",
      features: [
        "Planes de entrenamiento personalizados",
        "Seguimiento de progreso básico",
        "Acceso a biblioteca de ejercicios",
        "Soporte por email"
      ],
      icon: Star,
      color: "from-blue-500 to-blue-600"
    },
    premium: {
      name: "Plan Premium",
      price: "1,800",
      originalPrice: "2,400",
      monthly: "600",
      features: [
        "Todo lo del plan básico",
        "Planes nutricionales personalizados",
        "Chat directo con entrenador",
        "Análisis avanzado de progreso",
        "Rutinas de ejercicio ilimitadas",
        "Soporte prioritario 24/7"
      ],
      icon: Crown,
      color: "from-purple-500 to-purple-600"
    }
  };

  const currentPlan = planDetails[selectedPlan as keyof typeof planDetails];

  const handlePayment = async () => {
    setIsProcessing(true);
    
    try {
      // Crear el pago con Clip
      const paymentResponse = await fetch("/api/payments/create-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          planMembresia: selectedPlan,
          customerEmail: user.email,
          customerName: user.nombre,
          userId: user.id
        })
      });

      if (!paymentResponse.ok) {
        const errorData = await paymentResponse.json();
        throw new Error(errorData.error || "Error al crear el pago");
      }

      const paymentData = await paymentResponse.json();
      
      toast({
        title: "Redirigiendo al pago",
        description: "Te estamos llevando a la pasarela de pago segura...",
        variant: "default"
      });

      // Redirigir a la pasarela de pago de Clip
      setTimeout(() => {
        window.location.href = paymentData.paymentUrl;
      }, 1000);
      
    } catch (error) {
      console.error("Error procesando pago:", error);
      toast({
        title: "Error en el pago",
        description: error instanceof Error ? error.message : "Error al procesar el pago. Intenta nuevamente.",
        variant: "destructive"
      });
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-800">
      {/* Header */}
      <div className="px-4 py-6">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => setLocation("/dashboard")}
            className="text-white hover:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver
          </Button>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <span className="text-white text-sm font-medium">Pago Seguro</span>
          </div>
        </div>
      </div>

      <main className="px-4 pb-8">
        {/* Plan Selected */}
        <div className="mb-8">
          <Card className="bg-white/10 backdrop-blur-xl border border-white/20">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-white flex items-center gap-2">
                  <currentPlan.icon className="w-6 h-6 text-yellow-400" />
                  {currentPlan.name}
                </CardTitle>
                <Badge className="bg-emerald-500 text-white">
                  Seleccionado
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Pricing */}
              <div className="text-center">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <span className="text-gray-400 text-lg line-through">
                    ${currentPlan.originalPrice} MXN
                  </span>
                  <span className="text-white text-3xl font-bold">
                    ${currentPlan.price} MXN
                  </span>
                </div>
                <p className="text-gray-300 text-sm">
                  o ${currentPlan.monthly}/mes por 3 meses
                </p>
                <Badge className="mt-2 bg-red-500">
                  25% de descuento
                </Badge>
              </div>

              {/* Features */}
              <div className="space-y-2">
                <h4 className="text-white font-semibold text-sm mb-3">
                  Incluye:
                </h4>
                {currentPlan.features.map((feature, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span className="text-gray-300 text-sm">{feature}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Payment Security Notice */}
        <Alert className="mb-6 bg-blue-500/20 border-blue-400/30">
          <Shield className="w-4 h-4 text-blue-400" />
          <AlertDescription className="text-blue-100">
            Tu pago está protegido con encriptación de nivel bancario mediante Clip.
            No almacenamos información de tarjetas de crédito.
          </AlertDescription>
        </Alert>

        {/* Payment Button */}
        <div className="space-y-4">
          <Button
            onClick={handlePayment}
            disabled={isProcessing}
            className={`w-full h-14 text-lg font-semibold bg-gradient-to-r ${currentPlan.color} hover:opacity-90 transition-all duration-300 shadow-xl`}
          >
            {isProcessing ? (
              <div className="flex items-center gap-2">
                <Loader className="w-5 h-5 animate-spin" />
                Procesando...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Pagar ${currentPlan.price} MXN
              </div>
            )}
          </Button>

          <div className="flex items-center justify-center gap-4 text-gray-400 text-xs">
            <div className="flex items-center gap-1">
              <Shield className="w-3 h-3" />
              SSL Seguro
            </div>
            <div className="flex items-center gap-1">
              <Zap className="w-3 h-3" />
              Pago Instantáneo
            </div>
            <div className="flex items-center gap-1">
              <Check className="w-3 h-3" />
              Garantía 30 días
            </div>
          </div>
        </div>

        {/* Terms */}
        <div className="mt-8 text-center">
          <p className="text-gray-400 text-xs leading-relaxed">
            Al continuar, aceptas nuestros{" "}
            <a href="#" className="text-purple-400 underline">
              Términos y Condiciones
            </a>{" "}
            y{" "}
            <a href="#" className="text-purple-400 underline">
              Política de Privacidad
            </a>
            . Puedes cancelar tu membresía en cualquier momento.
          </p>
        </div>
      </main>
    </div>
  );
}