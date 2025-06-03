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
import TrainerCreateDiet from "@/pages/trainer-create-diet";
import TrainerRoutines from "@/pages/trainer-routines";
import TrainerExercises from "@/pages/trainer-exercises";
import TrainerProgress from "@/pages/trainer-progress";
import ExtendedRegistration from "@/pages/extended-registration";
import Progress from "@/pages/progress";
import Nutrition from "@/pages/nutrition";
import Routines from "@/pages/routines";
import Exercises from "@/pages/exercises";
import CoachPage from "@/pages/coach";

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
      <ProtectedRoute path="/trainer/nutrition/create" component={TrainerCreateDiet} />
      <ProtectedRoute path="/trainer/routines" component={TrainerRoutines} />
      <ProtectedRoute path="/trainer/exercises" component={TrainerExercises} />
      <ProtectedRoute path="/trainer/progress" component={TrainerProgress} />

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