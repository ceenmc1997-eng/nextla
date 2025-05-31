import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Plus, MessageCircle, TrendingUp, Calendar, Award } from "lucide-react";

export default function TrainerDashboard() {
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

  const { data: usuarios, isLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user
  });

  return (
    <div className="min-h-screen bg-background">
      <MobileHeader user={user} />
      
      <main className="pb-20">
        {/* Panel de bienvenida */}
        <section className="px-4 py-4">
          <div className="bg-gradient-to-r from-primary/90 to-secondary/90 rounded-2xl p-6 text-white relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-xl font-bold mb-2">¡Hola, {user.nombre}!</h2>
              <p className="text-sm opacity-90 mb-4">Panel de entrenador personal</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                    <Award className="text-yellow-300 text-lg" />
                  </div>
                  <div>
                    <p className="text-sm opacity-90">Clientes activos</p>
                    <p className="text-lg font-bold">{usuarios?.length || 0}</p>
                  </div>
                </div>
                <Button 
                  className="bg-white bg-opacity-20 text-white border-white border-opacity-30"
                  variant="outline"
                >
                  Ver estadísticas
                </Button>
              </div>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
              <Users className="w-full h-full" />
            </div>
          </div>
        </section>

        {/* Acciones rápidas */}
        <section className="px-4 py-2">
          <h3 className="text-lg font-bold text-foreground mb-4">Acciones Rápidas</h3>
          <div className="grid grid-cols-2 gap-4">
            <Card className="hover-lift cursor-pointer">
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Plus className="w-6 h-6 text-primary" />
                </div>
                <h4 className="font-semibold text-sm mb-1">Crear Rutina</h4>
                <p className="text-xs text-muted-foreground">Nueva rutina personalizada</p>
              </CardContent>
            </Card>

            <Card className="hover-lift cursor-pointer">
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Plus className="w-6 h-6 text-accent" />
                </div>
                <h4 className="font-semibold text-sm mb-1">Crear Dieta</h4>
                <p className="text-xs text-muted-foreground">Plan nutricional</p>
              </CardContent>
            </Card>

            <Card className="hover-lift cursor-pointer">
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <MessageCircle className="w-6 h-6 text-secondary" />
                </div>
                <h4 className="font-semibold text-sm mb-1">Mensajes</h4>
                <p className="text-xs text-muted-foreground">Chat con clientes</p>
              </CardContent>
            </Card>

            <Card className="hover-lift cursor-pointer">
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Calendar className="w-6 h-6 text-orange-600" />
                </div>
                <h4 className="font-semibold text-sm mb-1">Calendario</h4>
                <p className="text-xs text-muted-foreground">Programar citas</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Clientes recientes */}
        <section className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-foreground">Mis Clientes</h3>
            <Button variant="ghost" size="sm" className="text-primary">
              Ver todos
            </Button>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-muted rounded-full skeleton"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-muted rounded skeleton mb-2"></div>
                        <div className="h-3 bg-muted rounded skeleton w-1/2"></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : usuarios && usuarios.length > 0 ? (
            <div className="space-y-3">
              {usuarios.slice(0, 5).map((cliente: any) => (
                <Card key={cliente.id} className="hover-lift cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-full flex items-center justify-center">
                          <span className="text-sm font-bold text-primary">
                            {cliente.nombre.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground">{cliente.nombre}</h4>
                          <p className="text-sm text-muted-foreground">{cliente.email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={cliente.registroCompleto ? "default" : "secondary"}>
                          {cliente.registroCompleto ? "Activo" : "Pendiente"}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {cliente.objetivo || "Sin objetivo"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h4 className="font-semibold mb-2">No tienes clientes aún</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Los usuarios que se registren aparecerán aquí
                </p>
                <Button className="gradient-primary text-white">
                  Invitar clientes
                </Button>
              </CardContent>
            </Card>
          )}
        </section>

        {/* Estadísticas rápidas */}
        <section className="px-4 py-4">
          <h3 className="text-lg font-bold text-foreground mb-4">Estadísticas</h3>
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-primary" />
                  </div>
                  <span className="text-xs text-accent font-medium">+15%</span>
                </div>
                <h4 className="text-sm text-muted-foreground mb-1">Rutinas creadas</h4>
                <p className="text-xl font-bold text-foreground">24</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 text-secondary" />
                  </div>
                  <span className="text-xs text-accent font-medium">+8</span>
                </div>
                <h4 className="text-sm text-muted-foreground mb-1">Mensajes hoy</h4>
                <p className="text-xl font-bold text-foreground">32</p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <BottomNavigation currentPath="/trainer" />
    </div>
  );
}
