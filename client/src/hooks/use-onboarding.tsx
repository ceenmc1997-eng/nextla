import { createContext, useContext, useState, ReactNode } from 'react';

interface OnboardingContextType {
  hasSeenOnboarding: boolean;
  markOnboardingComplete: () => void;
  resetOnboarding: () => void;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  // El onboarding siempre inicia como no visto
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  const markOnboardingComplete = () => {
    setHasSeenOnboarding(true);
  };

  const resetOnboarding = () => {
    setHasSeenOnboarding(false);
  };

  return (
    <OnboardingContext.Provider value={{
      hasSeenOnboarding,
      markOnboardingComplete,
      resetOnboarding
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