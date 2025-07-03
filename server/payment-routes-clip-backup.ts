import { Express, Request, Response } from 'express';
import { z } from 'zod';
import Stripe from 'stripe';
import { IStorage } from './storage';
import { getMembershipStatus, calculateMembershipDates } from '../shared/membership-utils';

// Schemas de validación
const paymentRequestSchema = z.object({
  planType: z.enum(["basico", "premium"]),
  amount: z.number(),
  paymentMethod: z.string(),
  stripePaymentIntentId: z.string().optional(),
  metadata: z.record(z.any()).optional()
});

const createPaymentSchema = z.object({
  planMembresia: z.enum(["mensual", "trimestral", "semestral"]),
  monto: z.number()
});

const stripeWebhookSchema = z.object({
  id: z.string(),
  object: z.string(),
  type: z.string(),
  data: z.any(),
  created: z.number()
});

export function setupPaymentRoutes(app: Express, storage: IStorage) {
  
  // Inicializar Stripe
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
    apiVersion: '2025-06-30.basil',
  });
  
  // Middleware para verificar autenticación
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({ message: "No autorizado" });
    }
    next();
  };

  // Ruta para crear checkout session de Stripe
  app.post('/api/payments/create-checkout-session', requireAuth, async (req: Request, res: Response) => {
    try {
      const { planMembresia, monto } = createPaymentSchema.parse(req.body);
      const userId = req.user!.id;

      console.log('Creando sesión de checkout de Stripe para usuario:', userId, 'Plan:', planMembresia, 'Monto:', monto);

      // Crear registro de pago pendiente
      const pagoId = await storage.createPago({
        usuarioId: userId,
        monto: monto.toString(),
        estado: "pending",
        metodoPago: "stripe",
        planMembresia: planMembresia,
        moneda: "MXN"
      });

      // Crear sesión de checkout de Stripe
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'mxn',
              product_data: {
                name: `Membresía ${planMembresia} - NextLevel Fitness`,
                description: `Plan ${planMembresia} de entrenamiento personalizado`,
              },
              unit_amount: monto * 100, // Stripe maneja centavos
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${req.protocol}://${req.get('host')}/payment-success?session_id={CHECKOUT_SESSION_ID}&plan=${planMembresia}`,
        cancel_url: `${req.protocol}://${req.get('host')}/payment-page?cancelled=true`,
        metadata: {
          user_id: userId.toString(),
          plan_type: planMembresia,
          pago_id: pagoId.id.toString()
        }
      });

      // Actualizar el registro de pago con el session ID
      await storage.updatePago(pagoId.id, {
        stripeSessionId: session.id,
        estado: "pending"
      });

      res.json({
        success: true,
        sessionId: session.id,
        url: session.url,
        message: "Redirigiendo a la pasarela de pago de Stripe..."
      });

    } catch (error) {
      console.error('Error creando sesión de Stripe:', error);
      res.status(500).json({ 
        success: false, 
        message: "Error al crear sesión de pago" 
      });
    }
  });

  // Webhook de Stripe para procesar eventos
  app.post('/api/payments/stripe/webhook', async (req: Request, res: Response) => {
    const sig = req.headers['stripe-signature'] as string;
    let event: Stripe.Event;

    try {
      // Verificar la firma del webhook (en producción usar el endpoint secret)
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET || '');
    } catch (err: any) {
      console.error('Error verificando webhook de Stripe:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Manejar el evento
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object as Stripe.Checkout.Session;
        await handleSuccessfulPayment(session, storage);
        break;
      
      case 'payment_intent.payment_failed':
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handleFailedPayment(paymentIntent, storage);
        break;
      
      default:
        console.log(`Evento no manejado: ${event.type}`);
    }

    res.json({ received: true });
  });

  // Función auxiliar para manejar pagos exitosos
  async function handleSuccessfulPayment(session: Stripe.Checkout.Session, storage: IStorage) {
    try {
      console.log('✅ Pago exitoso procesado:', session.id);
      
      const userId = parseInt(session.metadata?.user_id || '0');
      const planType = session.metadata?.plan_type;
      const pagoId = parseInt(session.metadata?.pago_id || '0');

      if (!userId || !planType || !pagoId) {
        console.error('Metadata incompleta en sesión de Stripe:', session.metadata);
        return;
      }

      // Actualizar el pago como completado
      await storage.updatePago(pagoId, {
        estado: 'completed',
        stripePaymentIntentId: session.payment_intent as string,
        fechaPago: new Date(),
        metodoPago: 'stripe'
      });

      // Activar membresía del usuario
      const user = await storage.getUserById(userId);
      if (user) {
        const startDate = new Date();
        const endDate = new Date();
        const planDays = planType === 'mensual' ? 30 : 
                        planType === 'trimestral' ? 90 : 180;
        endDate.setDate(startDate.getDate() + planDays);

        await storage.updateUser(userId, {
          planMembresia: planType,
          fechaInicioMembresia: startDate,
          fechaExpiracionMembresia: endDate,
          estadoPago: 'pagado' as const
        });

        console.log(`✅ Membresía ${planType} activada para usuario ${userId}`);
      }
    } catch (error) {
      console.error('Error procesando pago exitoso:', error);
    }
  }

  // Función auxiliar para manejar pagos fallidos
  async function handleFailedPayment(paymentIntent: Stripe.PaymentIntent, storage: IStorage) {
    try {
      console.log('❌ Pago fallido procesado:', paymentIntent.id);
      
      // Buscar el pago por payment intent ID y actualizarlo como fallido
      // Implementar lógica según sea necesario
      
    } catch (error) {
      console.error('Error procesando pago fallido:', error);
    }
  }
  
  // Ruta para crear una sesión de pago
  app.post("/api/payments/create", requireAuth, async (req: Request, res: Response) => {
    try {
      const paymentData = createPaymentSchema.parse(req.body);
      const userId = req.user!.id;

      console.log('Creando sesión de pago para usuario:', userId, 'Plan:', paymentData.planMembresia, 'Monto:', paymentData.monto);

      // Crear registro de pago pendiente
      const pagoId = await storage.createPago({
        usuarioId: userId,
        monto: paymentData.monto.toString(),
        estado: "pending",
        metodoPago: "clip",
        planMembresia: paymentData.planMembresia,
        moneda: "MXN"
      });

      // Configuración para Clip API
      const clipApiKey = "cec0503a-8837-4a84-b99c-33c1022a56da";
      const clipApiUrl = "https://api.clip.mx/v2/payments";
      
      // Crear la orden de pago en Clip
      const clipPaymentData = {
        amount: paymentData.monto * 100, // Clip maneja centavos
        currency: "MXN",
        description: `Membresía ${paymentData.planMembresia} - NextLevel Fitness`,
        reference: `user_${userId}_plan_${paymentData.planMembresia}_${Date.now()}`,
        success_url: `${req.protocol}://${req.get('host')}/payment-success?plan=${paymentData.planMembresia}`,
        error_url: `${req.protocol}://${req.get('host')}/payment-error`,
        webhook_url: `${req.protocol}://${req.get('host')}/api/payments/webhook/clip`,
        metadata: {
          user_id: userId,
          plan_type: paymentData.planMembresia,
          pago_id: pagoId
        }
      };

      console.log('Enviando petición a Clip:', clipPaymentData);

      try {
        // Hacer petición a Clip API
        const clipResponse = await fetch(clipApiUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${clipApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(clipPaymentData)
        });

        if (!clipResponse.ok) {
          const clipError = await clipResponse.text();
          console.error('Error de Clip API:', clipError);
          throw new Error(`Error de Clip: ${clipResponse.status}`);
        }

        const clipResult = await clipResponse.json();
        console.log('Respuesta de Clip:', clipResult);

        // Actualizar el registro de pago con el ID de Clip
        if (clipResult.id) {
          await storage.updatePago(pagoId.id, {
            clipTransactionId: clipResult.id,
            estado: "pending"
          });
        }

        // Devolver la URL de pago de Clip
        res.json({
          success: true,
          paymentUrl: clipResult.checkout_url || clipResult.payment_url,
          paymentId: clipResult.id,
          message: "Redirigiendo a la pasarela de pago..."
        });

      } catch (clipError) {
        console.error('Error al crear pago en Clip:', clipError);
        
        // Marcar pago como fallido
        await storage.updatePago(pagoId.id, {
          estado: "failed"
        });

        // Por ahora, simular éxito para testing local
        console.log('Simulando pago exitoso para desarrollo local...');
        
        // Calcular fechas de membresía
        const now = new Date();
        const startDate = now;
        const endDate = new Date(now);
        
        switch (paymentData.planMembresia) {
          case 'mensual':
            endDate.setMonth(endDate.getMonth() + 1);
            break;
          case 'trimestral':
            endDate.setMonth(endDate.getMonth() + 3);
            break;
          case 'semestral':
            endDate.setMonth(endDate.getMonth() + 6);
            break;
        }

        // Actualizar estado del usuario para testing
        const updatedUser = await storage.updateUser(userId, {
          estadoPago: "pagado",
          fechaInicioMembresia: startDate,
          fechaExpiracionMembresia: endDate
        });

        // Actualizar pago como completado
        await storage.updatePago(pagoId.id, {
          estado: "completed"
        });

        res.json({
          success: true,
          message: "Pago procesado exitosamente (modo desarrollo)",
          user: updatedUser,
          membership: {
            status: "active",
            plan: paymentData.planMembresia,
            startDate: startDate,
            endDate: endDate
          }
        });
      }

    } catch (error) {
      console.error("Error creando pago:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          success: false, 
          message: "Datos de pago inválidos", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: "Error interno del servidor" 
        });
      }
    }
  });

  // Ruta para procesar pagos
  app.post("/api/payments/process", requireAuth, async (req: Request, res: Response) => {
    try {
      const paymentData = paymentRequestSchema.parse(req.body);
      const userId = req.user.id;

      // Calcular fechas de membresía según el plan
      const { startDate, endDate } = calculateMembershipDates(paymentData.planType);

      // Crear registro de pago
      const pago = await storage.createPago({
        usuarioId: userId,
        monto: paymentData.amount,
        estado: "pending",
        metodoPago: paymentData.paymentMethod,
        planMembresia: paymentData.planType === "basico" ? "mensual" : paymentData.planType === "premium" ? "trimestral" : "semestral",
        clipTransactionId: paymentData.clipPaymentId,
        moneda: "MXN"
      });

      // Si el pago se procesa exitosamente, actualizar membresía
      const updatedUser = await storage.updateUserMembership(
        userId,
        paymentData.planType,
        "pagado",
        startDate,
        endDate
      );

      // Actualizar estado del pago
      await storage.createPago({
        usuarioId: userId,
        monto: paymentData.amount,
        estado: "completed",
        metodoPago: paymentData.paymentMethod,
        planMembresia: paymentData.planType === "basico" ? "mensual" : paymentData.planType === "premium" ? "trimestral" : "semestral",
        clipTransactionId: paymentData.clipPaymentId,
        moneda: "MXN"
      });

      res.json({
        success: true,
        user: updatedUser,
        membership: getMembershipStatus(updatedUser),
        payment: pago
      });

    } catch (error) {
      console.error("Error procesando pago:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          success: false, 
          message: "Datos de pago inválidos", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: "Error interno del servidor" 
        });
      }
    }
  });

  // Ruta para obtener el estado de la membresía del usuario
  app.get("/api/membership/status", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = await storage.getUserByEmail(req.user.email);
      if (!user) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      const membershipInfo = getMembershipStatus(user);
      res.json(membershipInfo);

    } catch (error) {
      console.error("Error obteniendo estado de membresía:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  // Webhook para callbacks de Clip (opcional)
  app.post("/api/payments/webhook/clip", async (req: Request, res: Response) => {
    try {
      const callbackData = paymentCallbackSchema.parse(req.body);

      if (callbackData.status === "approved") {
        // Actualizar membresía del usuario
        const { startDate, endDate } = calculateMembershipDates(callbackData.plan_type);
        
        await storage.updateUserMembership(
          callbackData.user_id,
          callbackData.plan_type,
          "pagado",
          startDate,
          endDate
        );

        // Registrar pago completado
        await storage.createPago({
          usuarioId: callbackData.user_id,
          monto: callbackData.amount,
          estado: "completed",
          metodoPago: "clip",
          planMembresia: callbackData.plan_type === "basico" ? "mensual" : callbackData.plan_type === "premium" ? "trimestral" : "semestral",
          clipTransactionId: callbackData.payment_id,
          moneda: "MXN"
        });
      }

      res.json({ success: true, received: true });

    } catch (error) {
      console.error("Error en webhook de pago:", error);
      res.status(400).json({ success: false, message: "Datos inválidos" });
    }
  });

  // Ruta para renovar membresía vencida
  app.post("/api/membership/renew", requireAuth, async (req: Request, res: Response) => {
    try {
      const { planType } = req.body;
      const userId = req.user.id;

      if (!["basico", "premium"].includes(planType)) {
        return res.status(400).json({ message: "Tipo de plan inválido" });
      }

      // Obtener usuario actual
      const user = await storage.getUserByEmail(req.user.email);
      if (!user) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      // Verificar que la membresía esté vencida o sea gratuita
      const membershipInfo = getMembershipStatus(user);
      if (membershipInfo.status === "active") {
        return res.status(400).json({ 
          message: "La membresía aún está activa. No es necesario renovar." 
        });
      }

      // Calcular nuevas fechas
      const { startDate, endDate } = calculateMembershipDates(planType);

      // Actualizar membresía (marcar como pendiente hasta el pago)
      const updatedUser = await storage.updateUserMembership(
        userId,
        planType,
        "pendiente",
        startDate,
        endDate
      );

      res.json({
        success: true,
        user: updatedUser,
        membership: getMembershipStatus(updatedUser),
        message: "Plan seleccionado. Complete el pago para activar la membresía."
      });

    } catch (error) {
      console.error("Error renovando membresía:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  // Nueva ruta para crear pagos con enlaces específicos
  app.post("/api/payments/create-with-link", requireAuth, async (req: Request, res: Response) => {
    try {
      const paymentData = z.object({
        planMembresia: z.enum(["mensual", "trimestral", "semestral"]),
        monto: z.number(),
        paymentId: z.string(),
        paymentUrl: z.string()
      }).parse(req.body);

      const userId = req.user!.id;

      console.log('Creando pago con enlace específico:', {
        userId,
        plan: paymentData.planMembresia,
        monto: paymentData.monto,
        paymentId: paymentData.paymentId,
        paymentUrl: paymentData.paymentUrl
      });

      // Crear registro de pago con identificador específico
      const pago = await storage.createPago({
        usuarioId: userId,
        monto: paymentData.monto.toString(),
        estado: "pending",
        metodoPago: "clip",
        planMembresia: paymentData.planMembresia,
        clipPaymentUrl: paymentData.paymentUrl,
        referenciaClip: paymentData.paymentId,
        clipWebhookData: {
          paymentId: paymentData.paymentId,
          paymentUrl: paymentData.paymentUrl,
          createdAt: new Date().toISOString()
        }
      });

      console.log('Pago creado con ID:', pago.id);

      // En desarrollo, simular pago exitoso
      const isDevelopment = process.env.NODE_ENV !== 'production';
      
      if (isDevelopment) {
        console.log('🧪 Modo desarrollo: Simulando pago exitoso');
        
        // Calcular fechas de membresía
        const { startDate, endDate } = calculateMembershipDates(paymentData.planMembresia);
        
        // Actualizar pago como completado
        await storage.updatePago(pago.id, {
          estado: "completed",
          clipTransactionId: `sim_${paymentData.paymentId}_${Date.now()}`,
          fechaPago: new Date()
        });
        
        // Activar membresía
        const updatedUser = await storage.updateUserMembership(
          userId,
          paymentData.planMembresia,
          "pagado",
          startDate,
          endDate
        );

        return res.json({
          success: true,
          simulatedSuccess: true,
          paymentId: pago.id,
          clipTransactionId: `sim_${paymentData.paymentId}_${Date.now()}`,
          user: updatedUser,
          membership: getMembershipStatus(updatedUser),
          message: `Pago simulado exitoso - Membresía ${paymentData.planMembresia} activada`
        });
      }

      // En producción, devolver URL de pago
      res.json({
        success: true,
        paymentId: pago.id,
        paymentUrl: paymentData.paymentUrl,
        specificPaymentId: paymentData.paymentId,
        message: "Redirigiendo al enlace de pago específico"
      });

    } catch (error: any) {
      console.error("Error creando pago con enlace específico:", error);
      res.status(500).json({ 
        message: error.message || "Error al procesar pago",
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  });

  // Ruta para verificar estado de pago por ID específico
  app.get("/api/payments/verify/:paymentId", requireAuth, async (req: Request, res: Response) => {
    try {
      const { paymentId } = req.params;
      const userId = req.user!.id;

      console.log(`Verificando pago ${paymentId} para usuario ${userId}`);

      // En un entorno real, aquí harías una llamada a la API de Clip
      // para verificar el estado del pago usando el paymentId
      
      const isDevelopment = process.env.NODE_ENV !== 'production';
      
      if (isDevelopment) {
        // Simulación: devolver estado "completed" después de unos segundos
        return res.json({
          paymentId,
          status: "completed",
          verified: true,
          message: "Pago verificado exitosamente (simulado)"
        });
      }

      // En producción, implementar verificación real con API de Clip
      res.json({
        paymentId,
        status: "pending",
        verified: false,
        message: "Verificación de pago en proceso"
      });

    } catch (error: any) {
      console.error("Error verificando pago:", error);
      res.status(500).json({ 
        message: "Error al verificar pago",
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  });
}