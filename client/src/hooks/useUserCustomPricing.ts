import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { UserCustomPricing } from "@shared/pricing-utils";

export function useUserCustomPricing(userId: number) {
  return useQuery({
    queryKey: ['/api/usuarios', userId, 'precios-personalizados'],
    queryFn: () => apiRequest(`/api/usuarios/${userId}/precios-personalizados`),
    enabled: !!userId,
  });
}

export function useUpdateUserCustomPricing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, pricing }: { userId: number; pricing: Partial<UserCustomPricing> }) => {
      return apiRequest(`/api/usuarios/${userId}/precios-personalizados`, {
        method: 'PUT',
        body: JSON.stringify(pricing),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    },
    onSuccess: (_, { userId }) => {
      // Invalidar las consultas relacionadas con este usuario
      queryClient.invalidateQueries({ queryKey: ['/api/usuarios', userId, 'precios-personalizados'] });
      queryClient.invalidateQueries({ queryKey: ['/api/usuarios', userId] });
      queryClient.invalidateQueries({ queryKey: ['/api/usuarios'] });
    },
  });
}