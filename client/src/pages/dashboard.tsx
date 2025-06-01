import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import DailyMotivation from "@/components/daily-motivation";
import TodaySchedule from "@/components/today-schedule";
import QuickStats from "@/components/quick-stats";
import ActiveWorkout from "@/components/active-workout";
import MyWorkouts from "@/components/my-workouts";
import ProgressChart from "@/components/progress-chart";
import NutritionPlan from "@/components/nutrition-plan";
import TrainerChat from "@/components/trainer-chat";
import ChatModal from "@/components/chat-modal";
import { useState, useEffect } from "react";

export default function Dashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [chatOpen, setChatOpen] = useState(false);
  const [activeWorkout, setActiveWorkout] = useState(false);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (!user.registroCompleto) {
    setLocation("/complete-registration");
    return null;
  }

  // Handle redirect for trainer
  useEffect(() => {
    if (user && user.rol === "entrenador") {
      setLocation("/trainer");
    }
  }, [user, setLocation]);

  return (
    <div className="min-h-screen bg-background">
      <MobileHeader user={user} />
      
      <main className="pb-20">
        <DailyMotivation user={user} onStartWorkout={() => setActiveWorkout(true)} />
        
        <TodaySchedule userId={user.id} onStartWorkout={() => setActiveWorkout(true)} />
        
        <QuickStats userId={user.id} />
        
        {activeWorkout && (
          <ActiveWorkout 
            onClose={() => setActiveWorkout(false)}
            onPause={() => {}}
          />
        )}
        
        <MyWorkouts userId={user.id} onStartWorkout={() => setActiveWorkout(true)} />
        
        <ProgressChart userId={user.id} />
        
        <NutritionPlan userId={user.id} />
        
        <TrainerChat 
          userId={user.id} 
          onOpenChat={() => setChatOpen(true)} 
        />
      </main>

      <BottomNavigation currentPath="/" />
      
      {chatOpen && (
        <ChatModal 
          userId={user.id}
          onClose={() => setChatOpen(false)}
        />
      )}
    </div>
  );
}
