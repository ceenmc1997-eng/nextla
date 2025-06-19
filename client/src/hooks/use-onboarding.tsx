import { useState, useEffect } from 'react';

const ONBOARDING_KEY = 'fitness_onboarding_completed';
const GRACE_KEY = 'fitness_onboarding_grace_end';

export function useOnboarding() {
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [isInGracePeriod, setIsInGracePeriod] = useState(false);
  const [graceTimeLeft, setGraceTimeLeft] = useState(0);

  useEffect(() => {
    // Verificar si el onboarding ya fue completado
    const completed = localStorage.getItem(ONBOARDING_KEY) === 'true';
    const graceEndStr = localStorage.getItem(GRACE_KEY);
    
    if (completed) {
      setHasSeenOnboarding(true);
      setIsInGracePeriod(false);
      return;
    }

    if (graceEndStr) {
      const graceEnd = new Date(graceEndStr).getTime();
      const now = Date.now();
      
      if (now < graceEnd) {
        // Está en período de gracia
        setIsInGracePeriod(true);
        setHasSeenOnboarding(true);
        
        const timeLeft = Math.max(0, Math.floor((graceEnd - now) / 1000));
        setGraceTimeLeft(timeLeft);

        // Timer para actualizar el tiempo restante
        const timer = setInterval(() => {
          const newTimeLeft = Math.max(0, Math.floor((graceEnd - Date.now()) / 1000));
          setGraceTimeLeft(newTimeLeft);
          
          if (newTimeLeft === 0) {
            setIsInGracePeriod(false);
            setHasSeenOnboarding(false);
            localStorage.removeItem(GRACE_KEY);
            clearInterval(timer);
          }
        }, 1000);

        return () => clearInterval(timer);
      } else {
        // El período de gracia expiró
        localStorage.removeItem(GRACE_KEY);
        setIsInGracePeriod(false);
        setHasSeenOnboarding(false);
      }
    }
  }, []);

  const markOnboardingComplete = () => {
    // Iniciar período de gracia de 15 segundos
    const graceEnd = new Date(Date.now() + 15000);
    localStorage.setItem(GRACE_KEY, graceEnd.toISOString());
    setIsInGracePeriod(true);
    setHasSeenOnboarding(true);
    setGraceTimeLeft(15);
  };

  const completeOnboarding = () => {
    // Marcar como completado permanentemente
    localStorage.setItem(ONBOARDING_KEY, 'true');
    localStorage.removeItem(GRACE_KEY);
    setHasSeenOnboarding(true);
    setIsInGracePeriod(false);
  };

  const resetOnboarding = () => {
    // Limpiar todo el estado del onboarding
    localStorage.removeItem(ONBOARDING_KEY);
    localStorage.removeItem(GRACE_KEY);
    setHasSeenOnboarding(false);
    setIsInGracePeriod(false);
    setGraceTimeLeft(0);
  };

  return {
    hasSeenOnboarding,
    shouldShowOnboarding: !hasSeenOnboarding && !isInGracePeriod,
    isInGracePeriod,
    graceTimeLeft,
    markOnboardingComplete,
    completeOnboarding,
    resetOnboarding
  };
}