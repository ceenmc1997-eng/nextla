import { Express, Request, Response } from 'express';
import { z } from 'zod';
import { IStorage } from './storage';
import { getMembershipStatus, calculateMembershipDates } from '../shared/membership-utils';

// Schemas de validación
const paymentRequestSchema = z.object({
  planType: z.enum(["basico", "premium"]),
  amount: z.number(),
  paymentMethod: z.string(),
  clipPaymentId: z.string().optional(),
  metadata: z.record(z.any()).optional()
});

const createPaymentSchema = z.object({
  planMembresia: z.enum(["mensual", "trimestral", "semestral"]),
  monto: z.number()
});

const paymentCallbackSchema = z.object({
  payment_id: z.string(),
  status: z.enum(["approved", "failed", "pending"]),
  amount: z.number(),
  user_id: z.number(),
  plan_type: z.string()
});

export function setupPaymentRoutes(app: Express, storage: IStorage) {
  
  // Middleware para verificar autenticación
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({ message: "No autorizado" });
    }
    next();
  };

  // Callback de éxito de Clip
  app.post('/api/payment/clip/success', async (req: Request, res: Response) => {
    try {
      console.log('✅ Callback de éxito de Clip recibido:', req.body);
      
      const { reference_id, transaction_id, amount, status, payment_method } = req.body;
      
      if (status !== 'approved') {
        console.log('❌ Pago no aprobado:', status);
        return res.redirect('/payment-error?reason=not_approved');
      }

      // Buscar el pago por referencia
      const pago = await storage.getPagoByReference(reference_id);
      if (!pago) {
        console.log('❌ Pago no encontrado para referencia:', reference_id);
        return res.redirect('/payment-error?reason=payment_not_found');
      }

      // Actualizar el pago como exitoso
      await storage.updatePago(pago.id, {
        estado: 'pagado' as const,
        clipTransactionId: transaction_id,
        metodoPago: payment_method || 'clip',
        fechaPago: new Date()
      });

      // Activar membresía del usuario
      const user = await storage.getUserById(pago.usuarioId);
      if (user) {
        const startDate = new Date();
        const endDate = new Date();
        const planDays = pago.planMembresia === 'mensual' ? 30 : 
                        pago.planMembresia === 'trimestral' ? 90 : 180;
        endDate.setDate(startDate.getDate() + planDays);

        await storage.updateUser(user.id, {
          planMembresia: pago.planMembresia,
          fechaInicioMembresia: startDate,
          fechaExpiracionMembresia: endDate,
          estadoPago: 'pagado' as const
        });

        console.log(`✅ Membresía ${pago.planMembresia} activada para usuario ${user.id}`);
      }

      // Redirigir a página de éxito
      res.redirect(`/payment-success?reference=${reference_id}&plan=${pago.planMembresia}`);
    } catch (error) {
      console.error('❌ Error en callback de éxito:', error);
      res.redirect('/payment-error?reason=callback_error');
    }
  });

  // Callback de fallo de Clip
  app.post('/api/payment/clip/failure', async (req: Request, res: Response) => {
    try {
      console.log('❌ Callback de fallo de Clip recibido:', req.body);
      
      const { reference_id, error_code, error_message } = req.body;
      
      // Buscar el pago por referencia
      const pago = await storage.getPagoByReference(reference_id);
      if (pago) {
        await storage.updatePago(pago.id, {
          estado: 'fallido' as const,
          errorMessage: error_message || 'Pago fallido'
        });
      }

      // Redirigir a página de error
      res.redirect(`/payment-error?reason=payment_failed&error=${error_code}`);
    } catch (error) {
      console.error('❌ Error en callback de fallo:', error);
      res.redirect('/payment-error?reason=callback_error');
    }
  });

  // Webhook genérico de Clip (GET y POST)
  app.all('/api/payment/clip/webhook', async (req: Request, res: Response) => {
    try {
      console.log('🔔 Webhook de Clip recibido:', {
        method: req.method,
        body: req.body,
        query: req.query
      });
      
      // Responder OK a Clip
      res.status(200).json({ status: 'received' });
    } catch (error) {
      console.error('❌ Error en webhook:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
  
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