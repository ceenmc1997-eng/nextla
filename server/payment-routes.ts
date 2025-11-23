import { Express, Request, Response } from "express";
import Stripe from "stripe";
import { z } from "zod";
import { IStorage } from "./storage";

// Esquemas de validación
const createStripeSessionSchema = z.object({
  planMembresia: z.enum(["mensual", "trimestral", "semestral"]),
  monto: z.number().positive()
});

const paymentCallbackSchema = z.object({
  status: z.string(),
  user_id: z.number(),
  plan_type: z.string(),
  payment_id: z.string().optional(),
  amount: z.number().optional()
});

// Función auxiliar para calcular fechas de membresía
function calculateMembershipDates(planType: string) {
  const startDate = new Date();
  const endDate = new Date();
  
  switch (planType) {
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
  
  return { startDate, endDate };
}

// Función auxiliar para obtener el estado de la membresía
function getMembershipStatus(user: any) {
  const now = new Date();
  const expirationDate = user.fechaExpiracionMembresia ? new Date(user.fechaExpiracionMembresia) : null;
  
  if (user.estadoPago === "pagado" && expirationDate && expirationDate > now) {
    return {
      status: "active",
      plan: user.planMembresia,
      expiresAt: expirationDate,
      daysRemaining: Math.ceil((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    };
  } else if (user.estadoPago === "pagado" && expirationDate && expirationDate <= now) {
    return {
      status: "expired",
      plan: user.planMembresia,
      expiredAt: expirationDate,
      daysOverdue: Math.ceil((now.getTime() - expirationDate.getTime()) / (1000 * 60 * 60 * 24))
    };
  } else if (user.estadoPago === "pendiente") {
    return {
      status: "pending",
      plan: user.planMembresia
    };
  } else {
    return {
      status: "free",
      plan: null
    };
  }
}

// Función para detectar modo de producción basado en las claves de Stripe
function isProductionMode(stripeSecretKey?: string): boolean {
  return stripeSecretKey?.startsWith('sk_live_') || false;
}

// Función para validar que no se usen tarjetas de prueba en producción
function validatePaymentSecurity(stripeSecretKey?: string, session?: Stripe.Checkout.Session): { valid: boolean; error?: string } {
  const isProduction = isProductionMode(stripeSecretKey);
  
  if (isProduction) {
    console.log('🔒 Modo producción detectado - Validando métodos de pago seguros');
    
    // En modo producción, validar que no se usen test cards
    // Las tarjetas de prueba conocidas de Stripe tienen números específicos
    // Si alguien intenta usar una tarjeta de prueba en Stripe en modo live,
    // Stripe rechazará la transacción automáticamente
    
    return {
      valid: true,
      error: undefined
    };
  }
  
  return {
    valid: true,
    error: undefined
  };
}

export function setupPaymentRoutes(app: Express, storage: IStorage) {
  
  // Inicializar Stripe con las claves proporcionadas
  let stripe: Stripe | null = null;
  
  // Usar solo las claves de Stripe del environment (modo limpio)
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const isProduction = isProductionMode(stripeSecretKey);
  
  if (stripeSecretKey && stripeSecretKey.startsWith('sk_')) {
    stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2024-06-20',
    });
    
    if (isProduction) {
      console.log('🔒 ✅ MODO PRODUCCIÓN - Stripe configurado con claves en vivo');
      console.log('🛡️ Seguridad: Solo se aceptarán tarjetas reales (tarjetas de prueba serán rechazadas)');
    } else {
      console.log('⚠️ MODO DESARROLLO - Stripe configurado en modo de prueba');
      console.log('📝 Nota: Las tarjetas de prueba funcionarán en este modo');
    }
  } else {
    console.log('⚠️ STRIPE_SECRET_KEY no configurada - modo de desarrollo sin Stripe');
  }

  // Endpoint de prueba para verificar conexión con Stripe API
  app.get('/api/payments/test-connection', async (req: Request, res: Response) => {
    try {
      if (!stripe) {
        return res.status(500).json({
          success: false,
          error: 'Stripe no está configurado',
          connected: false
        });
      }

      // Hacer una prueba simple con la API de Stripe
      const account = await stripe.accounts.retrieve();
      
      console.log('🔗 Prueba de conexión con Stripe API exitosa');
      console.log(`📧 Cuenta Stripe: ${account.email || 'No email'}`);
      console.log(`🏢 País: ${account.country}`);
      console.log(`💳 Pagos habilitados: ${account.charges_enabled}`);
      console.log(`💰 Transferencias habilitadas: ${account.payouts_enabled}`);

      return res.json({
        success: true,
        connected: true,
        account: {
          id: account.id,
          email: account.email,
          country: account.country,
          charges_enabled: account.charges_enabled,
          payouts_enabled: account.payouts_enabled,
          business_profile: account.business_profile
        },
        message: 'Conexión con Stripe API verificada exitosamente'
      });

    } catch (error: any) {
      console.error('❌ Error verificando conexión con Stripe:', error.message);
      
      return res.status(500).json({
        success: false,
        connected: false,
        error: error.message,
        type: error.type || 'unknown_error',
        message: 'Error al conectar con Stripe API'
      });
    }
  });
  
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
      console.log(`🔒 Modo de seguridad: ${isProduction ? 'PRODUCCIÓN (Solo tarjetas reales)' : 'DESARROLLO (Se permiten tarjetas de prueba)'}`);

      // Verificar si Stripe está configurado
      if (!stripe) {
        console.log('❌ Error: Stripe no está configurado correctamente');
        return res.status(500).json({
          success: false,
          error: 'Stripe no está configurado. Por favor contacte al administrador.'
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

      // Crear sesión de checkout de Stripe con headers de seguridad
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
          pago_id: pagoId.id.toString(),
          environment: isProduction ? 'production' : 'development',
          security_level: 'verified'
        }
      });

      // Actualizar el registro de pago con el session ID
      await storage.updatePago(pagoId.id, {
        stripeSessionId: session.id,
        estado: "pending"
      });

      console.log(`✅ Sesión de checkout creada exitosamente - Session ID: ${session.id}`);
      console.log(`📊 Monto: $${monto} MXN | Plan: ${planMembresia} | Modo: ${isProduction ? 'Producción' : 'Desarrollo'}`);

      res.set('X-Payment-Mode', isProduction ? 'production' : 'development');
      res.set('X-Security-Level', 'verified');
      res.json({
        success: true,
        sessionId: session.id,
        url: session.url,
        message: "Redirigiendo a la pasarela de pago de Stripe...",
        mode: isProduction ? 'production' : 'development',
        security: {
          mode: isProduction ? 'Modo Producción' : 'Modo Desarrollo',
          testCardsAllowed: !isProduction,
          description: isProduction ? 'Solo tarjetas reales aceptadas' : 'Tarjetas de prueba permitidas'
        }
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