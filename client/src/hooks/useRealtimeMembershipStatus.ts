import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { CheckCircle, Clock, AlertCircle, X } from 'lucide-react';

export interface MembershipDisplayInfo {
  statusText: string;
  statusColor: string;
  statusBg: string;
  statusBorder: string;
  StatusIcon: any;
  planText: string;
  daysText: string;
  expirationDate?: Date;
  isLoading: boolean;
}

export function useRealtimeMembershipStatus(userId: number): MembershipDisplayInfo {
  const [lastUpdate, setLastUpdate] = useState(Date.now());

  // Actualizar cada 30 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      setLastUpdate(Date.now());
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const { data: membershipData, isLoading } = useQuery({
    queryKey: [`/api/usuarios/${userId}/membership-status`, lastUpdate],
    queryFn: async () => {
      const response = await fetch(`/api/usuarios/${userId}`, {
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Error al obtener datos del usuario');
      }
      
      return response.json();
    },
    enabled: !!userId,
    refetchInterval: 30000, // Refrescar cada 30 segundos
    staleTime: 0, // Los datos siempre se consideran obsoletos
  });

  // Calcular estado de membresía en tiempo real
  if (isLoading || !membershipData) {
    return {
      statusText: 'Cargando...',
      statusColor: 'text-gray-500',
      statusBg: 'bg-gray-50',
      statusBorder: 'border-gray-200',
      StatusIcon: Clock,
      planText: '',
      daysText: '',
      isLoading: true,
    };
  }

  const now = new Date();
  const { estadoPago, fechaExpiracionMembresia, fechaInicioMembresia, planMembresia } = membershipData;

  // Casos específicos de estado de membresía
  
  // Sin membresía o plan gratuito
  if (!planMembresia || planMembresia === 'gratuito') {
    return {
      statusText: 'Sin Membresía',
      statusColor: 'text-gray-600',
      statusBg: 'bg-gray-50',
      statusBorder: 'border-gray-200',
      StatusIcon: X,
      planText: 'Plan Gratuito',
      daysText: 'Sin límite',
      isLoading: false,
    };
  }

  // Pago pendiente
  if (estadoPago === 'pendiente') {
    return {
      statusText: 'Pago Pendiente',
      statusColor: 'text-orange-600',
      statusBg: 'bg-orange-50',
      statusBorder: 'border-orange-200',
      StatusIcon: Clock,
      planText: `Plan ${planMembresia.charAt(0).toUpperCase() + planMembresia.slice(1)}`,
      daysText: 'Pendiente de pago',
      isLoading: false,
    };
  }

  // Sin fecha de expiración pero pagado
  if (!fechaExpiracionMembresia && estadoPago === 'pagado') {
    return {
      statusText: 'Membresía Activa',
      statusColor: 'text-green-600',
      statusBg: 'bg-green-50',
      statusBorder: 'border-green-200',
      StatusIcon: CheckCircle,
      planText: `Plan ${planMembresia.charAt(0).toUpperCase() + planMembresia.slice(1)}`,
      daysText: 'Activa',
      isLoading: false,
    };
  }

  // Verificar si está vencida
  const fechaExpiracion = new Date(fechaExpiracionMembresia!);
  if (now > fechaExpiracion) {
    return {
      statusText: 'Membresía Expirada',
      statusColor: 'text-red-600',
      statusBg: 'bg-red-50',
      statusBorder: 'border-red-200',
      StatusIcon: AlertCircle,
      planText: `Plan ${planMembresia.charAt(0).toUpperCase() + planMembresia.slice(1)}`,
      daysText: `Expiró el ${fechaExpiracion.toLocaleDateString()}`,
      expirationDate: fechaExpiracion,
      isLoading: false,
    };
  }

  // Membresía activa - calcular días restantes
  const diffTime = fechaExpiracion.getTime() - now.getTime();
  const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  // Estados basados en días restantes
  if (daysRemaining <= 0) {
    return {
      statusText: 'Último Día',
      statusColor: 'text-red-600',
      statusBg: 'bg-red-50',
      statusBorder: 'border-red-200',
      StatusIcon: AlertCircle,
      planText: `Plan ${planMembresia.charAt(0).toUpperCase() + planMembresia.slice(1)}`,
      daysText: 'Último día',
      expirationDate: fechaExpiracion,
      isLoading: false,
    };
  } else if (daysRemaining <= 7) {
    return {
      statusText: 'Por Vencer',
      statusColor: 'text-orange-600',
      statusBg: 'bg-orange-50',
      statusBorder: 'border-orange-200',
      StatusIcon: Clock,
      planText: `Plan ${planMembresia.charAt(0).toUpperCase() + planMembresia.slice(1)}`,
      daysText: `${daysRemaining} día${daysRemaining === 1 ? '' : 's'} restante${daysRemaining === 1 ? '' : 's'}`,
      expirationDate: fechaExpiracion,
      isLoading: false,
    };
  } else {
    return {
      statusText: 'Membresía Activa',
      statusColor: 'text-green-600',
      statusBg: 'bg-green-50',
      statusBorder: 'border-green-200',
      StatusIcon: CheckCircle,
      planText: `Plan ${planMembresia.charAt(0).toUpperCase() + planMembresia.slice(1)}`,
      daysText: `${daysRemaining} días restantes`,
      expirationDate: fechaExpiracion,
      isLoading: false,
    };
  }
}