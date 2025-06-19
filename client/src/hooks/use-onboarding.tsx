import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface OnboardingState {
  shouldShowOnboarding: boolean;
  isInGracePeriod: boolean;
  graceTimeLeft: number;
}

interface OnboardingResponse {
  shouldShowOnboarding: boolean;
  isInGracePeriod: boolean;
  graceEndTime?: string;
  hasCompleted: boolean;
}

export function useOnboarding() {
  const [graceTimeLeft, setGraceTimeLeft] = useState(0);
  const queryClient = useQueryClient();

  // Consultar estado del onboarding
  const { data: onboardingData, isLoading } = useQuery<OnboardingResponse>({
    queryKey: ['/api/onboarding/check'],
    refetchInterval: 1000, // Verificar cada segundo
  });

  // Iniciar período de gracia
  const startGraceMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/onboarding/start-grace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/onboarding/check'] });
    }
  });

  // Completar onboarding
  const completeMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/onboarding/check'] });
    }
  });

  // Calcular tiempo restante del período de gracia
  useEffect(() => {
    if (onboardingData?.isInGracePeriod && onboardingData.graceEndTime) {
      const graceEnd = new Date(onboardingData.graceEndTime).getTime();
      const now = Date.now();
      const timeLeft = Math.max(0, Math.floor((graceEnd - now) / 1000));
      setGraceTimeLeft(timeLeft);

      if (timeLeft > 0) {
        const timer = setInterval(() => {
          const newTimeLeft = Math.max(0, Math.floor((graceEnd - Date.now()) / 1000));
          setGraceTimeLeft(newTimeLeft);
          
          if (newTimeLeft === 0) {
            clearInterval(timer);
            queryClient.invalidateQueries({ queryKey: ['/api/onboarding/check'] });
          }
        }, 1000);

        return () => clearInterval(timer);
      }
    }
  }, [onboardingData, queryClient]);

  const markOnboardingComplete = () => {
    startGraceMutation.mutate();
  };

  const resetOnboarding = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/onboarding/check'] });
  };

  if (isLoading) {
    return {
      hasSeenOnboarding: false,
      shouldShowOnboarding: false,
      isInGracePeriod: false,
      graceTimeLeft: 0,
      markOnboardingComplete,
      resetOnboarding
    };
  }

  return {
    hasSeenOnboarding: !onboardingData?.shouldShowOnboarding,
    shouldShowOnboarding: onboardingData?.shouldShowOnboarding ?? true,
    isInGracePeriod: onboardingData?.isInGracePeriod ?? false,
    graceTimeLeft,
    markOnboardingComplete,
    resetOnboarding
  };
}