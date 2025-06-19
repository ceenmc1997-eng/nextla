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
    
    // Iniciar el período de gracia de 30 segundos
    setTimeout(() => {
      setIsInGracePeriod(false);
    }, 30000); // 30 segundos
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