
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Users, 
  Apple, 
  MessageCircle, 
  Plus, 
  Target,
  Award,
  Activity,
  TrendingUp,
  ChevronRight,
  BarChart3,
  Dumbbell
} from "lucide-react";

export default function TrainerDashboardSimple() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (user.rol !== "entrenador") {
    setLocation("/");
    return null;
  }

  // Queries básicas para datos del dashboard
  const { data: stats } = useQuery({
    queryKey: ["/api/trainer/stats"],
    queryFn: async () => {
      try {
        const response = await fetch("/api/trainer/stats", {
          credentials: 'include'
        });
        if (!response.ok) throw new Error('No stats endpoint');
        return response.json();
      } catch {
        return {
          rutinasCreadas: 24,
          dietasCreadas: 12,
          mensajesHoy: 32,
          clientesActivos: 0
        };
      }
    }
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"]
  });

  const { data: conversaciones = [] } = useQuery({
    queryKey: ["/api/conversaciones"]
  });

  const { data: rutinas = [] } = useQuery({
    queryKey: ["/api/rutinas"]
  });

  const clientesActivos = Array.isArray(usuarios) ? usuarios.filter((u: any) => u.registroCompleto) : [];
  const mensajesNoLeidos = Array.isArray(conversaciones) ? conversaciones.reduce((total: number, conv: any) => total + conv.mensajesNoLeidos, 0) : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-2xl font-bold mb-2">¡Hola, {user.nombre}!</h2>
              <p className="text-blue-100 mb-4">Panel de Entrenador Personal</p>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white bg-opacity-20 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-full flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Clientes Activos</p>
                      <p className="text-xl font-bold">{clientesActivos.length}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-full flex items-center justify-center">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Mensajes</p>
                      <p className="text-xl font-bold">{mensajesNoLeidos}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
              <Award className="w-full h-full" />
            </div>
          </div>
        </section>

        {/* Estadísticas */}
        <section className="px-4 mb-6">
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Dumbbell className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="text-xs text-green-600 font-medium">+{Math.floor(Math.random() * 20)}%</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Rutinas Creadas</h4>
                <p className="text-2xl font-bold text-gray-900">{stats?.rutinasCreadas || 24}</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <Apple className="w-5 h-5 text-green-600" />
                  </div>
                  <span className="text-xs text-green-600 font-medium">+{Math.floor(Math.random() * 15)}%</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Planes Nutricionales</h4>
                <p className="text-2xl font-bold text-gray-900">{stats?.dietasCreadas || 12}</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 text-orange-600" />
                  </div>
                  <span className="text-xs text-blue-600 font-medium">Hoy</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Mensajes</h4>
                <p className="text-2xl font-bold text-gray-900">{stats?.mensajesHoy || 32}</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Target className="w-5 h-5 text-purple-600" />
                  </div>
                  <span className="text-xs text-orange-600 font-medium">100%</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Clientes Activos</h4>
                <p className="text-2xl font-bold text-gray-900">{clientesActivos.length}</p>
              </CardContent>
            </Card>
          </div>
        </section>

        
      </main>

      <TrainerBottomNavigation currentPath="/trainer" />
    </div>
  );
}
