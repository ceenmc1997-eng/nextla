import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, Paperclip, Image, Video, X, Download, Mic, Square } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow, format, isToday, isYesterday } from "date-fns";
import { es } from "date-fns/locale";

// Componente AudioWaveform optimizado para móviles
const AudioWaveform = ({ audioUrl, isUser, fileName }: { audioUrl: string; isUser: boolean; fileName?: string }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userInteracted, setUserInteracted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();

  // Simular ondas de audio estáticas
  const waveformBars = Array.from({ length: 20 }, (_, i) => {
    const baseHeight = 30;
    const variation = Math.sin(i * 0.5) * 40 + Math.cos(i * 0.3) * 20;
    return Math.max(baseHeight + variation, 15);
  });

  // Detectar si es dispositivo móvil
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isAndroid = /Android/i.test(navigator.userAgent);

  // Crear URL absoluta para el audio
  const getAbsoluteAudioUrl = (url: string) => {
    if (url.startsWith('http')) return url;
    if (url.startsWith('/')) {
      return `${window.location.origin}${url}`;
    }
    return `${window.location.origin}/${url}`;
  };

  const absoluteAudioUrl = getAbsoluteAudioUrl(audioUrl);

  // Inicializar audio cuando cambia la URL
  useEffect(() => {
    if (!audioUrl || !audioRef.current) return;

    // Detectar soporte de formatos
    const testAudio = document.createElement('audio');
    const formatSupport = {
      webm: testAudio.canPlayType('audio/webm'),
      mp4: testAudio.canPlayType('audio/mp4'),
      mpeg: testAudio.canPlayType('audio/mpeg'),
      wav: testAudio.canPlayType('audio/wav'),
      ogg: testAudio.canPlayType('audio/ogg')
    };

    console.log('🎵 Configurando audio:', {
      originalUrl: audioUrl,
      absoluteUrl: absoluteAudioUrl,
      isMobile,
      isIOS,
      isAndroid,
      userAgent: navigator.userAgent.substring(0, 100),
      formatSupport
    });

    setIsLoading(true);
    setIsLoaded(false);
    setLoadError(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    const audio = audioRef.current;

    // Configuración específica para móviles
    audio.src = absoluteAudioUrl;
    audio.preload = isMobile ? 'none' : 'metadata';
    audio.controls = false;

    // Para dispositivos iOS y Android - configuración optimizada
    if (isMobile) {
      audio.setAttribute('webkit-playsinline', 'true');
      audio.setAttribute('playsinline', 'true');
      audio.muted = false;
      
      // Para iOS que no soporta WebM, intentar con configuración especial
      if (isIOS && formatSupport.webm === '') {
        console.log('📱 iOS detectado - configurando para compatibilidad WebM');
        // iOS puede reproducir WebM a través del elemento audio aunque no lo reporte
        audio.setAttribute('type', 'audio/webm');
        audio.load(); // Forzar carga
      }
      
      // Para Android con problemas de WebM
      if (isAndroid && formatSupport.webm === '') {
        console.log('🤖 Android - configurando reproducción especial');
        audio.setAttribute('type', 'audio/webm');
        audio.load();
      }
    }

    // Configurar eventos inmediatamente
    const handleLoadedData = () => {
      console.log('📊 Audio datos cargados - readyState:', audio.readyState, 'networkState:', audio.networkState);
      setIsLoaded(true);
      setIsLoading(false);
      setLoadError(false);
    };

    const handleLoadedMetadata = () => {
      if (audio && !isNaN(audio.duration) && audio.duration !== Infinity) {
        console.log('📋 Audio metadata cargada:', { 
          duration: audio.duration, 
          readyState: audio.readyState,
          buffered: audio.buffered.length > 0 ? audio.buffered.end(0) : 0
        });
        setDuration(audio.duration);
        setIsLoaded(true);
        setLoadError(false);
      }
      setIsLoading(false);
    };

    const handleCanPlay = () => {
      console.log('✅ Audio puede reproducirse - readyState:', audio.readyState);
      setIsLoaded(true);
      setLoadError(false);
      setIsLoading(false);
    };

    const handleError = (e: Event) => {
      const errorInfo = {
        src: audio.src,
        error: audio.error ? {
          code: audio.error.code,
          message: audio.error.message
        } : null,
        networkState: audio.networkState,
        readyState: audio.readyState,
        eventType: e.type
      };
      console.error('❌ Error de audio:', errorInfo);
      setLoadError(true);
      setIsLoading(false);
      setIsPlaying(false);
    };

    // Agregar event listeners
    audio.addEventListener('loadeddata', handleLoadedData);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('error', handleError);

    // Timeout de seguridad
    const loadTimeout = setTimeout(() => {
      if (!isLoaded && !loadError) {
        console.log('Timeout de carga - marcando como listo');
        setIsLoading(false);
        setIsLoaded(true);
        setLoadError(false);
      }
    }, 5000);

    return () => {
      clearTimeout(loadTimeout);
      audio.removeEventListener('loadeddata', handleLoadedData);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('error', handleError);
    };
  }, [audioUrl, absoluteAudioUrl, isMobile]);

  const handleUserInteraction = () => {
    setUserInteracted(true);
  };

  const initializeAudioForMobile = async () => {
    if (!audioRef.current) return false;

    try {
      const audio = audioRef.current;

      console.log('📱 Inicializando audio para móvil:', {
        readyState: audio.readyState,
        networkState: audio.networkState,
        src: audio.src,
        currentSrc: audio.currentSrc,
        buffered: audio.buffered.length
      });

      // Configuración especial para dispositivos móviles
      if (isMobile) {
        // Resetear el elemento de audio para forzar recarga
        const originalSrc = audio.src;
        audio.src = '';
        audio.load();
        
        // Configurar atributos específicos para móviles
        audio.crossOrigin = null; // Remover crossOrigin que puede causar problemas
        audio.preload = 'auto'; // Cambiar a auto para móviles
        
        // Restaurar la fuente
        audio.src = originalSrc;
        
        console.log('⚡ Recargando audio para móvil...');
        
        return new Promise<boolean>((resolve) => {
          let resolved = false;
          
          const cleanup = () => {
            if (resolved) return;
            resolved = true;
            audio.removeEventListener('canplaythrough', handleCanPlay);
            audio.removeEventListener('loadeddata', handleCanPlay);
            audio.removeEventListener('loadedmetadata', handleCanPlay);
            audio.removeEventListener('error', handleError);
          };
          
          const handleCanPlay = () => {
            cleanup();
            console.log('✅ Audio móvil listo para reproducir');
            resolve(true);
          };

          const handleError = () => {
            cleanup();
            console.log('❌ Error cargando audio en móvil');
            resolve(false);
          };

          audio.addEventListener('canplaythrough', handleCanPlay);
          audio.addEventListener('loadeddata', handleCanPlay);
          audio.addEventListener('loadedmetadata', handleCanPlay);
          audio.addEventListener('error', handleError);

          // Intentar cargar
          try {
            audio.load();
          } catch (loadError) {
            console.error('Error al cargar audio:', loadError);
            cleanup();
            resolve(false);
          }

          // Timeout de seguridad más largo para móviles
          setTimeout(() => {
            if (!resolved) {
              cleanup();
              console.log('⏰ Timeout de inicialización - marcando como listo');
              resolve(true);
            }
          }, 5000);
        });
      }

      return true;
    } catch (error) {
      console.error('Error inicializando audio móvil:', error);
      return false;
    }
  };

  const togglePlayPause = async () => {
    if (!audioRef.current) return;

    // Marcar interacción del usuario
    handleUserInteraction();

    try {
      const audio = audioRef.current;

      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
        return;
      }

      setIsLoading(true);
      console.log('🎬 Iniciando reproducción de audio...');

      // Configurar audio antes de reproducir
      audio.currentTime = currentTime;
      audio.volume = 1.0;
      audio.muted = false;

      console.log('🔧 Estado antes de reproducir:', {
        readyState: audio.readyState,
        networkState: audio.networkState,
        paused: audio.paused,
        currentTime: audio.currentTime,
        duration: audio.duration,
        src: audio.src?.substring(0, 50) + '...'
      });

      // Inicializar para móviles si es necesario
      if (isMobile) {
        console.log('📱 Inicializando para móvil...');
        const initialized = await initializeAudioForMobile();
        if (!initialized) {
          console.log('⚠️ Fallo en inicialización móvil, intentando reproducir de todas formas');
        }
      }

      // Intentar reproducir con manejo mejorado de errores
      console.log('▶️ Ejecutando play()...');
      const playPromise = audio.play();

      if (playPromise !== undefined) {
        try {
          await playPromise;
          setIsPlaying(true);
          setLoadError(false);
          console.log('Reproducción exitosa');
          
          toast({
            title: "Reproduciendo",
            description: "Audio reproduciéndose correctamente",
            variant: "default"
          });
        } catch (playError) {
          console.error('Error específico de reproducción:', playError);
          throw playError;
        }
      }

    } catch (error: any) {
      console.error('Error completo al reproducir:', error);
      setIsPlaying(false);
      setLoadError(true);

      // Mensaje de error más específico
      let errorMessage = "No se pudo reproducir el audio.";
      if (isMobile && !userInteracted) {
        errorMessage = "Toca el botón de play para iniciar la reproducción.";
      } else if (error.name === 'NotAllowedError') {
        errorMessage = "Permisos de audio denegados. Permite la reproducción automática.";
      } else if (error.name === 'NotSupportedError') {
        errorMessage = "Formato de audio no soportado en este dispositivo.";
      }

      toast({
        title: "Error de audio",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds) || seconds === Infinity) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getPlayButtonIcon = () => {
    if (isLoading) {
      return <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />;
    }

    if (loadError) {
      return (
        <div className="flex items-center gap-1">
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
            <path d="M11 15h2v2h-2zm0-8h2v6h-2zm.99-5C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z"/>
          </svg>
          <span className="text-xs">Audio no soportado</span>
        </div>
      );
    }

    if (isPlaying) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
        </svg>
      );
    }

    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
        <path d="M8 5v14l11-7z"/>
      </svg>
    );
  };

  const getButtonTitle = () => {
    if (isLoading) return 'Cargando audio...';
    if (loadError) return 'Error - Toca para reintentar';
    if (isPlaying) return 'Pausar audio';
    return 'Reproducir audio';
  };

  return (
    <div className="flex items-center space-x-3 w-full max-w-xs">
      {/* Botón de reproducción mejorado para móviles */}
      <button
        onClick={togglePlayPause}
        disabled={isLoading}
        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 shadow-sm ${
          loadError
            ? 'bg-orange-100 hover:bg-orange-200 text-orange-600 border-2 border-orange-200'
            : isLoading
              ? 'bg-gray-200 text-gray-500 cursor-wait'
              : isUser 
                ? 'bg-white/25 hover:bg-white/35 text-white border-2 border-white/30' 
                : 'bg-green-500 hover:bg-green-600 text-white border-2 border-green-400'
        }`}
        title={getButtonTitle()}
      >
        {getPlayButtonIcon()}
      </button>

      {/* Waveform visual */}
      <div className="flex-1 flex items-center space-x-1">
        <div className="flex items-center space-x-0.5 flex-1 h-8 cursor-pointer" onClick={togglePlayPause}>
          {waveformBars.map((height, index) => {
            const progress = duration > 0 ? currentTime / duration : 0;
            const barProgress = index / waveformBars.length;
            const isActive = progress > barProgress;

            return (
              <div
                key={index}
                className={`w-1 rounded-full transition-all duration-200 ${
                  isActive
                    ? isUser 
                      ? 'bg-white' 
                      : 'bg-green-600'
                    : isUser 
                      ? 'bg-white/40' 
                      : 'bg-gray-400'
                }`}
                style={{ 
                  height: `${Math.max(height * 0.25, 6)}px`,
                  transform: isPlaying && isActive ? 'scaleY(1.3)' : 'scaleY(1)'
                }}
              />
            );
          })}
        </div>

        {/* Duración del audio */}
        <span className={`text-xs font-mono whitespace-nowrap ${isUser ? 'text-white/80' : 'text-gray-600'}`}>
          {formatTime(duration) || '0:00'}
        </span>
      </div>

      {/* Elemento de audio optimizado para móviles */}
      <audio
        ref={audioRef}
        preload={isMobile ? 'none' : 'metadata'}
        playsInline
        controls={false}
        style={{ display: 'none' }}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onEnded={() => {
          console.log('Audio terminado');
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onPlay={() => {
          console.log('Audio iniciado correctamente');
          setIsPlaying(true);
          setLoadError(false);
        }}
        onPause={() => {
          console.log('Audio pausado');
          setIsPlaying(false);
        }}
        onWaiting={() => {
          console.log('Audio esperando datos...');
          setIsLoading(true);
        }}
        onPlaying={() => {
          console.log('Audio reproduciéndose');
          setIsLoading(false);
          setIsPlaying(true);
        }}
        onError={(e) => {
          console.error('Error del elemento audio:', e);
          setLoadError(true);
          setIsLoading(false);
          setIsPlaying(false);
        }}
        onSuspend={() => {
          console.log('Audio suspendido por falta de datos');
        }}
        onStalled={() => {
          console.log('Audio estancado');
        }}
      >
        {/* Fuente única - el navegador elegirá el mejor formato */}
        Tu navegador no soporta la reproducción de audio.
      </audio>
    </div>
  );
};

interface ChatModalProps {
  userId: number;
  onClose: () => void;
}

interface Mensaje {
  id: number;
  conversacionId: string;
  remitenteId: number;
  destinatarioId: number;
  mensaje?: string;
  tipo: "texto" | "imagen" | "video" | "audio";
  archivoUrl?: string;
  nombreArchivo?: string;
  tamañoArchivo?: number;
  fechaEnvio: string;
  leido: boolean;
}

// Agregar estilos CSS para audio
const audioStyles = `
  .audio-inverted {
    filter: invert(1) hue-rotate(180deg);
  }
  .audio-inverted::-webkit-media-controls-panel {
    background-color: transparent;
  }
  .waveform-bar {
    animation: pulse 1.5s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { transform: scaleY(1); }
    50% { transform: scaleY(1.3); }
  }
`;

// Inyectar estilos
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.innerText = audioStyles;
  document.head.appendChild(styleSheet);
}

export default function EnhancedChatModal({ userId, onClose }: ChatModalProps) {
  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // ID del entrenador (999 en nuestro sistema)
  const trainerId = 999; // ID del entrenador de la aplicación
  const conversationId = `${userId}-${trainerId}`;

  const { data: messages, isLoading } = useQuery({
    queryKey: ["/api/mensajes", conversationId],
    enabled: !!conversationId
  });

  const { sendMessage: sendWebSocketMessage, lastMessage, isConnected } = useWebSocket(userId);

  // Mutation para subir archivos
  const uploadFileMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/chat/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (!res.ok) {
        throw new Error('Error al subir archivo');
      }

      return await res.json();
    }
  });

  // Mutation para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const res = await apiRequest("POST", "/api/mensajes", messageData);
      return await res.json();
    },
    onSuccess: (newMessage) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversationId] });
      setMessage("");
      setSelectedFile(null);
      setPreviewUrl(null);

      // Enviar por WebSocket
      if (sendWebSocketMessage && isConnected) {
        sendWebSocketMessage({
          type: "chat_message",
          conversacionId: conversationId,
          destinatarioId: trainerId,
          mensaje: newMessage
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "No se pudo enviar el mensaje",
        variant: "destructive"
      });
    }
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('Archivo seleccionado:', {
      name: file.name,
      type: file.type,
      size: file.size
    });

    // Validar tamaño específico por tipo
    const maxSize = file.type.startsWith('video/') ? 100 * 1024 * 1024 : 50 * 1024 * 1024; // 100MB para videos, 50MB para otros

    if (file.size > maxSize) {
      const maxSizeText = file.type.startsWith('video/') ? "100MB" : "50MB";
      toast({
        title: "Archivo muy grande",
        description: `El archivo no puede superar los ${maxSizeText}`,
        variant: "destructive"
      });
      return;
    }

    // Validar tipos permitidos con mejor detección
    const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    const allowedVideoTypes = [
      'video/mp4', 'video/mov', 'video/avi', 'video/webm', 'video/quicktime',
      'video/x-msvideo', 'video/3gpp', 'video/3gpp2'
    ];
    const allowedAudioTypes = ['audio/mpeg', 'audio/wav', 'audio/m4a', 'audio/webm', 'audio/ogg', 'audio/mp3'];
    const allowedDocumentTypes = [
      'application/pdf', 
      'text/plain', 
      'application/msword', 
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];

    const isAllowedType = [
      ...allowedImageTypes,
      ...allowedVideoTypes,
      ...allowedAudioTypes,
      ...allowedDocumentTypes
    ].includes(file.type);

    // También verificar por extensión si el tipo MIME no es reconocido
    const extension = file.name.toLowerCase().split('.').pop();
    const allowedExtensions = [
      'jpg', 'jpeg', 'png', 'gif', 'webp',
      'mp4', 'mov', 'avi', 'webm', '3gp',
      'mp3', 'wav', 'm4a', 'ogg',
      'pdf', 'txt', 'doc', 'docx', 'xls', 'xlsx'
    ];

    if (!isAllowedType && !allowedExtensions.includes(extension || '')) {
      toast({
        title: "Tipo de archivo no permitido",
        description: "Solo se permiten imágenes (JPEG, PNG, GIF, WebP), videos (MP4, MOV, AVI, WebM), audios (MP3, WAV, M4A, WebM, OGG) y documentos (PDF, TXT, DOC, DOCX, XLS, XLSX)",
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);

    // Crear preview para imágenes y audio
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setPreviewUrl(null);
    }

    // Limpiar el input para permitir seleccionar el mismo archivo otra vez
    if (event.target) {
      event.target.value = '';
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim() && !selectedFile) return;

    try {
      let messageData: any = {
        conversacionId: conversationId,
        destinatarioId: trainerId,
        tipo: "texto"
      };

      if (selectedFile) {
        // Mostrar toast específico según el tipo de archivo
        let uploadMessage = "Subiendo archivo...";
        if (selectedFile.type.startsWith('image/')) {
          uploadMessage = "📷 Subiendo imagen...";
        } else if (selectedFile.type.startsWith('video/')) {
          uploadMessage = "🎥 Subiendo video...";
        } else if (selectedFile.type.startsWith('audio/') || selectedFile.name.includes('grabacion-')) {
          uploadMessage = "🎙️ Subiendo nota de voz...";
        } else {
          uploadMessage = "📄 Subiendo documento...";
        }

        toast({
          title: uploadMessage,
          description: "Procesando archivo, por favor espera un momento..."
        });

        // Subir archivo primero
        const uploadResult = await uploadFileMutation.mutateAsync(selectedFile);

        // Ajustar el mensaje según el tipo de archivo
        let mensajeTexto = message.trim();
        if (!mensajeTexto) {
          if (selectedFile.name.includes('grabacion-') || uploadResult.tipo === 'audio') {
            mensajeTexto = "Nota de voz";
          } else if (uploadResult.tipo === 'imagen') {
            mensajeTexto = ""; // Sin mensaje para imágenes
          } else if (uploadResult.tipo === 'video') {
            mensajeTexto = ""; // Sin mensaje para videos
          } else {
            mensajeTexto = selectedFile.name; // Solo para documentos y otros archivos
          }
        }

        messageData = {
          ...messageData,
          mensaje: mensajeTexto,
          tipo: uploadResult.tipo,
          archivoUrl: uploadResult.url,
          nombreArchivo: uploadResult.nombre,
          tamañoArchivo: uploadResult.tamaño
        };
      } else {
        messageData.mensaje = message.trim();
      }

      await sendMessageMutation.mutateAsync(messageData);

      toast({
        title: "Mensaje enviado",
        description: selectedFile && selectedFile.name.includes('grabacion-') ? "Nota de voz enviada correctamente" : 
                    selectedFile ? "El archivo se ha enviado correctamente" : "El mensaje se ha enviado"
      });

    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Error",
        description: "No se pudo enviar el mensaje. Inténtalo de nuevo.",
        variant: "destructive"
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) {
      return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
      return `Ayer ${format(date, 'HH:mm')}`;
    } else {
      return format(date, 'dd/MM/yyyy HH:mm');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([blob], `grabacion-${Date.now()}.webm`, { type: 'audio/webm' });
        setSelectedFile(file);
        stream.getTracks().forEach(track => track.stop());

        // Limpiar timer
        if (recordingIntervalRef.current) {
          clearInterval(recordingIntervalRef.current);
          recordingIntervalRef.current = null;
        }
      };

      setMediaRecorder(recorder);
      recorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      // Iniciar timer
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error("Error al acceder al micrófono:", error);
      toast({
        title: "Error",
        description: "No se pudo acceder al micrófono. Verifica que tengas permisos habilitados.",
        variant: "destructive"
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
      setRecordingTime(0);

      // Limpiar timer
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
      }

      toast({
        title: "Grabación completada",
        description: "Tu nota de voz está lista para enviar"
      });
    }
  };

  const cancelRecording = () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      // No guardamos el archivo cuando cancelamos
      setIsRecording(false);
      setMediaRecorder(null);
      setRecordingTime(0);

      // Limpiar timer
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
      }
    }
  };

  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Función helper para detectar si es archivo de audio
  const isAudioFile = (msg: Mensaje) => {
    if (msg.tipo === "audio") return true;
    if (!msg.archivoUrl && !msg.nombreArchivo) return false;

    // Verificar por extensión de archivo en la URL
    const audioExtensions = /\.(mp3|wav|m4a|webm|ogg|aac|opus)$/i;
    if (msg.archivoUrl && audioExtensions.test(msg.archivoUrl)) return true;

    // Verificar por nombre de archivo (para grabaciones y archivos subidos)
    if (msg.nombreArchivo) {
      if (msg.nombreArchivo.includes('grabacion-') || audioExtensions.test(msg.nombreArchivo)) {
        return true;
      }
    }

    // Verificar si la URL contiene "chat" y podría ser un archivo de audio
    if (msg.archivoUrl && msg.archivoUrl.includes('/uploads/chat/')) {
      // Si no tiene extensión clara, pero está en la carpeta de chat, podría ser audio
      const fileName = msg.archivoUrl.split('/').pop() || '';
      if (fileName.includes('chat-') && msg.tipo === 'audio') {
        return true;
      }
    }

    return false;
  };

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, lastMessage]);

  // Handle new messages from WebSocket
  useEffect(() => {
    if (lastMessage?.type === "new_message" && lastMessage.mensaje?.conversacionId === conversationId) {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversationId] });
    }
  }, [lastMessage, conversationId]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, []);

  const handleFileUpload = async (file: File) => {
      if (!file) return;

      toast({
        title: "Subiendo archivo",
        description: "Procesando archivo, por favor espera...",
      });

      try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch('/api/chat/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });

        if (!response.ok) {
          throw new Error('Error al subir archivo');
        }

        const result = await response.json();

        toast({
          variant: "success",
          title: "Archivo enviado",
          description: "El archivo se ha compartido correctamente.",
        });

        return result;
      } catch (error) {
        console.error('Error al subir archivo:', error);
        toast({
          variant: "destructive",
          title: "Error al enviar",
          description: "No se pudo enviar el archivo. Inténtalo nuevamente.",
        });
        throw error;
      }
    };

    const sendMessage = async (mensaje: string, archivoUrl?: string, tipo: 'texto' | 'imagen' | 'video' | 'audio' | 'documento' = 'texto', archivoInfo?: any) => {
      if (!mensaje.trim() && !archivoUrl) return;

      try {
        const messageData = {
          conversacionId: `${userId}-${trainerId}`,
          destinatarioId: trainerId,
          mensaje: mensaje.trim(),
          tipo,
          ...(archivoUrl && { archivoUrl }),
          ...(archivoInfo && {
            nombreArchivo: archivoInfo.nombre,
            tamañoArchivo: archivoInfo.tamaño
          })
        };

        const response = await fetch('/api/mensajes', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(messageData)
        });

        if (!response.ok) {
          throw new Error('Error al enviar mensaje');
        }

        const newMessage = await response.json();

        // El mensaje se agregará automáticamente a través del WebSocket
        //setNewMessage(newMessage.mensaje);
        //setIsTyping(false);

        if (tipo === 'texto') {
          toast({
            variant: "success",
            title: "Mensaje enviado",
            description: "Tu mensaje ha sido entregado exitosamente.",
          });
        }

        // Limpiar input
        //if (tipo === 'texto') {
          //setNewMessage('');
        //}

      } catch (error) {
        console.error('Error al enviar mensaje:', error);
        toast({
          variant: "destructive",
          title: "Error de envío",
          description: "No se pudo enviar el mensaje. Inténtalo nuevamente.",
        });
      }
    };

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<BlobPart[]>([]);

    const startRecording2 = async () => {
      if (isRecording) {
        mediaRecorderRef.current?.stop();
        setIsRecording(false);

        toast({
          title: "Grabación finalizada",
          description: "Procesando nota de voz...",
        });
      } else {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

          toast({
            title: "Grabando audio",
            description: "Mantén presionado para grabar tu mensaje.",
          });

          const mediaRecorder = new MediaRecorder(stream);
          mediaRecorderRef.current = mediaRecorder;
          audioChunksRef.current = [];

          mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
              audioChunksRef.current.push(event.data);
            }
          };

          mediaRecorder.onstop = async () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });

            try {
              const uploadResult = await handleFileUpload(
                new File([audioBlob], `grabacion-${Date.now()}.webm`, { type: 'audio/webm' })
              );

              if (uploadResult) {
                await sendMessage('Nota de voz', uploadResult.url, 'audio', {
                  nombre: uploadResult.nombre,
                  tamaño: uploadResult.tamaño
                });

                toast({
                  variant: "success",
                  title: "Mensaje enviado",
                  description: "Tu nota de voz ha sido enviada exitosamente.",
                });
              }
            } catch (error) {
              console.error('Error al procesar audio:', error);
              toast({
                variant: "destructive",
                title: "Error de envío",
                description: "No se pudo enviar la nota de voz.",
              });
            }

            // Limpiar stream
            stream.getTracks().forEach(track => track.stop());
          };

          mediaRecorder.start();
          setIsRecording(true);
        } catch (error) {
          console.error('Error al acceder al micrófono:', error);
          toast({
            variant: "destructive",
            title: "Error de permisos",
            description: "No se pudo acceder al micrófono. Verifica los permisos.",
          });
        }
      }
    };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md h-[600px] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-green-600 to-blue-600 text-white p-3 border-b border-blue-500/30 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-white/20 text-white font-semibold text-sm">
                  EN
                </AvatarFallback>
              </Avatar>
              
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-white leading-tight">
                  Entrenador NextLevel
                </h3>
                <div className="flex items-center space-x-2">
                  <p className="text-blue-100 text-xs leading-tight">
                    entrenador@nextlevelfitness.com
                  </p>
                  <Badge 
                    variant={isConnected ? "default" : "secondary"} 
                    className={`text-xs px-2 py-0 ${
                      isConnected 
                        ? "bg-green-500/20 text-green-100 border-green-400/30" 
                        : "bg-white/15 text-white/70 border-white/20"
                    }`}
                  >
                    {isConnected ? "En línea" : "Desconectado"}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Botón de cerrar */}
            <button
              onClick={onClose}
              className="w-6 h-6 bg-white/15 hover:bg-white/25 rounded-full flex items-center justify-center transition-colors"
            >
              <X className="w-3 h-3 text-white" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/30">
          {/* Alerta de retención de datos */}
          <div className="flex justify-center mb-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3 max-w-xs shadow-sm">
              <div className="flex items-center space-x-2">
                <div className="w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-xs">🔒</span>
                </div>
                <p className="text-xs text-yellow-800 leading-relaxed">
                  Los mensajes se eliminan automáticamente después de 15 días por seguridad
                </p>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}>
                  <div className="max-w-xs">
                    <Skeleton className="h-12 w-48 rounded-xl" />
                    <Skeleton className="h-3 w-16 mt-1" />
                  </div>
                </div>
              ))}
            </div>
          ) : messages && Array.isArray(messages) && messages.length > 0 ? (
            <div className="space-y-4">
              {messages.map((msg: Mensaje) => {
                const isUser = msg.remitenteId === userId;
                return (
                  <div key={msg.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-xs lg:max-w-md ${isUser ? "order-2" : "order-1"}`}>
                      <div className={`rounded-2xl px-4 py-2 shadow-sm ${
                        isUser 
                          ? "bg-blue-600 text-white rounded-br-md" 
                          : "bg-white border rounded-bl-md"
                      }`}>
                        {/* Contenido del mensaje según tipo */}
                        {msg.tipo === "imagen" && msg.archivoUrl && (
                          <div className="mb-2">
                            <img 
                              src={msg.archivoUrl} 
                              alt="Imagen compartida" 
                              className="rounded-lg max-w-full h-auto cursor-pointer"
                              onClick={() => window.open(msg.archivoUrl, '_blank')}
                            />
                          </div>
                        )}

                        {msg.tipo === "video" && msg.archivoUrl && (
                          <div className="mb-2 relative">
                            <video 
                              src={msg.archivoUrl} 
                              controls 
                              className="rounded-lg max-w-full h-auto"
                              style={{ maxHeight: '200px' }}
                              preload="metadata"
                              playsInline
                            >
                              Tu navegador no soporta videos
                            </video>
                          </div>
                        )}

                        {isAudioFile(msg) && (
                          <div className={`mb-2 rounded-lg p-3 ${isUser ? 'bg-blue-500/20' : 'bg-gray-50 dark:bg-gray-800'}`}>
                            <AudioWaveform 
                              audioUrl={msg.archivoUrl} 
                              isUser={isUser}
                              fileName={msg.nombreArchivo}
                            />
                            {(msg.nombreArchivo || msg.tamañoArchivo) && (
                              <div className="flex items-center justify-between mt-2">
                                <p className={`text-xs ${isUser ? 'text-white/70' : 'text-gray-600 dark:text-gray-400'}`}>
                                  {msg.nombreArchivo?.includes('grabacion-') ? 'Nota de voz' : msg.nombreArchivo}
                                </p>
                                {msg.tamañoArchivo && (
                                  <p className={`text-xs ${isUser ? 'text-white/60' : 'text-gray-500'}`}>
                                    {formatFileSize(msg.tamañoArchivo)}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Renderizado para documentos */}
                        {(msg.tipo === "documento" || (msg.archivoUrl && msg.archivoUrl.match(/\.(pdf|txt|doc|docx|xls|xlsx)$/i))) && (
                          <div className="mb-2 bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                <span className="text-green-600 text-sm">📄</span>
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                  {msg.nombreArchivo || "Documento"}
                                </p>
                                {msg.tamañoArchivo && (
                                  <p className="text-xs text-gray-500">{formatFileSize(msg.tamañoArchivo)}</p>
                                )}
                              </div>
                              <a
                                href={msg.archivoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 p-1"
                                title="Descargar documento"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            </div>
                          </div>
                        )}

                        {/* Solo mostrar mensaje de texto si no es un archivo multimedia o documento */}
                        {msg.mensaje && !msg.tipo.match(/^(imagen|video|documento)$/) && (
                          <p className="text-sm whitespace-pre-wrap break-words">{msg.mensaje}</p>
                        )}
                        
                        {/* Solo mostrar mensaje para videos si hay contenido adicional al nombre del archivo */}
                        {msg.tipo === "video" && msg.mensaje && msg.mensaje !== msg.nombreArchivo && msg.mensaje.trim() !== "" && (
                          <p className="text-sm whitespace-pre-wrap break-words mt-2">{msg.mensaje}</p>
                        )}
                        
                        {/* Solo mostrar mensaje para documentos si hay contenido adicional al nombre del archivo */}
                        {msg.tipo === "documento" && msg.mensaje && msg.mensaje !== msg.nombreArchivo && msg.mensaje.trim() !== "" && (
                          <p className="text-sm whitespace-pre-wrap break-words mt-2">{msg.mensaje}</p>
                        )}
                      </div>
                      <p className={`text-xs text-muted-foreground mt-1 ${isUser ? "text-right" : "text-left"}`}>
                        {formatMessageTime(msg.fechaEnvio)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground text-sm">No hay mensajes aún</p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* File Preview */}
        {selectedFile && (
          <div className="px-4 py-2 border-t bg-gray-50">
            <div className="flex items-center space-x-3">
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="w-12 h-12 object-cover rounded" />
              ) : selectedFile?.type.startsWith('audio/') || selectedFile?.name.includes('grabacion-') ? (
                <div className="w-12 h-12 bg-green-100 rounded flex items-center justify-center">
                  <Mic className="w-6 h-6 text-green-600" />
                </div>
              ) : selectedFile?.type.startsWith('video/') ? (
                <div className="w-12 h-12 bg-purple-100 rounded flex items-center justify-center">
                  <Video className="w-6 h-6 text-purple-600" />
                </div>
              ) : (
                <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                  <Paperclip className="w-6 h-6 text-gray-500" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {selectedFile?.name.includes('grabacion-') ? 'Nota de voz' : selectedFile.name}
                </p>
                <p className="text-xs text-gray-500">{formatFileSize(selectedFile.size)}</p>
                {selectedFile?.type.startsWith('audio/') && (
                  <p className="text-xs text-green-600">🎵 Audio listo para enviar</p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={removeSelectedFile}
                className="p-1"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t">
          {/* Interfaz de grabación activa */}
          {isRecording && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-red-700 font-medium">Grabando...</span>
                  <span className="text-red-600 font-mono">{formatRecordingTime(recordingTime)}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={cancelRecording}
                    className="text-gray-600 hover:text-gray-800"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={stopRecording}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    <Square className="w-4 h-4 mr-1" />
                    Detener
                  </Button>
                </div>
              </div>
              <div className="mt-2 text-xs text-red-600">
                🎙️ Mantén presionado el micrófono o haz clic en "Detener" cuando termines
              </div>
            </div>
          )}

          <div className="flex items-end space-x-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*,audio/*,.pdf,.txt,.doc,.docx,.xls,.xlsx"
              onChange={handleFileSelect}
              className="hidden"
              multiple={false}
            />

            {!isRecording && (
              <div className="flex items-center space-x-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = "image/*";
                      fileInputRef.current.click();
                    }
                  }}
                  disabled={uploadFileMutation.isPending || isRecording}
                  className="p-2"
                  title="Subir imagen"
                >
                  <Image className="w-4 h-4" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = "video/*";
                      fileInputRef.current.click();
                    }
                  }}
                  disabled={uploadFileMutation.isPending || isRecording}
                  className="p-2"
                  title="Subir video"
                >
                  <Video className="w-4 h-4" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={startRecording}
                  disabled={uploadFileMutation.isPending}
                  className="p-2 hover:bg-green-100 hover:text-green-600"
                  title="Grabar nota de voz"
                >
                  <Mic className="w-4 h-4" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = ".pdf,.txt,.doc,.docx,.xls,.xlsx,application/pdf,text/plain,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
                      fileInputRef.current.click();
                    }
                  }}
                  disabled={uploadFileMutation.isPending || isRecording}
                  className="p-2"
                  title="Subir documento (PDF, TXT, DOC, DOCX, XLS, XLSX)"
                >
                  <Paperclip className="w-4 h-4" />
                </Button>
              </div>
            )}

            <div className="flex-1">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={isRecording ? "Grabando audio..." : "Escribe un mensaje..."}
                disabled={sendMessageMutation.isPending || uploadFileMutation.isPending || isRecording}
                className="resize-none"
              />
            </div>

            {!isRecording && (
              <Button
                onClick={handleSendMessage}
                disabled={(!message.trim() && !selectedFile) || sendMessageMutation.isPending || uploadFileMutation.isPending}
                className="px-3"
              >
                <Send className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}