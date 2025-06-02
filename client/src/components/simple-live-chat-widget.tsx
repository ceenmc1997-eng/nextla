import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, Users, Send, Search } from "lucide-react";

export default function SimpleLiveChatWidget() {
  const [searchQuery, setSearchQuery] = useState("");

  // Datos mock para mostrar la funcionalidad
  const conversaciones = [
    {
      conversacionId: "1000-999",
      usuario: {
        id: 1000,
        nombre: "Usuario Prueba",
        email: "cmojarro.enrique@icloud.com"
      },
      ultimoMensaje: "Hola, necesito ayuda con mi rutina",
      fechaUltimoMensaje: new Date(),
      mensajesNoLeidos: 2
    }
  ];

  console.log("SimpleLiveChatWidget - Rendering");

  return (
    <Card className="w-full">
      <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">Chat con Clientes</CardTitle>
            <p className="text-blue-100 text-xs">En línea</p>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="bg-white bg-opacity-20 text-white border-0">
              {conversaciones.length} conversaciones
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        {/* Búsqueda */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Buscar conversaciones..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-8 text-sm"
          />
        </div>

        {/* Lista de conversaciones */}
        <ScrollArea className="h-48">
          {conversaciones.length === 0 ? (
            <div className="text-center py-6">
              <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">No hay conversaciones</p>
            </div>
          ) : (
            <div className="space-y-2">
              {conversaciones.map((conversacion) => {
                const hasUnread = conversacion.mensajesNoLeidos > 0;

                return (
                  <div
                    key={conversacion.conversacionId}
                    className={`p-3 rounded-lg cursor-pointer transition-all hover:bg-gray-50 border ${
                      hasUnread ? "bg-blue-50 border-blue-200" : "bg-white border-gray-200"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-blue-100 text-blue-600 text-xs">
                          {conversacion.usuario?.nombre?.charAt(0)?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-gray-900 truncate text-sm">
                            {conversacion.usuario?.nombre || "Usuario"}
                          </h4>
                          {hasUnread && (
                            <Badge variant="destructive" className="text-xs h-5 px-2">
                              {conversacion.mensajesNoLeidos}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 truncate">
                          {conversacion.ultimoMensaje || "Sin mensajes"}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          hace unos minutos
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Botón para ir al chat completo */}
        <div className="mt-4 pt-3 border-t border-gray-200">
          <Button 
            variant="outline" 
            className="w-full text-sm"
            onClick={() => window.location.href = '/trainer-chat'}
          >
            <MessageCircle className="w-4 h-4 mr-2" />
            Abrir Chat Completo
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}