import { InsertPago } from "@shared/schema";

interface ClipPaymentRequest {
  amount: number;
  currency: string;
  description: string;
  customer_email: string;
  customer_name: string;
  redirect_url: string;
  webhook_url: string;
  payment_methods: string[];
  metadata?: Record<string, any>;
}

interface ClipPaymentResponse {
  id: string;
  url: string;
  status: string;
  amount: number;
  currency: string;
  created_at: string;
  expires_at: string;
}

interface ClipWebhookData {
  id: string;
  status: "completed" | "failed" | "expired" | "cancelled";
  amount: number;
  currency: string;
  payment_method: string;
  paid_at?: string;
  metadata?: Record<string, any>;
}

// Precios de los planes en MXN
const PLAN_PRICES = {
  mensual: 799,
  trimestral: 1800,
  semestral: 2400
} as const;

export class ClipPaymentService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.CLIP_API_KEY || "";
    this.baseUrl = process.env.CLIP_API_URL || "https://api-gw.payclip.com/v1";
    
    if (!this.apiKey) {
      throw new Error("CLIP_API_KEY environment variable is required");
    }
  }

  async createPayment(data: {
    planMembresia: "mensual" | "trimestral" | "semestral";
    customerEmail: string;
    customerName: string;
    userId: number;
  }): Promise<{ paymentUrl: string; transactionId: string; amount: number }> {
    const amount = PLAN_PRICES[data.planMembresia];
    
    const paymentRequest: ClipPaymentRequest = {
      amount: amount,
      currency: "MXN",
      description: `Plan ${data.planMembresia} - NextLevel Fitness`,
      customer_email: data.customerEmail,
      customer_name: data.customerName,
      redirect_url: `${process.env.FRONTEND_URL || 'https://localhost:5000'}/auth?payment=success`,
      webhook_url: `${process.env.BACKEND_URL || 'https://localhost:5000'}/api/payments/webhook`,
      payment_methods: ["card", "cash", "oxxo"],
      metadata: {
        userId: data.userId,
        planMembresia: data.planMembresia
      }
    };

    try {
      const response = await fetch(`${this.baseUrl}/payments`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(paymentRequest)
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Clip API Error: ${response.status} - ${errorData}`);
      }

      const paymentData: ClipPaymentResponse = await response.json();

      return {
        paymentUrl: paymentData.url,
        transactionId: paymentData.id,
        amount: amount
      };
    } catch (error) {
      console.error("Error creating Clip payment:", error);
      throw new Error("Error al crear el pago. Por favor, intenta nuevamente.");
    }
  }

  async verifyPayment(transactionId: string): Promise<ClipWebhookData> {
    try {
      const response = await fetch(`${this.baseUrl}/payments/${transactionId}`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json"
        }
      });

      if (!response.ok) {
        throw new Error(`Error verificando pago: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error("Error verifying Clip payment:", error);
      throw error;
    }
  }

  validateWebhookSignature(payload: string, signature: string): boolean {
    // Implementar validación de firma del webhook de Clip
    // Esto depende de cómo Clip envía las firmas de seguridad
    try {
      // Por ahora, solo validamos que existe la firma
      return Boolean(signature && signature.length > 0);
    } catch (error) {
      console.error("Error validating webhook signature:", error);
      return false;
    }
  }

  static getPlanPrice(plan: "mensual" | "trimestral" | "semestral"): number {
    return PLAN_PRICES[plan];
  }

  static getPlanDetails(plan: "mensual" | "trimestral" | "semestral") {
    const prices = {
      mensual: { price: 799, originalPrice: 900, duration: "1 mes", savings: 0 },
      trimestral: { price: 1800, originalPrice: 2400, duration: "3 meses", savings: 600 },
      semestral: { price: 2400, originalPrice: 3900, duration: "6 meses", savings: 1500 }
    };
    
    return prices[plan];
  }
}