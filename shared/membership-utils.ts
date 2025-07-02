import { User } from "./schema";

export type MembershipStatus = 
  | "active"    // Membresía activa y pagada
  | "expired"   // Membresía vencida
  | "pending"   // Pago pendiente
  | "free";     // Plan gratuito

export interface MembershipInfo {
  status: MembershipStatus;
  isActive: boolean;
  daysRemaining: number;
  expirationDate: Date | null;
  canAssignPlans: boolean;
  badge: {
    text: string;
    color: "green" | "red" | "orange" | "blue";
    variant: "success" | "destructive" | "warning" | "default";
  };
}

export function getMembershipStatus(user: User): MembershipInfo {
  const now = new Date();
  const expirationDate = user.fechaExpiracionMembresia;
  
  // Plan gratuito
  if (user.planMembresia === "gratuito") {
    return {
      status: "free",
      isActive: true,
      daysRemaining: 0,
      expirationDate: null,
      canAssignPlans: true,
      badge: {
        text: "Plan Gratuito",
        color: "blue",
        variant: "default"
      }
    };
  }

  // Pago pendiente
  if (user.estadoPago === "pendiente") {
    return {
      status: "pending",
      isActive: false,
      daysRemaining: 0,
      expirationDate,
      canAssignPlans: false, // Requiere confirmación del entrenador
      badge: {
        text: "Pago Pendiente",
        color: "orange",
        variant: "warning"
      }
    };
  }

  // Sin fecha de expiración pero pagado (error de datos)
  if (!expirationDate && user.estadoPago === "pagado") {
    return {
      status: "active",
      isActive: true,
      daysRemaining: 30, // Asumir 30 días
      expirationDate: null,
      canAssignPlans: true,
      badge: {
        text: "Membresía Activa",
        color: "green",
        variant: "success"
      }
    };
  }

  // Verificar si está vencida
  if (expirationDate && now > expirationDate) {
    return {
      status: "expired",
      isActive: false,
      daysRemaining: 0,
      expirationDate,
      canAssignPlans: false, // Requiere confirmación del entrenador
      badge: {
        text: "Membresía Vencida",
        color: "red",
        variant: "destructive"
      }
    };
  }

  // Membresía activa
  const daysRemaining = expirationDate 
    ? Math.ceil((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : 30;

  return {
    status: "active",
    isActive: true,
    daysRemaining: Math.max(0, daysRemaining),
    expirationDate,
    canAssignPlans: true,
    badge: {
      text: `${daysRemaining} días restantes`,
      color: daysRemaining <= 7 ? "orange" : "green",
      variant: daysRemaining <= 7 ? "warning" : "success"
    }
  };
}

export function calculateMembershipDates(planType: string, startDate: Date = new Date()) {
  const start = new Date(startDate);
  const end = new Date(start);
  
  // Calcular duración según el plan
  switch (planType) {
    case "basico":
      end.setMonth(end.getMonth() + 1); // 1 mes
      break;
    case "premium":
      end.setMonth(end.getMonth() + 3); // 3 meses
      break;
    default:
      end.setMonth(end.getMonth() + 1); // 1 mes por defecto
  }
  
  return { startDate: start, endDate: end };
}

export function getAvailablePlans() {
  return [
    {
      id: "basico",
      name: "Plan Básico",
      duration: "1 mes",
      price: 299,
      features: [
        "Rutinas personalizadas",
        "Plan nutricional básico", 
        "Seguimiento de progreso",
        "Chat con entrenador"
      ]
    },
    {
      id: "premium", 
      name: "Plan Premium",
      duration: "3 meses",
      price: 799,
      features: [
        "Todo lo del plan básico",
        "Rutinas avanzadas con videos",
        "Plan nutricional completo",
        "Análisis corporal detallado",
        "Videollamadas con entrenador",
        "Descuento del 10%"
      ]
    }
  ];
}