import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export function usePlanSelection(tipoFlujo: 'pago_inicial' | 'renovacion' = 'pago_inicial') {
  const [selectedPlan, setSelectedPlan] = useState<string>('mensual');
  const [isUpdating, setIsUpdating] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Obtener selección activa del servidor
  const { data: activeSelection } = useQuery({
    queryKey: ['/api/plan-selection/active', tipoFlujo],
    queryFn: async () => {
      const response = await fetch(`/api/plan-selection/active?tipo=${tipoFlujo}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error obteniendo selección');
      return response.json();
    }
  });

  // Sincronizar estado local con selección del servidor
  useEffect(() => {
    if (activeSelection?.seleccion?.planSeleccionado) {
      setSelectedPlan(activeSelection.seleccion.planSeleccionado);
    }
  }, [activeSelection]);

  // Mutación para guardar selección en tiempo real
  const savePlanMutation = useMutation({
    mutationFn: async (plan: string) => {
      return await apiRequest('/api/plan-selection/save', {
        method: 'POST',
        body: JSON.stringify({
          planSeleccionado: plan,
          tipoFlujo
        })
      });
    },
    onMutate: async (plan) => {
      setIsUpdating(true);
      // Actualización optimista
      setSelectedPlan(plan);
    },
    onSuccess: (data, plan) => {
      toast({
        title: "Plan actualizado",
        description: `Plan ${plan} seleccionado correctamente`,
        duration: 2000
      });
      
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['/api/plan-selection/active'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
    },
    onError: (error, plan) => {
      console.error('Error guardando selección de plan:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo guardar la selección del plan",
        duration: 4000
      });
      
      // Revertir cambio optimista
      if (activeSelection?.seleccion?.planSeleccionado) {
        setSelectedPlan(activeSelection.seleccion.planSeleccionado);
      }
    },
    onSettled: () => {
      setIsUpdating(false);
    }
  });

  // Función para cambiar plan con debounce
  const selectPlan = (plan: string) => {
    if (plan !== selectedPlan && !isUpdating) {
      savePlanMutation.mutate(plan);
    }
  };

  return {
    selectedPlan,
    selectPlan,
    isUpdating,
    isLoading: savePlanMutation.isPending
  };
}