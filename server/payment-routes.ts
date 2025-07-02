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
  
  // Ruta para crear una sesión de pago
  app.post("/api/payments/create", requireAuth, async (req: Request, res: Response) => {
    try {
      const paymentData = createPaymentSchema.parse(req.body);
      const userId = req.user!.id;

      console.log('Iniciando pago para usuario:', userId, 'Plan:', paymentData.planMembresia, 'Monto:', paymentData.monto);

      // Aquí integrarías con Clip API para crear el pago
      // Por ahora, simular éxito inmediato para propósitos de demostración
      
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

      // Simular el procesamiento del pago exitoso
      // En una implementación real, redirigiríamos a Clip y procesaríamos el webhook
      
      // Actualizar estado del usuario
      const updatedUser = await storage.updateUser(userId, {
        estadoPago: "pagado",
        fechaInicioMembresia: startDate,
        fechaExpiracionMembresia: endDate
      });

      console.log('Pago completado exitosamente para usuario:', userId);

      res.json({
        success: true,
        message: "Pago procesado exitosamente",
        user: updatedUser,
        membership: {
          status: "active",
          plan: paymentData.planMembresia,
          startDate: startDate,
          endDate: endDate
        }
      });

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
}