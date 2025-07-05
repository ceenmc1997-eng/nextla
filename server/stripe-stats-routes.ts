import { Request, Response } from 'express';
import Stripe from 'stripe';

// Inicializar Stripe de forma dinámica
let stripe: Stripe | null = null;

function initializeStripe() {
  // Fallback para claves de Stripe si no están en el entorno (ahora en modo live)
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY || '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';
  
  console.log('DEBUG - STRIPE_SECRET_KEY length:', stripeSecretKey?.length || 0);
  console.log('DEBUG - Using fallback key:', !process.env.STRIPE_SECRET_KEY);
  console.log('DEBUG - Fallback key starts with:', stripeSecretKey?.substring(0, 20));
  
  if (!stripe && stripeSecretKey) {
    stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2025-06-30.basil",
    });
    console.log('✅ Stripe inicializado correctamente en función dinámica');
  }
  return stripe;
}

// Obtener estadísticas de ingresos de Stripe
export async function getStripeStats(req: Request, res: Response) {
  try {
    if (!req.user || req.user.rol !== 'entrenador') {
      return res.status(403).json({ message: 'Acceso denegado' });
    }

    const stripeInstance = initializeStripe();
    if (!stripeInstance) {
      return res.status(503).json({ 
        message: 'Stripe no configurado',
        error: 'STRIPE_SECRET_KEY requerida para obtener estadísticas',
        mode: 'development'
      });
    }

    // Obtener el balance actual
    const balance = await stripeInstance.balance.retrieve();

    // Obtener transacciones de los últimos 30 días
    const thirtyDaysAgo = Math.floor(Date.now() / 1000) - (30 * 24 * 60 * 60);
    const charges = await stripeInstance.charges.list({
      created: { gte: thirtyDaysAgo },
      limit: 100
    });

    // Obtener suscripciones activas
    const subscriptions = await stripeInstance.subscriptions.list({
      status: 'active',
      limit: 100
    });

    // Obtener clientes totales
    const customers = await stripeInstance.customers.list({
      limit: 100
    });

    // Calcular estadísticas
    const totalIngresos = charges.data
      .filter(charge => charge.status === 'succeeded')
      .reduce((sum, charge) => sum + charge.amount, 0) / 100; // Convertir de centavos

    // Fecha actual en zona horaria de México (GMT-6)
    const ahora = new Date();
    const offsetMexico = -6 * 60; // GMT-6 en minutos
    const ahoraLocal = new Date(ahora.getTime() + (offsetMexico * 60 * 1000));

    // Ingresos del día actual (hoy en México)
    const inicioHoy = new Date(ahoraLocal);
    inicioHoy.setHours(0, 0, 0, 0);
    const finHoy = new Date(ahoraLocal);
    finHoy.setHours(23, 59, 59, 999);
    
    const ingresosDiarios = charges.data
      .filter(charge => {
        const chargeDate = new Date(charge.created * 1000);
        return charge.status === 'succeeded' && 
               chargeDate >= inicioHoy && 
               chargeDate <= finHoy;
      })
      .reduce((sum, charge) => sum + charge.amount, 0) / 100;

    // Ingresos de la semana actual (lunes a domingo en México)
    const inicioSemana = new Date(ahoraLocal);
    const diaActual = inicioSemana.getDay(); // 0 = domingo, 1 = lunes
    const diasHastaLunes = (diaActual === 0) ? 6 : diaActual - 1; // Ajustar para que lunes sea día 0
    inicioSemana.setDate(inicioSemana.getDate() - diasHastaLunes);
    inicioSemana.setHours(0, 0, 0, 0);
    
    const finSemana = new Date(inicioSemana);
    finSemana.setDate(finSemana.getDate() + 6);
    finSemana.setHours(23, 59, 59, 999);
    
    const ingresosSemanales = charges.data
      .filter(charge => {
        const chargeDate = new Date(charge.created * 1000);
        return charge.status === 'succeeded' && 
               chargeDate >= inicioSemana && 
               chargeDate <= finSemana;
      })
      .reduce((sum, charge) => sum + charge.amount, 0) / 100;

    // Ingresos del mes actual
    const inicioMes = new Date(ahoraLocal.getFullYear(), ahoraLocal.getMonth(), 1);
    const finMes = new Date(ahoraLocal.getFullYear(), ahoraLocal.getMonth() + 1, 0, 23, 59, 59, 999);
    
    const ingresosMesActual = charges.data
      .filter(charge => {
        const chargeDate = new Date(charge.created * 1000);
        return charge.status === 'succeeded' && 
               chargeDate >= inicioMes && 
               chargeDate <= finMes;
      })
      .reduce((sum, charge) => sum + charge.amount, 0) / 100;

    const suscripcionesActivas = subscriptions.data.length;
    const clientesTotales = customers.data.length;

    // Balance disponible (saldo real en Stripe)
    const balanceDisponible = balance.available.reduce((sum, b) => sum + b.amount, 0) / 100;

    // Estimación de comisiones de Stripe (aproximadamente 3.6% + $3 MXN por transacción)
    const comisionesEstimadas = charges.data
      .filter(charge => charge.status === 'succeeded')
      .reduce((sum, charge) => {
        const montoMXN = charge.amount / 100;
        const comision = (montoMXN * 0.036) + 3; // 3.6% + $3 MXN fijo
        return sum + comision;
      }, 0);

    // Saldo neto después de comisiones estimadas
    const saldoNetoEstimado = totalIngresos - comisionesEstimadas;

    // Ingresos por día (últimos 7 días)
    const ingresosPorDia = [];
    for (let i = 6; i >= 0; i--) {
      const fecha = new Date();
      fecha.setDate(fecha.getDate() - i);
      fecha.setHours(0, 0, 0, 0);
      
      const siguienteDia = new Date(fecha);
      siguienteDia.setDate(siguienteDia.getDate() + 1);
      
      const ingresosDia = charges.data
        .filter(charge => {
          const chargeDate = new Date(charge.created * 1000);
          return charge.status === 'succeeded' && 
                 chargeDate >= fecha && 
                 chargeDate < siguienteDia;
        })
        .reduce((sum, charge) => sum + charge.amount, 0) / 100;
      
      ingresosPorDia.push({
        fecha: fecha.toISOString().split('T')[0],
        ingresos: ingresosDia
      });
    }

    // Métodos de pago más utilizados
    const metodosPago = charges.data
      .filter(charge => charge.status === 'succeeded')
      .reduce((acc, charge) => {
        const metodo = charge.payment_method_details?.type || 'unknown';
        acc[metodo] = (acc[metodo] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    res.json({
      totalIngresos,
      ingresosMesActual,
      ingresosSemanales,
      ingresosDiarios,
      suscripcionesActivas,
      clientesTotales,
      balanceDisponible,
      comisionesEstimadas: Math.round(comisionesEstimadas * 100) / 100,
      saldoNetoEstimado: Math.round(saldoNetoEstimado * 100) / 100,
      ingresosPorDia,
      metodosPago,
      ultimaActualizacion: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas de Stripe:', error);
    res.status(500).json({ 
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

// Obtener pagos recientes
export async function getRecentPayments(req: Request, res: Response) {
  try {
    if (!req.user || req.user.rol !== 'entrenador') {
      return res.status(403).json({ message: 'Acceso denegado' });
    }

    const stripeInstance = initializeStripe();
    if (!stripeInstance) {
      return res.status(503).json({ 
        message: 'Stripe no configurado',
        error: 'STRIPE_SECRET_KEY requerida para obtener pagos recientes',
        mode: 'development'
      });
    }

    const charges = await stripeInstance.charges.list({
      limit: 10
    });

    const pagosRecientes = charges.data.map(charge => ({
      id: charge.id,
      monto: charge.amount / 100,
      moneda: charge.currency.toUpperCase(),
      estado: charge.status,
      fecha: new Date(charge.created * 1000).toISOString(),
      cliente: charge.billing_details?.name || 'Cliente anónimo',
      email: charge.billing_details?.email || null,
      metodoPago: charge.payment_method_details?.type || 'unknown',
      descripcion: charge.description || null
    }));

    res.json(pagosRecientes);

  } catch (error) {
    console.error('Error obteniendo pagos recientes:', error);
    res.status(500).json({ 
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

// Obtener estadísticas de suscripciones
export async function getSubscriptionStats(req: Request, res: Response) {
  try {
    if (!req.user || req.user.rol !== 'entrenador') {
      return res.status(403).json({ message: 'Acceso denegado' });
    }

    const stripeInstance = initializeStripe();
    if (!stripeInstance) {
      return res.status(503).json({ 
        message: 'Stripe no configurado',
        error: 'STRIPE_SECRET_KEY requerida para obtener estadísticas de suscripciones',
        mode: 'development'
      });
    }

    const subscriptions = await stripeInstance.subscriptions.list({
      limit: 100
    });

    const estadosSuscripciones = subscriptions.data.reduce((acc, sub) => {
      acc[sub.status] = (acc[sub.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const ingresosRecurrentes = subscriptions.data
      .filter(sub => sub.status === 'active')
      .reduce((sum, sub) => {
        const item = sub.items.data[0];
        return sum + (item?.price?.unit_amount || 0);
      }, 0) / 100;

    const planesMasPopulares = subscriptions.data
      .filter(sub => sub.status === 'active')
      .reduce((acc, sub) => {
        const planName = sub.items.data[0]?.price?.nickname || 'Plan sin nombre';
        acc[planName] = (acc[planName] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    res.json({
      estadosSuscripciones,
      ingresosRecurrentes,
      planesMasPopulares,
      totalSuscripciones: subscriptions.data.length
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas de suscripciones:', error);
    res.status(500).json({ 
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}