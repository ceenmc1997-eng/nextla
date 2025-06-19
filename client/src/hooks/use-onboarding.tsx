import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface OnboardingContextType {
  hasSeenOnboarding: boolean;
  markOnboardingComplete: () => void;
  resetOnboarding: () => void;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

const ONBOARDING_KEY = 'nextlevel_onboarding_completed';

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  useEffect(() => {
    // Verificar si el usuario ya completó el onboarding en esta sesión
    const completed = sessionStorage.getItem(ONBOARDING_KEY);
    setHasSeenOnboarding(!!completed);
  }, []);

  const markOnboardingComplete = () => {
    sessionStorage.setItem(ONBOARDING_KEY, 'true');
    setHasSeenOnboarding(true);
  };

  const resetOnboarding = () => {
    sessionStorage.removeItem(ONBOARDING_KEY);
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