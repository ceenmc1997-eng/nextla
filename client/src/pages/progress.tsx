
import { useAuth } from "@/hooks/use-auth";
import ProgressChart from "@/components/progress-chart";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

export default function Progress() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) {
    setLocation("/auth");
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 pb-20">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="flex items-center justify-between p-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/dashboard")}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver
          </Button>
          <h1 className="text-lg font-bold text-foreground">Mi Progreso</h1>
          <div className="w-16"></div>
        </div>
      </div>

      {/* Content */}
      <div className="px-0 pt-4">
        <ProgressChart userId={user.id} />
      </div>
    </div>
  );
}
