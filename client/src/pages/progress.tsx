import { useAuth } from "@/hooks/use-auth";
import ProgressChart from "@/components/progress-chart";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { useLocation } from "wouter";

export default function Progress() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [currentPath] = useLocation();

  if (!user) {
    setLocation("/auth");
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-900 pb-24">
      <MobileHeader user={user} />

      {/* Content */}
      <div className="px-0 py-6">
        <ProgressChart userId={user.id} />
      </div>

      <BottomNavigation currentPath={currentPath} />
    </div>
  );
}