import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import ProgressChart from "@/components/progress-chart";

export default function Progress() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) {
    setLocation("/auth");
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader title="Mi Progreso" />
      
      <div className="pt-16 pb-20 px-4">
        <ProgressChart userId={user.id} />
      </div>

      <BottomNavigation />
    </div>
  );
}