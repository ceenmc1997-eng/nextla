import React from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { OnboardingProvider } from "@/hooks/use-onboarding";
import { ProtectedRoute } from "./lib/protected-route";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/auth-page";
import OnboardingPage from "@/pages/onboarding";
import Dashboard from "@/pages/dashboard";
import TrainerDashboard from "@/pages/trainer-dashboard";
import TrainerDashboardSimple from "@/pages/trainer-dashboard-simple";
import TrainerUsersPage from "@/pages/trainer-users";
import ClientProfilePage from "@/pages/client-profile";
import UserPricingPage from "@/pages/user-pricing";
import StandalonePricingPage from "@/pages/standalone-pricing";
import TrainerNutrition from "@/pages/trainer-nutrition";
import TrainerProgress from "@/pages/trainer-progress";
import TrainerRoutines from "@/pages/trainer-routines";
import ExtendedRegistration from "@/pages/extended-registration";
import Progress from "@/pages/progress";
import Nutrition from "@/pages/nutrition";
import CoachPage from "@/pages/coach";
import UserAssignments from "./pages/user-assignments";
import PaymentPage from "@/pages/payment-page";
import PaymentTest from "@/pages/payment-test";
import PaymentSuccess from "@/pages/payment-success";
import PaymentError from "@/pages/payment-error";

import RoleRedirect from "@/components/role-redirect";
import { useEffect } from "react";
import { useOnboarding } from "@/hooks/use-onboarding";
import { useLocation } from "wouter";

function Router() {
  return (
    <Switch>
      <Route path="/onboarding" component={OnboardingPage} />
      <Route path="/auth" component={AuthPage} />

      <ProtectedRoute path="/complete-registration" component={ExtendedRegistration} />
      <ProtectedRoute path="/pagar-membresia" component={PaymentPage} />
      <ProtectedRoute path="/test-payments" component={PaymentTest} />

      <Route path="/">
        <OnboardingPage />
      </Route>

      <ProtectedRoute path="/user/dashboard" component={Dashboard} />
      <ProtectedRoute path="/user/progress" component={Progress} />
      <ProtectedRoute path="/user/nutrition" component={Nutrition} />
      <ProtectedRoute path="/user/coach" component={CoachPage} />
      <ProtectedRoute path="/user/assignments" component={UserAssignments} />
      <ProtectedRoute path="/assignments" component={UserAssignments} />

      <ProtectedRoute path="/trainer" component={TrainerDashboardSimple} />
      <ProtectedRoute path="/trainer/dashboard" component={TrainerDashboardSimple} />
      <ProtectedRoute path="/trainer/users" component={TrainerUsersPage} />
      <ProtectedRoute path="/trainer/users/:userId/pricing" component={UserPricingPage} />
      <Route path="/pricing/:userId" component={StandalonePricingPage} />
      <ProtectedRoute path="/trainer/client/:userId" component={ClientProfilePage} />
      <ProtectedRoute path="/trainer/nutrition-plans" component={TrainerNutrition} />
      <ProtectedRoute path="/trainer/nutrition" component={TrainerNutrition} />
      <ProtectedRoute path="/trainer/progress" component={TrainerProgress} />
      <ProtectedRoute path="/trainer/routines" component={TrainerRoutines} />
      
      <ProtectedRoute path="/client/dashboard" component={Dashboard} />
      <ProtectedRoute path="/client/progress" component={Progress} />
      <ProtectedRoute path="/client/nutrition" component={Nutrition} />
      <ProtectedRoute path="/client/coach" component={CoachPage} />
      <ProtectedRoute path="/client/assignments" component={UserAssignments} />

      <ProtectedRoute path="/payment" component={PaymentPage} />
      <ProtectedRoute path="/payment-success" component={PaymentSuccess} />
      <ProtectedRoute path="/payment-error" component={PaymentError} />

      <Route component={NotFound} />
    </Switch>
  );
}

function ErrorBoundary({ children }: { children: React.ReactNode }) {
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    const handleError = (error: ErrorEvent) => {
      console.error('Global error:', error);
      setHasError(true);
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event.reason);
      event.preventDefault();
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  if (hasError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Algo salió mal</h2>
          <p className="text-gray-600 mb-4">Ha ocurrido un error inesperado</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Recargar página
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function App() {
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event.reason);
      event.preventDefault();
    };

    const handleError = (event: ErrorEvent) => {
      console.error('Global error:', event.error);
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <OnboardingProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <ErrorBoundary>
              <Router />
            </ErrorBoundary>
          </TooltipProvider>
        </AuthProvider>
      </OnboardingProvider>
    </QueryClientProvider>
  );
}

export default App;