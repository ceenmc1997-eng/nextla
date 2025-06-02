import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useWebSocket } from "@/hooks/use-websocket";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import TrainerChat from "@/components/trainer-chat";
import { 
  ArrowLeft, 
  Send, 
  Paperclip, 
  Smile, 
  Check, 
  CheckCheck,
  Download,
  X,
  Shield,
  Mic,
  MicOff,
  Play,
  Pause,
  StopCircle,
  MessageCircle,
  Plus
} from "lucide-react";
import { formatDistanceToNow, format, isToday, isYesterday } from "date-fns";
import { es } from "date-fns/locale";
import { apiRequest } from "@/lib/queryClient";
import EnhancedChatModal from "@/components/enhanced-chat-modal";

interface Mensaje {
  id: number;
  conversacionId: string;
  remitenteId: number;
  destinatarioId: number;
  mensaje?: string;
  tipo: string;
  archivoUrl?: string;
  nombreArchivo?: string;
  tamañoArchivo?: number;
  fechaEnvio: string;
  leido: boolean;
}

interface Conversacion {
  id: string;
  usuario?: {
    id: number;
    nombre: string;
    apellido: string;
    email: string;
  };
  ultimoMensaje: string;
  tipo: string;
  fechaUltimoMensaje: string;
  mensajesNoLeidos: number;
}

// Emojis comunes para el selector
const commonEmojis = [
  "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃",
  "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "😚", "😙",
  "👍", "👎", "👌", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉",
  "💪", "🙏", "🔥", "⭐", "🎉", "🎊", "❤️", "💯", "✅", "❌"
];

export default function CoachPage() {
  const { user } = useAuth();
  const [location] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [conversacionSeleccionada, setConversacionSeleccionada] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [archivoSeleccionado, setArchivoSeleccionado] = useState<File | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showPrivacyAlert, setShowPrivacyAlert] = useState(true);
  const [messageCount, setMessageCount] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const [showChat, setShowChat] = useState(false); // Estado para controlar el modal de chat

  // Si el usuario no es entrenador, mostrar página de chat normal
  const esEntrenador = user?.rol === "entrenador";
  // Para usuarios regulares, la conversación con el entrenador siempre es user-trainer
  const conversationId = esEntrenador ? conversacionSeleccionada : `${user?.id}-999`;

  const { sendMessage, lastMessage, userStatuses } = useWebSocket(user?.id);

  // Query para conversaciones (solo entrenadores)
  const { data: conversaciones, isLoading: loadingConversaciones } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: esEntrenador,
  });

  // Auto-seleccionar la primera conversación si es entrenador y no hay ninguna seleccionada
  useEffect(() => {
    if (esEntrenador && conversaciones && Array.isArray(conversaciones) && conversaciones.length > 0 && !conversacionSeleccionada) {
      setConversacionSeleccionada(conversaciones[0].conversacionId);
    }
  }, [esEntrenador, conversaciones, conversacionSeleccionada]);

  // Query para mensajes de la conversación seleccionada
  const { data: messages, isLoading: loadingMessages, refetch: refetchMessages } = useQuery({
    queryKey: ["/api/mensajes", conversationId],
    queryFn: async () => {
      if (!conversationId) return [];
      const response = await fetch(`/api/mensajes?conversacionId=${conversationId}`, {
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Error al cargar mensajes');
      }
      return response.json();
    },
    enabled: !!conversationId,
    refetchInterval: 1000 // Refrescar cada segundo para ver mensajes nuevos
  });

  // Query para estado del entrenador (solo usuarios)
  const { data: trainerStatus } = useQuery({
    queryKey: ["/api/user/status", 999], // ID del entrenador
    enabled: !esEntrenador,
    refetchInterval: 30000,
  });

  // Mutation para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const res = await apiRequest("POST", "/api/mensajes", messageData);
      return await res.json();
    },
    onSuccess: async (newMessage) => {
      // Refrescar inmediatamente los mensajes
      await queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversationId] });
      await refetchMessages();

      if (esEntrenador) {
        queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      }
      setMessage("");
      setArchivoSeleccionado(null);

      // Incrementar contador de mensajes y mostrar alerta cada 10 mensajes
      setMessageCount(prev => {
        const newCount = prev + 1;
        if (newCount % 10 === 0) {
          setShowPrivacyAlert(true);
        }
        return newCount;
      });

      // Enviar por WebSocket
      if (sendMessage) {
        sendMessage({
          type: "chat_message",
          conversacionId: conversationId,
          destinatarioId: newMessage.destinatarioId,
          mensaje: newMessage
        });
      }
    }
  });

  // Mutation para subir archivos
  const uploadFileMutation = useMutation({
    mutationFn: async (file: File) => {
      console.log("Preparando FormData para archivo:", file.name);
      const formData = new FormData();
      formData.append('file', file);

      console.log("Enviando archivo al servidor...");
      const res = await fetch("/api/chat/upload", {
        method: "POST",
        body: formData,
        credentials: "include"
      });

      if (!res.ok) {
        const errorData = await res.text();
        console.error("Error del servidor:", res.status, errorData);
        throw new Error(`Error ${res.status}: ${errorData}`);
      }

      return await res.json();
    },
    onError: (error) => {
      console.error("Error en uploadFileMutation:", error);
    }
  });

  // Marcar mensajes como leídos
  const markAsReadMutation = useMutation({
    mutationFn: async (conversacionId: string) => {
      await apiRequest("PUT", `/api/mensajes/${conversacionId}/leer`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversationId] });
      if (esEntrenador) {
        queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      }
    }
  });

  // Efectos
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (lastMessage?.type === "new_message" && lastMessage.mensaje.conversacionId === conversationId) {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversationId] });
      if (esEntrenador) {
        queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      }
    }
  }, [lastMessage, conversationId]);

  useEffect(() => {
    if (conversationId && messages?.length > 0) {
      markAsReadMutation.mutate(conversationId);
    }
  }, [conversationId, messages]);

  // Funciones
  const handleSendMessage = async () => {
    if (!conversationId || (!message.trim() && !archivoSeleccionado)) return;

    try {
      if (archivoSeleccionado) {
        const uploadResult = await uploadFileMutation.mutateAsync(archivoSeleccionado);

        const [usuarioId, entrenadorId] = conversationId.split("-").map(Number);
        const destinatarioId = user?.id === usuarioId ? entrenadorId : usuarioId;

        const messageData = {
          conversacionId: conversationId,
          destinatarioId: destinatarioId,
          mensaje: message.trim() || null,
          tipo: uploadResult.tipo,
          archivoUrl: uploadResult.url,
          nombreArchivo: uploadResult.nombre,
          tamañoArchivo: uploadResult.tamaño
        };

        await sendMessageMutation.mutateAsync(messageData);
      } else {
        const [usuarioId, entrenadorId] = conversationId.split("-").map(Number);
        const destinatarioId = user?.id === usuarioId ? entrenadorId : usuarioId;

        const messageData = {
          conversacionId: conversationId,
          destinatarioId: destinatarioId,
          mensaje: message.trim(),
          tipo: "texto"
        };

        await sendMessageMutation.mutateAsync(messageData);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Error",
        description: "No se pudo enviar el mensaje",
        variant: "destructive",
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setArchivoSeleccionado(file);
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    setMessage(prev => prev + emoji);
    setShowEmojiPicker(false);
  };

  const formatMessageTime = (date: string) => {
    const messageDate = new Date(date);
    if (isToday(messageDate)) {
      return format(messageDate, "HH:mm");
    } else if (isYesterday(messageDate)) {
      return "Ayer";
    } else {
      return format(messageDate, "dd/MM");
    }
  };

  const formatLastMessageTime = (date: string) => {
    const messageDate = new Date(date);
    if (isToday(messageDate)) {
      return format(messageDate, "HH:mm");
    } else if (isYesterday(messageDate)) {
      return "Ayer";
    } else {
      return format(messageDate, "dd/MM");
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (event) => {
        chunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error('Error accessing microphone:', error);
      toast({
        title: "Error",
        description: "No se pudo acceder al micrófono. Verifica los permisos.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setRecordingTime(0);
      setAudioBlob(null);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  };

  const sendAudio = async () => {
    if (!audioBlob || !conversationId) return;

    try {
      // Convertir a WAV para mejor compatibilidad
      const wavBlob = await convertToWav(audioBlob);
      const audioFile = new File([wavBlob], `audio-${Date.now()}.wav`, { type: 'audio/wav' });

      const uploadResult = await uploadFileMutation.mutateAsync(audioFile);

      if (uploadResult.url) {
        await sendMessageMutation.mutateAsync({
          conversacionId: conversationId,
          destinatarioId: esEntrenador ? parseInt(conversacionId.split('-')[0]) : 999,
          tipo: 'audio',
          archivoUrl: uploadResult.url,
          nombreArchivo: audioFile.name,
          tamañoArchivo: audioFile.size,
          userId: user?.id
        });

        setAudioBlob(null);
        setRecordingTime(0);
      }
    } catch (error) {
      console.error('Error sending audio:', error);
      toast({
        title: "Error",
        description: "No se pudo enviar el audio",
        variant: "destructive",
      });
    }
  };

  // Función para convertir WebM a WAV para mejor compatibilidad
  const convertToWav = async (webmBlob: Blob): Promise<Blob> => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const arrayBuffer = await webmBlob.arrayBuffer();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

      // Convertir a WAV
      const length = audioBuffer.length;
      const sampleRate = audioBuffer.sampleRate;
      const numberOfChannels = audioBuffer.numberOfChannels;

      const buffer = new ArrayBuffer(44 + length * numberOfChannels * 2);
      const view = new DataView(buffer);

      // WAV header
      const writeString = (offset: number, string: string) => {
        for (let i = 0; i < string.length; i++) {
          view.setUint8(offset + i, string.charCodeAt(i));
        }
      };

      writeString(0, 'RIFF');
      view.setUint32(4, 36 + length * numberOfChannels * 2, true);
      writeString(8, 'WAVE');
      writeString(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, numberOfChannels, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * numberOfChannels * 2, true);
      view.setUint16(32, numberOfChannels * 2, true);
      view.setUint16(34, 16, true);
      writeString(36, 'data');
      view.setUint32(40, length * numberOfChannels * 2, true);

      // Convert audio data
      let offset = 44;
      for (let i = 0; i < length; i++) {
        for (let channel = 0; channel < numberOfChannels; channel++) {
          const sample = Math.max(-1, Math.min(1, audioBuffer.getChannelData(channel)[i]));
          view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
          offset += 2;
        }
      }

      return new Blob([buffer], { type: 'audio/wav' });
    } catch (error) {
      console.warn('Could not convert to WAV, using original format:', error);
      return webmBlob;
    }
  };

  const getTrainerStatus = () => {
    if (!esEntrenador && trainerStatus) {
      return {
        online: trainerStatus.online,
        lastSeen: trainerStatus.lastSeen
      };
    }
    return { online: false, lastSeen: null };
  };

  const getStatusText = (online: boolean, lastSeen: string | null) => {
    if (online) {
      return "En línea";
    } else if (lastSeen) {
      return `Última vez: ${formatDistanceToNow(new Date(lastSeen), { 
        addSuffix: true, 
        locale: es 
      })}`;
    } else {
      return "Desconectado";
    }
  };

  // Manejar parámetros de URL para conversaciones iniciadas por el entrenador
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const clienteId = urlParams.get('cliente');

    if (esEntrenador && clienteId) {
      const conversacionId = `${clienteId}-${user?.id}`;
      setConversacionSeleccionada(conversacionId);
    }
  }, [esEntrenador, user?.id]);

  // Si es entrenador y no hay conversación seleccionada, mostrar lista de conversaciones o chat directo
  if (esEntrenador && !conversacionSeleccionada) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />

        <div className="pt-4 pb-20">
          {/* Header del chat estilo WhatsApp */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 shadow-lg">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                <MessageCircle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Chats</h2>
                <p className="text-sm opacity-90">Conversaciones con clientes</p>
              </div>
            </div>
          </div>

          {loadingConversaciones ? (
            <div className="bg-white">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center space-x-3 p-4 border-b border-gray-100 animate-pulse">
                  <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded mb-2 w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                  <div className="text-right">
                    <div className="h-3 bg-gray-200 rounded w-12 mb-1"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : conversaciones && conversaciones.length > 0 ? (
            <div className="bg-white">
              {conversaciones.map((conv: any) => {
                const isUnread = conv.mensajesNoLeidos > 0;
                return (
                  <div
                    key={conv.conversacionId}
                    className="flex items-center space-x-3 p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 active:bg-gray-100 transition-colors"
                    onClick={() => {
                      setConversacionSeleccionada(conv.conversacionId);
                      window.history.pushState({}, '', `/coach?conversation=${conv.conversacionId}`);
                    }}
                  >
                    <div className="relative">
                      <Avatar className="w-12 h-12">
                        <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold">
                          {conv.usuario?.nombre?.charAt(0)?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      {userStatuses[conv.usuario?.id]?.online && (
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className={`font-medium truncate ${isUnread ? 'text-gray-900' : 'text-gray-700'}`}>
                          {conv.usuario?.nombre || 'Usuario'}
                        </h4>
                        <div className="flex items-center space-x-2">
                          {conv.fechaUltimoMensaje && (
                            <span className={`text-xs ${isUnread ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>
                              {formatLastMessageTime(conv.fechaUltimoMensaje)}
                            </span>
                          )}
                          {isUnread && (
                            <Badge className="bg-blue-600 text-white text-xs rounded-full min-w-[20px] h-5 flex items-center justify-center">
                              {conv.mensajesNoLeidos > 9 ? '9+' : conv.mensajesNoLeidos}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className={`text-sm truncate ${isUnread ? 'text-gray-600 font-medium' : 'text-gray-500'}`}>
                          {conv.ultimoMensaje || 'Sin mensajes'}
                        </p>
                        {userStatuses[conv.usuario?.id]?.online && (
                          <span className="text-xs text-green-600 font-medium ml-2">En línea</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white h-full flex items-center justify-center p-8">
              <div className="text-center max-w-sm">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <MessageCircle className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">No hay conversaciones</h3>
                <p className="text-gray-500 leading-relaxed">
                  Los mensajes de tus clientes aparecerán aquí. Los usuarios pueden iniciarte una conversación desde su aplicación.
                </p>
              </div>
            </div>
          )}

          {/* Botón flotante para nuevo chat */}
          <div className="fixed bottom-24 right-4 z-30">
            <Button
              className="w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-lg"
              onClick={() => {
                toast({
                  title: "Próximamente",
                  description: "La función de iniciar nuevas conversaciones estará disponible pronto",
                });
              }}
            >
              <Plus className="w-6 h-6" />
            </Button>
          </div>
        </div>

        <BottomNavigation currentPath="/coach" />
      </div>
    );
  }

  // Si no es entrenador, mostrar TrainerChat component primero
  if (!esEntrenador && !conversationId) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <TrainerChat 
          userId={user?.id || 0} 
          onOpenChat={() => setShowChat(true)}
        />
        {/* Chat Modal */}
        {showChat && (
          <EnhancedChatModal
            userId={user.id}
            onClose={() => setShowChat(false)}
          />
        )}
        <BottomNavigation currentPath="/coach" />
      </div>
    );
  }

  // Vista del chat
  const currentPath = location;
  const trainerStatusData = getTrainerStatus();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header del chat estilo WhatsApp */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-10 shadow-md">
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full p-2 text-white hover:bg-white hover:bg-opacity-20"
            onClick={() => {
              if (esEntrenador) {
                setConversacionSeleccionada(null);
              } else {
                window.history.back();
              }
            }}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>

          <div className="flex items-center space-x-3">
            <div className="relative">
              <Avatar className="w-10 h-10 border-2 border-white border-opacity-30">
                <AvatarFallback className="bg-white bg-opacity-20 text-white font-semibold">
                  {esEntrenador ? 
                    (conversaciones?.find((c: any) => c.conversacionId === conversacionSeleccionada)?.usuario?.nombre?.charAt(0)?.toUpperCase() || "U") 
                    : "E"
                  }
                </AvatarFallback>
              </Avatar>
              {!esEntrenador && trainerStatusData.online && (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
              )}
              {esEntrenador && userStatuses && (
                (() => {
                  const [usuarioId] = conversationId?.split("-").map(Number) || [];
                  return userStatuses[usuarioId]?.online && (
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                  );
                })()
              )}
            </div>
            <div>
              <h3 className="font-semibold text-white">
                {esEntrenador ? 
                  (conversaciones?.find((c: any) => c.conversacionId === conversacionSeleccionada)?.usuario?.nombre || "Usuario")
                  : "Entrenador NextLevel"
                }
              </h3>
              {!esEntrenador && (
                <p className="text-xs text-blue-100">
                  {getStatusText(trainerStatusData.online, trainerStatusData.lastSeen)}
                </p>
              )}
              {esEntrenador && userStatuses && (
                (() => {
                  const [usuarioId] = conversationId?.split("-").map(Number) || [];
                  const isOnline = userStatuses[usuarioId]?.online;
                  return (
                    <p className="text-xs text-blue-100">
                      {isOnline ? "En línea" : "Desconectado"}
                    </p>
                  );
                })()
              )}
            </div>
          </div>
        </div>

        {/* Botones de acción del chat */}
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full p-2 text-white hover:bg-white hover:bg-opacity-20"
            onClick={() => {
              toast({
                title: "Próximamente",
                description: "Funciones adicionales del chat estarán disponibles pronto",
              });
            }}
          >
            <MessageCircle className="w-5 h-5" />
          </Button>
        </div>
      </div>



      {/* Input de mensaje - Movido arriba del menú móvil */}
      {!esEntrenador && (
        <div className="fixed bottom-16 left-0 right-0 px-4 py-4 bg-white border-t border-gray-200 z-20">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*,.pdf,.doc,.docx,.txt,audio/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Si está grabando, mostrar interfaz de grabación estilo WhatsApp */}
          {isRecording ? (
            <div className="flex items-center space-x-3 bg-green-100 rounded-full p-4 animate-pulse">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-green-800">Grabando audio</span>
                <span className="text-sm text-green-700 font-mono">{formatTime(recordingTime)}</span>
              </div>
              <div className="flex-1"></div>
              <Button
                variant="ghost"
                size="sm"
                onClick={cancelRecording}
                className="text-red-600 hover:text-red-700 rounded-full"
              >
                <X className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={stopRecording}
                className="text-green-600 hover:text-green-700 rounded-full bg-green-200"
              >
                <StopCircle className="w-6 h-6" />
              </Button>
            </div>
          ) : audioBlob ? (
            /* Si hay audio grabado, mostrar controles de envío */
            <div className="flex items-center space-x-3 bg-blue-100 rounded-full p-4">
              <div className="flex items-center space-x-2">
                <Mic className="w-5 h-5 text-blue-600" />
                <span className="text-sm text-blue-700">Audio listo ({formatTime(recordingTime)})</span>
              </div>
              <div className="flex-1"></div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setAudioBlob(null)}
                className="text-red-600 hover:text-red-700 rounded-full"
              >
                <X className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={sendAudio}
                disabled={uploadFileMutation.isPending}
                className="text-white bg-blue-600 hover:bg-blue-700 rounded-full"
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
          ) : (
            /* Interfaz normal de chat */
            <div className="flex items-end space-x-2">
              <Button 
                variant="ghost" 
                size="sm" 
                className="rounded-full flex-shrink-0 mb-1"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip className="w-4 h-4" />
              </Button>

              <div className="flex-1 relative">
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Escribe un mensaje..."
                  className="pr-20 rounded-full border-gray-300 focus:border-blue-500 resize-none"
                  disabled={sendMessageMutation.isPending || uploadFileMutation.isPending}
                />
                <div className="absolute right-1 top-1/2 transform -translate-y-1/2 flex items-center space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={startRecording}
                    disabled={sendMessageMutation.isPending || uploadFileMutation.isPending}
                    className="text-blue-600 hover:text-blue-700 rounded-full p-1"
                  >
                    <Mic className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full p-1"
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  >
                    <Smile className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <Button
                className="rounded-full w-10 h-10 p-0 bg-blue-600 hover:bg-blue-700 flex-shrink-0"
                onClick={handleSendMessage}
                disabled={(!message.trim() && !archivoSeleccionado) || sendMessageMutation.isPending || uploadFileMutation.isPending}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Input para entrenadores */}
      {esEntrenador && (
        <div className="px-4 py-4 bg-white border-t border-gray-200 shadow-lg">
          <div className="flex items-end space-x-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*,.pdf,.doc,.docx,.txt,audio/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Si está grabando, mostrar interfaz de grabación */}
            {isRecording ? (
              <div className="flex-1 flex items-center space-x-3 bg-red-50 rounded-lg p-3">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-red-700">Grabando</span>
                  <span className="text-sm text-red-600">{formatTime(recordingTime)}</span>
                </div>
                <div className="flex-1"></div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={cancelRecording}
                  className="text-red-600 hover:text-red-700"
                >
                  <X className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={stopRecording}
                  className="text-red-600 hover:text-red-700"
                >
                  <StopCircle className="w-5 h-5" />
                </Button>
              </div>
            ) : audioBlob ? (
              /* Si hay audio grabado, mostrar controles de envío */
              <div className="flex-1 flex items-center space-x-3 bg-blue-50 rounded-lg p-3">
                <div className="flex items-center space-x-2">
                  <Mic className="w-4 h-4 text-blue-600" />
                  <span className="text-sm text-blue-700">Audio grabado ({formatTime(recordingTime)})</span>
                </div>
                <div className="flex-1"></div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setAudioBlob(null)}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <X className="w-4 h-4" />
                </Button>
                <Button
variant="ghost"
                  size="sm"
                  onClick={sendAudio}
                  disabled={uploadFileMutation.isPending}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              /* Interfaz normal de chat */
              <>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="rounded-full flex-shrink-0 mb-1"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip className="w-4 h-4" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={startRecording}
                  disabled={sendMessageMutation.isPending || uploadFileMutation.isPending}
                  className="text-blue-600 hover:text-blue-700 rounded-full flex-shrink-0 mb-1"
                >
                  <Mic className="w-4 h-4" />
                </Button>

                <div className="flex-1 relative">
                  <Input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Escribe un mensaje..."
                    className="pr-12 rounded-full border-gray-300 focus:border-blue-500 resize-none"
                    disabled={sendMessageMutation.isPending || uploadFileMutation.isPending}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 transform -translate-y-1/2 rounded-full"
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  >
                    <Smile className="w-4 h-4" />
                  </Button>
                </div>

                <Button
                  className="rounded-full w-10 h-10 p-0 bg-blue-600 hover:bg-blue-700 flex-shrink-0"
                  onClick={handleSendMessage}
                  disabled={(!message.trim() && !archivoSeleccionado) || sendMessageMutation.isPending || uploadFileMutation.isPending}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Mensajes */}
      <div 
        className={`flex-1 px-4 py-4 space-y-4 overflow-y-auto ${!esEntrenador ? 'pb-36' : ''}`} 
        style={{ 
          maxHeight: !esEntrenador ? 'calc(100vh - 280px)' : 'calc(100vh - 220px)',
          background: 'linear-gradient(to bottom, #f0f9ff, #e0f2fe)'
        }}
      >
        {/* Alerta de privacidad profesional */}
        {showPrivacyAlert && (
          <div className="flex justify-center mb-4">
            <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-4 max-w-sm shadow-lg relative">
              <button
                onClick={() => setShowPrivacyAlert(false)}
                className="absolute top-2 right-2 text-blue-400 hover:text-blue-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <Shield className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-blue-900 mb-1">Política de Privacidad</h4>
                  <p className="text-xs text-blue-700 leading-relaxed">
                    Para proteger tu privacidad, todos los mensajes se eliminan automáticamente después de 15 días. 
                    Esto garantiza la confidencialidad de tus conversaciones.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {loadingMessages ? (
          <div className="space-y-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                <div className="animate-pulse">
                  <div className={`h-12 w-48 rounded-2xl ${i % 2 === 0 ? 'bg-gray-300' : 'bg-blue-300'}`}></div>
                </div>
              </div>
            ))}
          </div>
        ) : messages && Array.isArray(messages) && messages.length > 0 ? (
          messages.map((mensaje: Mensaje) => (
            <div
              key={mensaje.id}
              className={`flex ${mensaje.remitenteId === user?.id ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-xs lg:max-w-md px-4 py-3 ${
                mensaje.remitenteId === user?.id
                  ? 'bg-blue-600 text-white rounded-tl-2xl rounded-tr-2xl rounded-bl-2xl rounded-br-md shadow-md'
                  : 'bg-white text-gray-900 rounded-tl-2xl rounded-tr-2xl rounded-bl-md rounded-br-2xl shadow-md border border-gray-100'
              }`}>
                {mensaje.tipo === "imagen" && mensaje.archivoUrl && (
                  <div className="mb-2">
                    <img 
                      src={mensaje.archivoUrl} 
                      alt={mensaje.nombreArchivo} 
                      className="w-32 h-32 object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => window.open(mensaje.archivoUrl, '_blank')}
                    />
                  </div>
                )}

                {mensaje.tipo === "video" && mensaje.archivoUrl && (
                  <div className="mb-2">
                    <video 
                      src={mensaje.archivoUrl} 
                      controls 
                      className="w-48 h-32 object-cover rounded-lg"
                    />
                  </div>
                )}

                {mensaje.tipo === "audio" && mensaje.archivoUrl && (
                  <div className="mb-2 p-3 bg-black bg-opacity-10 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <Mic className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <audio 
                          controls 
                          className="w-full h-8"
                          preload="metadata"
                          controlsList="nodownload"
                        >
                          <source src={mensaje.archivoUrl} type="audio/webm;codecs=opus" />
                          <source src={mensaje.archivoUrl} type="audio/webm" />
                          <source src={mensaje.archivoUrl} type="audio/ogg" />
                          <source src={mensaje.archivoUrl} type="audio/mp3" />
                          <source src={mensaje.archivoUrl} type="audio/wav" />
                          Tu navegador no soporta la reproducción de audio.
                        </audio>
                        <div className="flex items-center justify-between mt-1">
                          {mensaje.tamañoArchivo && (
                            <p className="text-xs opacity-70">{formatFileSize(mensaje.tamañoArchivo)}</p>
                          )}
                          <p className="text-xs opacity-70">Audio</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {(mensaje.tipo === "documento" || (mensaje.archivoUrl && !["imagen", "video", "audio"].includes(mensaje.tipo))) && (
                  <div className="mb-2 p-3 bg-black bg-opacity-10 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <Paperclip className="w-4 h-4" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{mensaje.nombreArchivo}</p>
                        {mensaje.tamañoArchivo && (
                          <p className="text-xs opacity-70">{formatFileSize(mensaje.tamañoArchivo)}</p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-1 h-auto"
                        onClick={() => window.open(mensaje.archivoUrl, '_blank')}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {mensaje.mensaje && (
                  <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
                    {mensaje.mensaje}
                  </p>
                )}

                <div className={`flex items-center justify-between mt-2 space-x-2 ${
                  mensaje.remitenteId === user?.id ? 'text-blue-100' : 'text-gray-500'
                }`}>
                  <span className="text-xs">
                    {formatMessageTime(mensaje.fechaEnvio)}
                  </span>
                  {mensaje.remitenteId === user?.id && (
                    <div className="text-xs">
                      {mensaje.leido ? <CheckCheck className="w-3 h-3" /> : <Check className="w-3 h-3" />}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground text-sm">No hay mensajes aún</p>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Archivo seleccionado preview */}
      {archivoSeleccionado && (
        <div className={`px-4 py-2 bg-blue-50 border-t border-blue-200 ${!esEntrenador ? 'fixed bottom-32 left-0 right-0 z-20' : ''}`}>
          <div className="flex items-center space-x-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-900">{archivoSeleccionado.name}</p>
              <p className="text-xs text-blue-700">{formatFileSize(archivoSeleccionado.size)}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="p-1 h-auto text-blue-600"
              onClick={() => setArchivoSeleccionado(null)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Selector de emojis */}
      {showEmojiPicker && (
        <div className={`px-4 py-2 bg-white border-t border-gray-200 ${!esEntrenador ? 'fixed bottom-32 left-0 right-0 z-20' : ''}`}>
          <div className="grid grid-cols-10 gap-2 max-h-32 overflow-y-auto">
            {commonEmojis.map((emoji, index) => (
              <button
                key={index}
                className="text-lg p-1 hover:bg-gray-100 rounded"
                onClick={() => handleEmojiSelect(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {!esEntrenador && <BottomNavigation currentPath={currentPath} />}
    </div>
  );
}