import { Router } from "express";
import { ClipPaymentService } from "./services/clip-payment";
import { IStorage } from "./storage";
import { insertPagoSchema } from "@shared/schema";

export function createPaymentRoutes(storage: IStorage): Router {
  const router = Router();
  const clipService = new ClipPaymentService();

  // Crear pago para registro
  router.post("/create-payment", async (req, res) => {
    try {
      const { planMembresia, customerEmail, customerName, userId } = req.body;

      if (!planMembresia || !customerEmail || !customerName || !userId) {
        return res.status(400).json({ 
          error: "Faltan datos requeridos para crear el pago" 
        });
      }

      // Crear pago en Clip
      const paymentData = await clipService.createPayment({
        planMembresia,
        customerEmail,
        customerName,
        userId
      });

      // Guardar registro de pago en base de datos
      const pagoData = {
        usuarioId: userId,
        clipTransactionId: paymentData.transactionId,
        planMembresia,
        monto: paymentData.amount,
        moneda: "MXN",
        estado: "pending" as const,
        clipPaymentUrl: paymentData.paymentUrl
      };

      const pago = await storage.createPago(pagoData);

      res.json({
        paymentUrl: paymentData.paymentUrl,
        transactionId: paymentData.transactionId,
        amount: paymentData.amount,
        pagoId: pago.id
      });

    } catch (error) {
      console.error("Error creating payment:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Error al crear el pago" 
      });
    }
  });

  // Webhook de Clip para confirmar pagos
  router.post("/webhook", async (req, res) => {
    try {
      const signature = req.headers['x-clip-signature'] as string;
      const payload = JSON.stringify(req.body);

      // Validar firma del webhook
      if (!clipService.validateWebhookSignature(payload, signature)) {
        return res.status(401).json({ error: "Firma inválida" });
      }

      const webhookData = req.body;
      const { id: transactionId, status, payment_method, paid_at, metadata } = webhookData;

      // Buscar el pago en la base de datos
      const pago = await storage.getPagoByTransactionId(transactionId);
      if (!pago) {
        return res.status(404).json({ error: "Pago no encontrado" });
      }

      // Actualizar estado del pago
      const updatedPago = await storage.updatePago(pago.id, {
        estado: status,
        metodoPago: payment_method,
        fechaPago: status === "completed" && paid_at ? new Date(paid_at) : null,
        clipWebhookData: webhookData
      });

      // Si el pago fue completado, actualizar el plan del usuario
      if (status === "completed") {
        await storage.updateUser(pago.usuarioId, {
          planMembresia: pago.planMembresia,
          registroCompleto: true
        });
      }

      res.json({ received: true });

    } catch (error) {
      console.error("Error processing webhook:", error);
      res.status(500).json({ error: "Error procesando webhook" });
    }
  });

  // Verificar estado de pago
  router.get("/status/:transactionId", async (req, res) => {
    try {
      const { transactionId } = req.params;
      
      const pago = await storage.getPagoByTransactionId(transactionId);
      if (!pago) {
        return res.status(404).json({ error: "Pago no encontrado" });
      }

      // Verificar estado actual en Clip
      try {
        const clipData = await clipService.verifyPayment(transactionId);
        
        // Actualizar estado si es diferente
        if (clipData.status !== pago.estado) {
          await storage.updatePago(pago.id, {
            estado: clipData.status,
            metodoPago: clipData.payment_method,
            fechaPago: clipData.status === "completed" && clipData.paid_at 
              ? new Date(clipData.paid_at) 
              : null
          });

          // Actualizar usuario si el pago fue completado
          if (clipData.status === "completed") {
            await storage.updateUser(pago.usuarioId, {
              planMembresia: pago.planMembresia,
              registroCompleto: true
            });
          }
        }

        res.json({
          status: clipData.status,
          amount: pago.monto,
          planMembresia: pago.planMembresia,
          paymentMethod: clipData.payment_method,
          paidAt: clipData.paid_at
        });

      } catch (clipError) {
        // Si hay error con Clip, devolver estado de la base de datos
        res.json({
          status: pago.estado,
          amount: pago.monto,
          planMembresia: pago.planMembresia,
          paymentMethod: pago.metodoPago,
          paidAt: pago.fechaPago
        });
      }

    } catch (error) {
      console.error("Error checking payment status:", error);
      res.status(500).json({ error: "Error verificando estado del pago" });
    }
  });

  // Obtener pagos de un usuario
  router.get("/user/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const pagos = await storage.getPagosUsuario(userId);
      
      res.json(pagos);
    } catch (error) {
      console.error("Error getting user payments:", error);
      res.status(500).json({ error: "Error obteniendo pagos del usuario" });
    }
  });

  return router;
}