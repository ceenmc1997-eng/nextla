import { Request, Response } from 'express';
import { storage } from './storage';
import { insertSeleccionPlanSchema } from '@shared/schema';

// Guardar selección de plan en tiempo real
export async function saveSelectedPlan(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'No autorizado' });
    }

    console.log('Datos recibidos en backend:', req.body);
    console.log('Usuario ID:', req.user.id);
    console.log('Session ID:', req.sessionID);
    
    // Validación simplificada sin esquema complejo
    const { planSeleccionado, tipoFlujo } = req.body;
    
    if (!planSeleccionado || !tipoFlujo) {
      console.log('Faltan campos requeridos:', { planSeleccionado, tipoFlujo });
      return res.status(400).json({ 
        message: 'planSeleccionado y tipoFlujo son requeridos'
      });
    }
    
    if (!['mensual', 'trimestral', 'semestral'].includes(planSeleccionado)) {
      return res.status(400).json({ 
        message: 'Plan inválido. Debe ser mensual, trimestral o semestral'
      });
    }
    
    if (!['pago_inicial', 'renovacion'].includes(tipoFlujo)) {
      return res.status(400).json({ 
        message: 'Tipo de flujo inválido. Debe ser pago_inicial o renovacion'
      });
    }
    const usuarioId = req.user.id;

    // Desactivar selecciones anteriores para este usuario y tipo de flujo
    await storage.desactivarSeleccionesAnteriores(usuarioId, tipoFlujo);

    // Crear nueva selección con expiración de 1 hora
    const fechaExpiracion = new Date();
    fechaExpiracion.setHours(fechaExpiracion.getHours() + 1);

    const seleccion = await storage.guardarSeleccionPlan({
      usuarioId,
      planSeleccionado,
      tipoFlujo,
      sessionId: req.sessionID,
      fechaExpiracion
    });

    // También actualizar el plan del usuario inmediatamente
    await storage.updateUser(usuarioId, { planMembresia: planSeleccionado });

    res.json({ 
      success: true, 
      seleccion,
      message: `Plan ${planSeleccionado} guardado correctamente` 
    });
  } catch (error) {
    console.error('Error guardando selección de plan:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
}

// Obtener selección activa
export async function getActiveSelection(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'No autorizado' });
    }

    const usuarioId = req.user.id;
    const tipoFlujo = req.query.tipo as string || 'pago_inicial';

    const seleccion = await storage.obtenerSeleccionActiva(usuarioId, tipoFlujo);

    res.json({ 
      success: true, 
      seleccion: seleccion || null 
    });
  } catch (error) {
    console.error('Error obteniendo selección activa:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
}

// Limpiar selecciones expiradas
export async function cleanExpiredSelections(req: Request, res: Response) {
  try {
    const result = await storage.limpiarSeleccionesExpiradas();
    res.json({ 
      success: true, 
      cleaned: result,
      message: 'Selecciones expiradas limpiadas' 
    });
  } catch (error) {
    console.error('Error limpiando selecciones expiradas:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
}