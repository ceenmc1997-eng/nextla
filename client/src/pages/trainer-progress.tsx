import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import ProgressChart from "@/components/progress-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Users, 
  Search,
  TrendingUp,
  TrendingDown,
  Target,
  Calendar,
  Weight,
  Activity,
  User,
  Eye,
  Mail,
  Phone,
  Award,
  Timer,
  Zap,
  X
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import type { User as Usuario } from "../../../shared/schema";

export default function TrainerProgress() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<Usuario | null>(null);
  const [showProgressDialog, setShowProgressDialog] = useState(false);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Obtener usuarios reales de la base de datos
  const { data: usuarios = [], isLoading: loadingUsuarios } = useQuery<Usuario[]>({
    queryKey: ["/api/usuarios"],
    enabled: !!user,
    refetchInterval: false,
    staleTime: 300000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });

  const usuariosClientes = usuarios.filter((u: Usuario) => 
    u.rol === "usuario" && u.registroCompleto
  );

  const filteredUsuarios = usuariosClientes.filter((usuario: Usuario) => {
    if (!searchQuery) return true;
    
    const searchLower = searchQuery.toLowerCase();
    return (
      usuario.nombre?.toLowerCase().includes(searchLower) ||
      usuario.email?.toLowerCase().includes(searchLower) ||
      usuario.objetivo?.toLowerCase().includes(searchLower)
    );
  });

  const handleViewProgress = (usuario: Usuario) => {
    setSelectedUser(usuario);
    setShowProgressDialog(true);
  };

  const getObjetivoColor = (objetivo: string) => {
    switch (objetivo) {
      case 'perdida_peso': return 'bg-red-100 text-red-700';
      case 'ganancia_muscular': return 'bg-green-100 text-green-700'; 
      case 'mantenimiento': return 'bg-blue-100 text-blue-700';
      case 'tonificacion': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getObjetivoIcon = (objetivo: string) => {
    switch (objetivo) {
      case 'perdida_peso': return <TrendingDown className="w-3 h-3" />;
      case 'ganancia_muscular': return <TrendingUp className="w-3 h-3" />;
      case 'mantenimiento': return <Target className="w-3 h-3" />;
      case 'tonificacion': return <Activity className="w-3 h-3" />;
      default: return <Target className="w-3 h-3" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader />
      
      <main className="pb-20 pt-16">
        {/* Header */}
        <section className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-white/20 rounded-lg">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Progreso de Clientes</h1>
              <p className="text-blue-100 text-sm">
                Monitorea el progreso de tus {filteredUsuarios.length} clientes
              </p>
            </div>
          </div>

          {/* Barra de búsqueda */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/70 w-4 h-4" />
            <Input
              placeholder="Buscar por nombre, email u objetivo..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/20 border-white/30 text-white placeholder-white/70 focus:bg-white/30"
            />
          </div>
        </section>

        {/* Lista de usuarios */}
        <section className="p-4">
          {loadingUsuarios ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-gray-600">Cargando clientes...</p>
            </div>
          ) : filteredUsuarios.length > 0 ? (
            <div className="space-y-3">
              {filteredUsuarios.map((usuario: Usuario) => (
                <Card key={usuario.id} className="bg-white shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <Avatar className="w-12 h-12 flex-shrink-0">
                        <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold">
                          {usuario.nombre?.charAt(0)?.toUpperCase() || '?'}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold text-gray-900 truncate text-sm">{usuario.nombre}</h4>
                            <p className="text-xs text-gray-500 truncate flex items-center">
                              <Mail className="w-3 h-3 mr-1 flex-shrink-0" />
                              {usuario.email}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
                            <Badge className={`text-xs ${getObjetivoColor(usuario.objetivo || '')}`}>
                              {getObjetivoIcon(usuario.objetivo || '')}
                              <span className="ml-1 capitalize">{usuario.objetivo?.replace('_', ' ')}</span>
                            </Badge>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs text-gray-600 mb-3">
                          <div className="flex items-center space-x-1">
                            <Weight className="w-3 h-3 flex-shrink-0" />
                            <span>{usuario.peso}kg</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Activity className="w-3 h-3 flex-shrink-0" />
                            <span>Días activos: {usuario.rachaDiasActivos || 0}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">
                              {formatDistanceToNow(new Date(usuario.createdAt), { 
                                addSuffix: true, 
                                locale: es 
                              })}
                            </span>
                          </div>
                        </div>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewProgress(usuario)}
                          className="w-full text-xs h-8"
                        >
                          <Eye className="w-3 h-3 mr-1" />
                          Ver Progreso Detallado
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="bg-white shadow-sm">
              <CardContent className="p-8 text-center">
                <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {searchQuery ? "No se encontraron clientes" : "No hay clientes registrados"}
                </h3>
                <p className="text-gray-500">
                  {searchQuery 
                    ? "Intenta ajustar los filtros de búsqueda"
                    : "Los clientes aparecerán aquí una vez que se registren"
                  }
                </p>
              </CardContent>
            </Card>
          )}
        </section>
      </main>

      {/* Modal de Progreso Detallado */}
      <Dialog open={showProgressDialog} onOpenChange={setShowProgressDialog}>
        <DialogContent className="w-screen h-screen max-w-none max-h-none m-0 p-0 rounded-none border-0 bg-gray-50 overflow-y-auto">
          <DialogHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-3 border-b border-blue-500/30 sticky top-0 z-30 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-white/20 text-white font-semibold text-sm">
                    {selectedUser?.nombre?.charAt(0)?.toUpperCase() || '?'}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-sm font-semibold text-white leading-tight text-left">
                    {selectedUser?.nombre}
                  </DialogTitle>
                  <DialogDescription className="text-blue-100 text-xs leading-tight text-left">
                    Análisis de progreso
                  </DialogDescription>
                </div>
              </div>

              <button
                onClick={() => setShowProgressDialog(false)}
                className="w-6 h-6 bg-white/15 hover:bg-white/25 rounded-full flex items-center justify-center transition-colors"
              >
                <X className="w-3 h-3 text-white" />
              </button>
            </div>
          </DialogHeader>

          {selectedUser && (
            <div className="p-4 pb-20">
              <ProgressChart userId={selectedUser.id} />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <TrainerBottomNavigation />
    </div>
  );
}