
import { Switch, Route } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { AuthProvider } from "@/hooks/use-auth";
import { Toaster } from "@/components/ui/toaster";
import { ErrorBoundary } from "@/components/error-boundary";
import AuthPage from "@/pages/auth-page";
import Dashboard from "@/pages/dashboard";
import ProgressPage from "@/pages/progress";
import NutritionPage from "@/pages/nutrition";
import ExtendedRegistration from "@/pages/extended-registration";
import TrainerDashboard from "@/pages/trainer-dashboard";
import NotFound from "@/pages/not-found";
import ProtectedRoute from "@/lib/protected-route";

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <div className="min-h-screen bg-background">
            <Switch>
              <Route path="/auth" component={AuthPage} />
              <Route path="/complete-registration">
                <ProtectedRoute>
                  <ExtendedRegistration />
                </ProtectedRoute>
              </Route>
              <Route path="/trainer">
                <ProtectedRoute requiredRole="entrenador">
                  <TrainerDashboard />
                </ProtectedRoute>
              </Route>
              <Route path="/progress">
                <ProtectedRoute>
                  <ProgressPage />
                </ProtectedRoute>
              </Route>
              <Route path="/nutrition">
                <ProtectedRoute>
                  <NutritionPage />
                </ProtectedRoute>
              </Route>
              <Route path="/">
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              </Route>
              <Route component={NotFound} />
            </Switch>
          </div>
          <Toaster />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
