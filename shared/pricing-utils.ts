// Utilidades para gestión de precios personalizados por usuario

// Precios por defecto del sistema
export const DEFAULT_PRICES = {
  mensual: 799,
  trimestral: 1800,
  semestral: 2400
} as const;

export type PlanType = keyof typeof DEFAULT_PRICES;

// Interfaz para precios personalizados de usuario
export interface UserCustomPricing {
  userId: number;
  precioMensualPersonalizado?: number | null;
  precioTrimestralPersonalizado?: number | null;
  precioSemestralPersonalizado?: number | null;
}

// Función para obtener el precio efectivo de un plan para un usuario específico
export function getEffectivePrice(
  planType: PlanType,
  userPricing?: UserCustomPricing | null
): number {
  if (!userPricing) {
    return DEFAULT_PRICES[planType];
  }

  switch (planType) {
    case 'mensual':
      return userPricing.precioMensualPersonalizado ?? DEFAULT_PRICES.mensual;
    case 'trimestral':
      return userPricing.precioTrimestralPersonalizado ?? DEFAULT_PRICES.trimestral;
    case 'semestral':
      return userPricing.precioSemestralPersonalizado ?? DEFAULT_PRICES.semestral;
    default:
      return DEFAULT_PRICES[planType];
  }
}

// Función para verificar si un usuario tiene precios personalizados
export function hasCustomPricing(userPricing?: UserCustomPricing | null): boolean {
  if (!userPricing) return false;
  
  return !!(
    userPricing.precioMensualPersonalizado ||
    userPricing.precioTrimestralPersonalizado ||
    userPricing.precioSemestralPersonalizado
  );
}

// Función para formatear precio en MXN
export function formatPrice(price: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  }).format(price);
}

// Función para calcular descuento personalizado
export function calculateCustomDiscount(
  planType: PlanType,
  customPrice: number
): { discountAmount: number; discountPercentage: number } {
  const defaultPrice = DEFAULT_PRICES[planType];
  const discountAmount = defaultPrice - customPrice;
  const discountPercentage = (discountAmount / defaultPrice) * 100;
  
  return {
    discountAmount: Math.max(0, discountAmount),
    discountPercentage: Math.max(0, discountPercentage)
  };
}