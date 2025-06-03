import React from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "./lib/protected-route";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/auth-page";
import Dashboard from "@/pages/dashboard";
import TrainerDashboard from "@/pages/trainer-dashboard";
import TrainerDashboardSimple from "@/pages/trainer-dashboard-simple";
import TrainerUsersPage from "@/pages/trainer-users";
import TrainerNutrition from "@/pages/trainer-nutrition";
import TrainerExercises from "@/pages/trainer-exercises";
import TrainerProgress from "@/pages/trainer-progress";
import ExtendedRegistration from "@/pages/extended-registration";
import Progress from "@/pages/progress";
import Nutrition from "@/pages/nutrition";
import Routines from "@/pages/routines";
import Exercises from "@/pages/exercises";
import CoachPage from "@/pages/coach";
import TrainerRoutines from "@/pages/trainer-routines";

import RoleRedirect from "@/components/role-redirect";
import { useEffect } from "react";

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />

      <ProtectedRoute path="/complete-registration" component={ExtendedRegistration} />

      <Route path="/">
        <RoleRedirect />
      </Route>

      <ProtectedRoute path="/user/dashboard" component={Dashboard} />
      <ProtectedRoute path="/user/progress" component={Progress} />
      <ProtectedRoute path="/user/nutrition" component={Nutrition} />
      <ProtectedRoute path="/user/routines" component={Routines} />
      <ProtectedRoute path="/user/exercises" component={Exercises} />
      <ProtectedRoute path="/user/coach" component={CoachPage} />

      <ProtectedRoute path="/trainer" component={TrainerDashboardSimple} />
      <ProtectedRoute path="/trainer/users" component={TrainerUsersPage} />
      <ProtectedRoute path="/trainer/nutrition-plans" component={TrainerNutrition} />
      <ProtectedRoute path="/trainer/nutrition" component={TrainerNutrition} />
      <ProtectedRoute path="/trainer/routines" component={TrainerRoutines} />
      <ProtectedRoute path="/trainer/exercises" component={TrainerExercises} />
      <ProtectedRoute path="/trainer/progress" component={TrainerProgress} />

      <Route component={NotFound} />
    </Switch>
  );
}

function ErrorBoundary({ children }: { children: React.ReactNode }) {
  const [hasError, setHasError] = React.useState(false);
  const [errorInfo, setErrorInfo] = React.useState<string>('');

  React.useEffect(() => {
    const handleError = (error: ErrorEvent) => {
      console.error('Global error:', error);
      setErrorInfo(`Error: ${error.message} at ${error.filename}:${error.lineno}`);
      // No establecer hasError aquí para errores menores
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event.reason);
      // Solo prevenir el error si no es crítico
      if (event.reason && typeof event.reason === 'object' && event.reason.status !== 500) {
        event.preventDefault();
      }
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
        <div className="text-center max-w-md mx-auto p-6">
          <h2 className="text-xl font-semibold mb-2">Algo salió mal</h2>
          <p className="text-gray-600 mb-4">Ha ocurrido un error inesperado</p>
          {errorInfo && (
            <div className="bg-red-50 border border-red-200 rounded p-3 mb-4 text-sm text-red-700">
              {errorInfo}
            </div>
          )}
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 mr-2"
          >
            Recargar página
          </button>
          <button 
            onClick={() => setHasError(false)} 
            className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
          >
            Continuar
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
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <ErrorBoundary>
            <Router />
          </ErrorBoundary>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;