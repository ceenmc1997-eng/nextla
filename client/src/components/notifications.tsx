import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, X, Check, AlertCircle, Info, Calendar, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { apiRequest } from "@/lib/queryClient";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

interface Notificacion {
  id: number;
  usuarioId: number;
  tipo: string;
  titulo: string;
  mensaje: string;
  leida: boolean;
  accionUrl?: string;
  metadata?: any;
  createdAt: Date;
}

const getNotificationIcon = (tipo: string) => {
  switch (tipo) {
    case "asignacion_dieta":
    case "asignacion_rutina":
      return <Calendar className="h-5 w-5 text-blue-500" />;
    case "mensaje_entrenador":
      return <MessageSquare className="h-5 w-5 text-green-500" />;
    case "recordatorio":
      return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    case "progreso":
      return <Info className="h-5 w-5 text-purple-500" />;
    default:
      return <Bell className="h-5 w-5 text-gray-500" />;
  }
};

const getNotificationColor = (tipo: string) => {
  switch (tipo) {
    case "asignacion_dieta":
    case "asignacion_rutina":
      return "bg-blue-50 border-blue-200";
    case "mensaje_entrenador":
      return "bg-green-50 border-green-200";
    case "recordatorio":
      return "bg-yellow-50 border-yellow-200";
    case "progreso":
      return "bg-purple-50 border-purple-200";
    default:
      return "bg-gray-50 border-gray-200";
  }
};

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();

  // Obtener notificaciones
  const { data: notificaciones = [], isLoading } = useQuery<Notificacion[]>({
    queryKey: ["/api/notificaciones"],
    refetchInterval: 30000, // Refrescar cada 30 segundos
  });

  // Obtener conteo de no leídas
  const { data: countData } = useQuery<{ count: number }>({
    queryKey: ["/api/notificaciones/count"],
    refetchInterval: 30000,
  });

  // Marcar como leída
  const marcarLeidaMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/notificaciones/${id}/leida`, {
      method: "PATCH",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notificaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notificaciones/count"] });
    },
  });

  // Eliminar notificación
  const eliminarMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/notificaciones/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notificaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notificaciones/count"] });
    },
  });

  const notificacionesNoLeidas = countData?.count || 0;
  const notificacionesRecientes = notificaciones.slice(0, 10); // Mostrar solo las 10 más recientes

  const handleMarcarLeida = (id: number) => {
    marcarLeidaMutation.mutate(id);
  };

  const handleEliminar = (id: number) => {
    eliminarMutation.mutate(id);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative">
          <Bell className="h-5 w-5" />
          {notificacionesNoLeidas > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
            >
              {notificacionesNoLeidas > 9 ? "9+" : notificacionesNoLeidas}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 shadow-lg z-50" align="end" sideOffset={8}>
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center justify-between">
              Notificaciones
              {notificacionesNoLeidas > 0 && (
                <Badge variant="secondary">{notificacionesNoLeidas} nuevas</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 text-center text-gray-500">
                Cargando notificaciones...
              </div>
            ) : notificacionesRecientes.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                No tienes notificaciones
              </div>
            ) : (
              <ScrollArea className="h-80">
                <div className="space-y-1">
                  {notificacionesRecientes.map((notificacion) => (
                    <div
                      key={notificacion.id}
                      className={`p-3 border-b last:border-b-0 ${
                        !notificacion.leida
                          ? getNotificationColor(notificacion.tipo)
                          : "bg-white"
                      } hover:bg-gray-50 transition-colors`}
                    >
                      <div className="flex items-start space-x-3">
                        <div className="flex-shrink-0 mt-1">
                          {getNotificationIcon(notificacion.tipo)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className={`text-sm font-medium ${
                                !notificacion.leida ? "text-gray-900" : "text-gray-700"
                              }`}>
                                {notificacion.titulo}
                              </h4>
                              <p className="text-sm text-gray-600 mt-1">
                                {notificacion.mensaje}
                              </p>
                              <p className="text-xs text-gray-400 mt-2">
                                {formatDistanceToNow(new Date(notificacion.createdAt), {
                                  addSuffix: true,
                                  locale: es,
                                })}
                              </p>
                            </div>
                            <div className="flex items-center space-x-1 ml-2">
                              {!notificacion.leida && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleMarcarLeida(notificacion.id)}
                                  className="h-6 w-6 p-0"
                                >
                                  <Check className="h-3 w-3" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEliminar(notificacion.id)}
                                className="h-6 w-6 p-0"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  );
}

export function NotificationList() {
  const queryClient = useQueryClient();

  // Obtener todas las notificaciones
  const [notifications, setNotifications] = useState<Notificacion[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // Obtener todas las notificaciones
  const { data: notificaciones = [], isLoading } = useQuery<Notificacion[]>({
    queryKey: ["/api/notificaciones"],
    onSuccess: (data) => {
      setNotifications(data);
      setUnreadCount(data.filter(notif => !notif.leida).length);
    }
  });

  // Marcar como leída
  const marcarLeidaMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/notificaciones/${id}/leida`, {
      method: "PATCH",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notificaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notificaciones/count"] });
    },
  });

  // Eliminar notificación
  const eliminarMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/notificaciones/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notificaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notificaciones/count"] });
    },
  });

  const markAsRead = async (id: number) => {
    try {
      const response = await fetch(`/api/notificaciones/${id}/leida`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setNotifications(prev => 
          prev.map(notif => 
            notif.id === id ? { ...notif, leida: true } : notif
          )
        );

        // Actualizar contador
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const deleteNotification = async (id: number) => {
    try {
      const response = await fetch(`/api/notificaciones/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const notificationToDelete = notifications.find(n => n.id === id);
        setNotifications(prev => prev.filter(notif => notif.id !== id));

        // Actualizar contador si la notificación no estaba leída
        if (notificationToDelete && !notificationToDelete.leida) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const handleMarcarLeida = (id: number) => {
    markAsRead(id);
  };

  const handleEliminar = (id: number) => {
    deleteNotification(id);
  };

  if (isLoading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Cargando notificaciones...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-900">Notificaciones</h2>

      {notificaciones.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No tienes notificaciones
            </h3>
            <p className="text-gray-500">
              Cuando tengas nuevas notificaciones aparecerán aquí
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notificaciones.map((notificacion) => (
            <Card
              key={notificacion.id}
              className={`${
                !notificacion.leida
                  ? getNotificationColor(notificacion.tipo)
                  : "bg-white"
              } transition-all duration-200`}
            >
              <CardContent className="p-4">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notificacion.tipo)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className={`text-lg font-medium ${
                          !notificacion.leida ? "text-gray-900" : "text-gray-700"
                        }`}>
                          {notificacion.titulo}
                        </h3>
                        <p className="text-gray-600 mt-1">
                          {notificacion.mensaje}
                        </p>
                        <p className="text-sm text-gray-400 mt-3">
                          {formatDistanceToNow(new Date(notificacion.createdAt), {
                            addSuffix: true,
                            locale: es,
                          })}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        {!notificacion.leida && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleMarcarLeida(notificacion.id)}
                          >
                            <Check className="h-4 w-4 mr-1" />
                            Marcar como leída
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEliminar(notificacion.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}