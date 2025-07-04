import { Express, Request, Response } from 'express';
import { z } from 'zod';
import Stripe from 'stripe';
import { IStorage } from './storage';
import { getMembershipStatus, calculateMembershipDates } from '../shared/membership-utils';

// Schemas de validación para Stripe
const createStripeSessionSchema = z.object({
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
  
  // Inicializar Stripe (opcional si no hay clave)
  let stripe: Stripe | null = null;
  
  if (process.env.STRIPE_SECRET_KEY) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-06-30.basil',
    });
  } else {
    console.log('⚠️ STRIPE_SECRET_KEY no configurada - modo de desarrollo sin Stripe');
  }
  
  // Middleware para verificar autenticación
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({ message: "No autorizado" });
    }
    next();
  };

  // Endpoint de prueba para verificar conexión con Stripe
  app.get('/api/payments/stripe/test', async (req: Request, res: Response) => {
    try {
      if (!stripe) {
        return res.json({
          success: false,
          mode: 'development',
          message: 'Stripe no configurado - modo desarrollo activo',
          webhook_configured: false
        });
      }

      // Probar conexión con Stripe
      const account = await stripe.accounts.retrieve();
      
      res.json({
        success: true,
        mode: 'production',
        message: 'Stripe configurado y conectado correctamente',
        account: {
          id: account.id,
          country: account.country,
          default_currency: account.default_currency,
          charges_enabled: account.charges_enabled,
          payouts_enabled: account.payouts_enabled
        },
        webhook_configured: !!process.env.STRIPE_WEBHOOK_SECRET
      });

    } catch (error) {
      console.error('Error probando conexión Stripe:', error);
      res.status(500).json({
        success: false,
        message: 'Error conectando con Stripe',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });



  // Ruta para crear checkout session de Stripe
  app.post('/api/payments/create-checkout-session', requireAuth, async (req: Request, res: Response) => {
    try {
      const { planMembresia, monto } = createStripeSessionSchema.parse(req.body);
      const userId = req.user!.id;

      console.log('Creando sesión de checkout de Stripe para usuario:', userId, 'Plan:', planMembresia, 'Monto:', monto);

      // VALIDACIÓN CRÍTICA: Verificar si el usuario ya tiene un pago activo
      const currentUser = await storage.getUser(userId);
      if (!currentUser) {
        return res.status(404).json({ 
          success: false, 
          message: "Usuario no encontrado" 
        });
      }

      // Verificar si ya tiene una membresía activa
      if (currentUser.estadoPago === 'pagado' && currentUser.fechaExpiracionMembresia) {
        const now = new Date();
        const expirationDate = new Date(currentUser.fechaExpiracionMembresia);
        
        if (expirationDate > now) {
          console.log('⚠️ INTENTO DE PAGO DUPLICADO - Usuario', userId, 'ya tiene membresía activa hasta:', expirationDate);
          return res.status(400).json({
            success: false,
            message: "Ya tienes una membresía activa. No puedes realizar otro pago hasta que expire tu membresía actual.",
            membershipStatus: "active",
            expirationDate: currentUser.fechaExpiracionMembresia,
            currentPlan: currentUser.planMembresia
          });
        }
      }

      // Verificar si Stripe está configurado
      if (!stripe) {
        // Modo de desarrollo sin Stripe - simular pago exitoso
        console.log('Simulando pago exitoso en modo desarrollo...');
        
        // Calcular fechas de membresía
        const now = new Date();
        const startDate = now;
        const endDate = new Date(now);
        
        switch (planMembresia) {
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

        // Actualizar estado del usuario directamente
        const updatedUser = await storage.updateUser(userId, {
          planMembresia: planMembresia,
          estadoPago: "pagado",
          fechaInicioMembresia: startDate,
          fechaExpiracionMembresia: endDate
        });

        // Crear registro de pago completado
        await storage.createPago({
          usuarioId: userId,
          monto: monto.toString(),
          estado: "completed",
          metodoPago: "stripe",
          planMembresia: planMembresia,
          moneda: "MXN",
          fechaPago: new Date()
        });

        return res.json({
          success: true,
          sessionId: `dev_session_${Date.now()}`,
          url: `/dashboard?payment_success=true&plan=${planMembresia}&dev=true`,
          message: "Pago procesado exitosamente (modo desarrollo)",
          user: updatedUser,
          membership: {
            status: "active",
            plan: planMembresia,
            startDate: startDate,
            endDate: endDate
          }
        });
      }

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
        success_url: `${req.protocol}://${req.get('host')}/dashboard?payment_success=true&session_id={CHECKOUT_SESSION_ID}&plan=${planMembresia}`,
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
    if (!stripe) {
      return res.status(400).json({ error: 'Stripe no configurado' });
    }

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

  // Ruta pública para verificar el estado de un pago por session ID (sin autenticación)
  app.get('/api/payments/verify/:sessionId', async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;

      console.log(`Verificando pago público ${sessionId}`);

      // Buscar el pago por session ID para obtener el usuario
      const pago = await storage.getPagoByStripeSession(sessionId);
      if (!pago) {
        return res.status(404).json({ 
          success: false, 
          message: 'Sesión de pago no encontrada' 
        });
      }

      const userId = pago.usuarioId;

      if (!stripe) {
        // En modo desarrollo, simular verificación exitosa
        return res.json({
          sessionId,
          status: "completed",
          verified: true,
          message: "Pago verificado exitosamente (modo desarrollo)"
        });
      }

      // Obtener información de la sesión de Stripe
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      
      if (session.payment_status === 'paid') {
        // Procesar el pago exitoso si aún no se ha procesado
        await handleSuccessfulPayment(session, storage);
        
        return res.json({
          sessionId,
          status: "completed",
          verified: true,
          message: "Pago verificado exitosamente"
        });
      } else {
        return res.json({
          sessionId,
          status: session.payment_status,
          verified: false,
          message: "Pago aún pendiente"
        });
      }

    } catch (error: any) {
      console.error('Error verificando pago:', error);
      res.status(500).json({
        success: false,
        message: "Error al verificar el pago"
      });
    }
  });

  // Ruta para obtener el estado de la membresía del usuario
  app.get("/api/membership/status", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = await storage.getUserByEmail(req.user!.email);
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

  // Ruta temporal para corregir pagos procesados pero no activados
  app.post("/api/payments/manual-activation", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      
      console.log(`🔧 Activación manual de membresía para usuario ${userId}`);
      
      // Obtener usuario actual
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      // Calcular fechas de membresía basadas en el plan actual
      const now = new Date();
      const endDate = new Date(now);
      
      switch (user.planMembresia) {
        case 'mensual':
          endDate.setMonth(endDate.getMonth() + 1);
          break;
        case 'trimestral':
          endDate.setMonth(endDate.getMonth() + 3);
          break;
        case 'semestral':
          endDate.setMonth(endDate.getMonth() + 6);
          break;
        default:
          endDate.setMonth(endDate.getMonth() + 1); // Default a mensual
      }

      // Activar membresía
      const updatedUser = await storage.updateUser(userId, {
        estadoPago: "pagado",
        fechaInicioMembresia: now,
        fechaExpiracionMembresia: endDate
      });

      console.log(`✅ Membresía activada manualmente para usuario ${userId} hasta ${endDate.toISOString()}`);

      res.json({
        success: true,
        message: "Membresía activada correctamente",
        user: updatedUser,
        membership: {
          status: "active",
          plan: user.planMembresia,
          startDate: now,
          endDate: endDate
        }
      });

    } catch (error) {
      console.error('Error en activación manual:', error);
      res.status(500).json({ 
        success: false, 
        message: "Error al activar membresía" 
      });
    }
  });

  // Ruta para renovar membresía vencida
  app.post("/api/membership/renew", requireAuth, async (req: Request, res: Response) => {
    try {
      const { planType } = req.body;
      const userId = req.user!.id;

      if (!["mensual", "trimestral", "semestral"].includes(planType)) {
        return res.status(400).json({ message: "Tipo de plan inválido" });
      }

      // Obtener usuario actual
      const user = await storage.getUserByEmail(req.user!.email);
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
      const updatedUser = await storage.updateUser(userId, {
        planMembresia: planType,
        estadoPago: "pendiente",
        fechaInicioMembresia: startDate,
        fechaExpiracionMembresia: endDate
      });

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
      // En este caso, el pago ya estará marcado como pendiente
      // Se podría implementar lógica adicional si es necesario
      
    } catch (error) {
      console.error('Error procesando pago fallido:', error);
    }
  }
}