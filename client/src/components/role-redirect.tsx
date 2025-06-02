import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useEffect } from "react";

function RoleRedirect({ user }: RoleRedirectProps) {
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!user) {
      setLocation("/auth");
      return;
    }

    // Redireccionar según el rol
    if (user.rol === "entrenador") {
      setLocation("/trainer");
    } else {
      setLocation("/dashboard");
    }
  }, [user, setLocation]);

  return null;
}

export { RoleRedirect };
export default RoleRedirect;