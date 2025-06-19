import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface OnboardingContextType {
  hasSeenOnboarding: boolean;
  markOnboardingComplete: () => void;
  resetOnboarding: () => void;
  isInGracePeriod: boolean;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [isInGracePeriod, setIsInGracePeriod] = useState(false);

  const markOnboardingComplete = () => {
    setHasSeenOnboarding(true);
    setIsInGracePeriod(true);
    
    // Iniciar el período de gracia de 25 segundos
    setTimeout(() => {
      setIsInGracePeriod(false);
      // Solo resetear si no hay usuario autenticado
      const checkAuth = async () => {
        try {
          const response = await fetch('/api/user');
          if (!response.ok) {
            setHasSeenOnboarding(false);
          }
        } catch (error) {
          setHasSeenOnboarding(false);
        }
      };
      checkAuth();
    }, 25000); // 25 segundos
  };

  const resetOnboarding = () => {
    setHasSeenOnboarding(false);
    setIsInGracePeriod(false);
  };

  return (
    <OnboardingContext.Provider value={{
      hasSeenOnboarding,
      markOnboardingComplete,
      resetOnboarding,
      isInGracePeriod
    }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return context;
}