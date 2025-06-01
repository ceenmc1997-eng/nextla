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
import TrainerUsersPage from "@/pages/trainer-users";
import TrainerRoutinesPage from "@/pages/trainer-routines";
import ExtendedRegistration from "@/pages/extended-registration";
import Progress from "@/pages/progress";
import Nutrition from "@/pages/nutrition";
import Routines from "@/pages/routines";
import Exercises from "@/pages/exercises";
import CoachPage from "@/pages/coach";

function Router() {
  return (
    <Switch>
      <ProtectedRoute path="/" component={Dashboard} />
      <ProtectedRoute path="/trainer" component={TrainerDashboard} />
      <ProtectedRoute path="/trainer/users" component={TrainerUsersPage} />
      <ProtectedRoute path="/trainer/routines" component={TrainerRoutinesPage} />
      <ProtectedRoute path="/nutrition" component={Nutrition} />
      <ProtectedRoute path="/routines" component={Routines} />
      <ProtectedRoute path="/exercises" component={Exercises} />
      <ProtectedRoute path="/coach" component={CoachPage} />
      <ProtectedRoute path="/complete-registration" component={ExtendedRegistration} />
      <ProtectedRoute path="/progress" component={Progress} />
      <Route path="/auth" component={AuthPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;