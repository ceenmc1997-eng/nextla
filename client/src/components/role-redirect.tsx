import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useEffect } from "react";

export function RoleRedirect() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading) {
      if (user) {
        if (!user.registroCompleto) {
          setLocation("/complete-registration");
        } else if (user.rol === "entrenador") {
          setLocation("/trainer");
        } else {
          setLocation("/user/dashboard");
        }
      } else {
        setLocation("/auth");
      }
    }
  }, [user, isLoading, setLocation]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>
  );
}