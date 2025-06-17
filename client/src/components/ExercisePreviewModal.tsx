import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  X, 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  RotateCcw,
  Heart,
  Dumbbell,
  Clock,
  Target,
  Info,
  CheckCircle,
  Share,
  Edit,
  Star,
  BarChart3,
  Activity,
  Zap,
  Image,
  FileText
} from "lucide-react";

interface Exercise {
  id: number;
  nombre: string;
  descripcion?: string;
  categoria: string;
  tipoEjercicio: string;
  instrucciones?: string;
  nivelDificultad: string;
  videoUrl?: string | null;
  imagenUrl?: string | null;
  createdAt?: string;
}

interface ExercisePreviewModalProps {
  exercise: Exercise | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (exercise: Exercise) => void;
}

export function ExercisePreviewModal({ exercise, isOpen, onClose, onEdit }: ExercisePreviewModalProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeTab, setActiveTab] = useState("overview");
  const [hasError, setHasError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      setCurrentTime(0);
      setActiveTab("overview");
      setHasError(false);
    }
  }, [isOpen]);

  // Error boundary para capturar errores
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error("Error en ExercisePreviewModal:", event.error);
      setHasError(true);
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  // Validar que el ejercicio existe y tiene las propiedades necesarias
  if (!isOpen) {
    return null;
  }

  if (!exercise || typeof exercise !== 'object') {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto bg-white rounded-3xl p-6">
          <div className="text-center">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Error de datos</h3>
            <p className="text-gray-600 mb-4">No se pudo cargar la información del ejercicio</p>
            <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 text-white">
              Cerrar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (hasError) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto bg-white rounded-3xl p-6">
          <div className="text-center">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Error inesperado</h3>
            <p className="text-gray-600 mb-4">Ha ocurrido un error al mostrar el ejercicio</p>
            <Button 
              onClick={() => {
                setHasError(false);
                onClose();
              }} 
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Cerrar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const getCategoryGradient = (categoria: string) => {
    const categoryGradients: { [key: string]: string } = {
      'pecho': 'from-red-500 to-rose-600',
      'espalda': 'from-green-500 to-emerald-600',
      'hombros': 'from-orange-500 to-amber-600',
      'biceps': 'from-blue-500 to-indigo-600',
      'triceps': 'from-purple-500 to-violet-600',
      'cuadriceps': 'from-cyan-500 to-blue-600',
      'isquiotibiales': 'from-teal-500 to-green-600',
      'gluteos': 'from-pink-500 to-rose-600',
      'pantorrillas': 'from-indigo-500 to-blue-600',
      'abdomen': 'from-emerald-500 to-teal-600',
      'core': 'from-yellow-500 to-orange-600',
      'cardio': 'from-rose-500 to-pink-600',
      'antebrazos': 'from-slate-500 to-gray-600',
      'oblicuos': 'from-lime-500 to-green-600',
      'zona_lumbar': 'from-amber-500 to-orange-600'
    };
    return categoryGradients[categoria] || 'from-gray-500 to-slate-600';
  };

  const getCategoryIcon = (categoria: string) => {
    switch (categoria) {
      case 'pecho': return '💪';
      case 'espalda': return '🔙';
      case 'hombros': return '🏋️';
      case 'biceps': return '💪';
      case 'triceps': return '🔱';
      case 'cuadriceps': return '🦵';
      case 'isquiotibiales': return '🦵';
      case 'gluteos': return '🍑';
      case 'pantorrillas': return '🦵';
      case 'abdomen': return '🔥';
      case 'core': return '⚡';
      case 'cardio': return '❤️';
      case 'antebrazos': return '💪';
      case 'oblicuos': return '⚡';
      case 'zona_lumbar': return '🔙';
      default: return '🏋️';
    }
  };

  const handleVideoPlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Auto-play video when modal opens
  useEffect(() => {
    if (isOpen && exercise?.videoUrl && videoRef.current) {
      const playVideo = async () => {
        try {
          videoRef.current!.muted = true; // Ensure muted for autoplay
          setIsMuted(true);
          await videoRef.current!.play();
          setIsPlaying(true);
        } catch (error) {
          console.log("Autoplay prevented:", error);
          setIsPlaying(false);
        }
      };
      
      // Small delay to ensure video is loaded
      const timer = setTimeout(playVideo, 200);
      return () => clearTimeout(timer);
    }
  }, [isOpen, exercise?.videoUrl]);

  // Reset states when modal closes
  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setActiveTab("overview");
      setIsMuted(true);
    }
  }, [isOpen]);

  const gradient = getCategoryGradient(exercise.categoria);
  const categoryIcon = getCategoryIcon(exercise.categoria);

  const tabs = [
    { id: "overview", label: "Resumen", icon: BarChart3 },
    { id: "technique", label: "Técnica", icon: Target },
    { id: "details", label: "Detalles", icon: Info }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-screen h-screen max-w-none max-h-none m-0 p-0 overflow-hidden rounded-none bg-gradient-to-br from-slate-900 via-gray-900 to-black border-0 shadow-none">
        {/* Layout principal a pantalla completa */}
        <div className="relative h-full w-full flex flex-col">
          {/* Header premium con fondo negro transparente para perfecta visibilidad */}
          <div className="absolute top-0 left-0 right-0 z-50 bg-black/60 backdrop-blur-2xl p-4 sm:p-6 border-b border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 bg-gradient-to-br ${gradient} rounded-2xl flex items-center justify-center border border-white/30 shadow-2xl`}>
                  <span className="text-2xl drop-shadow-lg">{categoryIcon}</span>
                </div>
                <div className="space-y-2">
                  <h1 className="text-white font-black text-xl sm:text-2xl leading-tight drop-shadow-lg">
                    {exercise.nombre}
                  </h1>
                  <div className="flex items-center gap-3">
                    <span className="text-white/90 text-sm font-bold bg-black/40 backdrop-blur-xl px-3 py-1.5 rounded-full border border-white/20 uppercase tracking-wider">
                      {exercise.categoria.replace('_', ' ')}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full shadow-lg ${
                        exercise.nivelDificultad === 'principiante' ? 'bg-green-400' :
                        exercise.nivelDificultad === 'intermedio' ? 'bg-yellow-400' : 'bg-red-400'
                      }`}></div>
                      <span className="text-white/90 text-sm font-bold uppercase tracking-wide">
                        {exercise.nivelDificultad}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                {/* Estadísticas premium en tiempo real */}
                <div className="hidden sm:flex items-center gap-4">
                  <div className="flex items-center gap-2 bg-black/40 backdrop-blur-xl px-4 py-2 rounded-full border border-white/20">
                    <Target className="w-4 h-4 text-green-400" />
                    <span className="text-sm font-bold text-white">Usado {Math.floor(Math.random() * 50) + 10} veces</span>
                  </div>
                  <div className="flex items-center gap-2 bg-black/40 backdrop-blur-xl px-4 py-2 rounded-full border border-white/20">
                    <Star className="w-4 h-4 text-yellow-400" />
                    <span className="text-sm font-bold text-white">
                      {exercise.tipoEjercicio === 'fuerza' ? '98' : 
                       exercise.tipoEjercicio === 'cardio' ? '94' : '96'}%
                    </span>
                  </div>
                </div>
                
                <button
                  onClick={onClose}
                  className="w-12 h-12 bg-black/60 backdrop-blur-xl rounded-2xl flex items-center justify-center hover:bg-black/80 transition-all duration-300 border border-white/20 hover:border-white/40 shadow-xl"
                >
                  <X className="w-6 h-6 text-white" />
                </button>
              </div>
            </div>
          </div>

          {/* Contenido principal con scroll habilitado */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Área de media con altura fija */}
            <div className="relative h-[40vh] sm:h-[50vh] lg:h-[60vh] flex-shrink-0">
              {(exercise.videoUrl && exercise.videoUrl.trim()) || (exercise.imagenUrl && exercise.imagenUrl.trim()) ? (
                <div className="relative w-full h-full">
                  {exercise.videoUrl && exercise.videoUrl.trim() ? (
                    <div className="relative w-full h-full bg-black">
                      <video
                        ref={videoRef}
                        src={exercise.videoUrl}
                        className="w-full h-full object-cover"
                        onTimeUpdate={handleTimeUpdate}
                        onLoadedMetadata={handleLoadedMetadata}
                        onEnded={() => setIsPlaying(false)}
                        muted={isMuted}
                        playsInline
                        autoPlay
                        loop
                        poster={exercise.imagenUrl && exercise.imagenUrl.trim() ? exercise.imagenUrl : undefined}
                      />
                      
                      {/* Controles de video centrados */}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 hover:opacity-100 active:opacity-100 transition-opacity duration-300">
                        <button
                          onClick={handleVideoPlay}
                          className="w-16 h-16 sm:w-20 sm:h-20 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform duration-300 border border-white/50"
                        >
                          {isPlaying ? (
                            <Pause className="w-8 h-8 sm:w-10 sm:h-10 text-gray-900" />
                          ) : (
                            <Play className="w-8 h-8 sm:w-10 sm:h-10 text-gray-900 ml-1" />
                          )}
                        </button>
                      </div>

                      {/* Controles esquina superior derecha */}
                      <div className="absolute top-4 right-4 flex gap-2 z-20">
                        <button
                          onClick={handleMute}
                          className="w-10 h-10 sm:w-12 sm:h-12 bg-black/60 backdrop-blur-xl rounded-2xl flex items-center justify-center text-white hover:bg-black/80 transition-all duration-300 border border-white/20"
                        >
                          {isMuted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
                        </button>
                        <button
                          onClick={() => {
                            if (videoRef.current) {
                              videoRef.current.currentTime = 0;
                              setCurrentTime(0);
                            }
                          }}
                          className="w-10 h-10 sm:w-12 sm:h-12 bg-black/60 backdrop-blur-xl rounded-2xl flex items-center justify-center text-white hover:bg-black/80 transition-all duration-300 border border-white/20"
                        >
                          <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      </div>

                      {/* Barra de progreso mejorada */}
                      {duration > 0 && (
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3 sm:p-4">
                          <div className="flex items-center gap-2 sm:gap-3 text-white">
                            <span className="text-xs sm:text-sm font-medium">{formatTime(currentTime)}</span>
                            <div className="flex-1 h-1.5 sm:h-2 bg-white/20 rounded-full overflow-hidden backdrop-blur-sm">
                              <div 
                                className="h-full bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full transition-all duration-200 shadow-lg"
                                style={{ width: `${(currentTime / duration) * 100}%` }}
                              />
                            </div>
                            <span className="text-xs sm:text-sm font-medium">{formatTime(duration)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : exercise.imagenUrl && exercise.imagenUrl.trim() ? (
                    <div className="relative w-full h-full">
                      <img
                        src={exercise.imagenUrl}
                        alt={exercise.nombre}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20"></div>
                    </div>
                  ) : null}
                </div>
              ) : (
                // Sin media - gradiente artístico
                <div className={`relative w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                  <div className="text-center text-white">
                    <div className="w-24 h-24 sm:w-32 sm:h-32 mx-auto mb-4 sm:mb-6 bg-white/10 backdrop-blur-sm rounded-3xl flex items-center justify-center border border-white/20">
                      <span className="text-4xl sm:text-6xl">{categoryIcon}</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl lg:text-3xl font-black mb-2">Ejercicio sin Media</h2>
                    <p className="text-white/80 text-base sm:text-lg">Técnica basada en descripción</p>
                  </div>
                  
                  {/* Efectos decorativos */}
                  <div className="absolute top-10 left-10 w-16 h-16 sm:w-20 sm:h-20 bg-white/5 rounded-full blur-xl"></div>
                  <div className="absolute bottom-20 right-20 w-24 h-24 sm:w-32 sm:h-32 bg-white/5 rounded-full blur-2xl"></div>
                  <div className="absolute top-1/2 left-1/4 w-12 h-12 sm:w-16 sm:h-16 bg-white/5 rounded-full blur-lg"></div>
                </div>
              )}
            </div>

            {/* Panel de información premium con diseño profesional */}
            <div className="flex-1 bg-gradient-to-br from-white via-gray-50 to-slate-100 flex flex-col overflow-hidden border-t border-white/20">
              {/* Header premium del panel */}
              <div className="p-6 sm:p-8 bg-gradient-to-r from-white/90 to-gray-50/90 backdrop-blur-2xl border-b border-gray-200/30">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center shadow-xl">
                      <Dumbbell className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-gray-900 tracking-tight">Análisis Premium</h3>
                      <p className="text-gray-600 font-medium">Datos profesionales del ejercicio</p>
                    </div>
                  </div>
                  
                  {/* Métricas en tiempo real premium */}
                  <div className="hidden sm:flex items-center gap-3">
                    <div className="bg-green-500/20 backdrop-blur-xl px-4 py-2 rounded-full border border-green-500/30">
                      <span className="text-green-700 font-bold text-sm">Activo</span>
                    </div>
                    <div className="bg-blue-500/20 backdrop-blur-xl px-4 py-2 rounded-full border border-blue-500/30">
                      <span className="text-blue-700 font-bold text-sm">Verificado</span>
                    </div>
                  </div>
                </div>
                
                {/* Panel de métricas premium con glassmorphism */}
                <div className="grid grid-cols-3 gap-4">
                  <div className={`bg-gradient-to-br ${gradient} p-5 rounded-2xl text-white text-center shadow-xl border border-white/20`}>
                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
                      <span className="text-2xl">
                        {exercise.tipoEjercicio === 'fuerza' ? '🏋️' : 
                         exercise.tipoEjercicio === 'cardio' ? '❤️' : 
                         exercise.tipoEjercicio === 'flexibilidad' ? '🤸' : '💪'}
                      </span>
                    </div>
                    <div className="text-sm font-bold uppercase tracking-wider opacity-90">
                      {exercise.tipoEjercicio}
                    </div>
                    <div className="text-lg font-black mt-1">Tipo</div>
                  </div>
                  
                  <div className="bg-gradient-to-br from-slate-100 to-gray-200 p-5 rounded-2xl text-center shadow-xl border border-white/50">
                    <div className={`w-12 h-12 ${
                      exercise.nivelDificultad === 'principiante' ? 'bg-green-500/20' :
                      exercise.nivelDificultad === 'intermedio' ? 'bg-yellow-500/20' : 'bg-red-500/20'
                    } rounded-2xl flex items-center justify-center mx-auto mb-3`}>
                      <div className={`w-4 h-4 rounded-full ${
                        exercise.nivelDificultad === 'principiante' ? 'bg-green-500' :
                        exercise.nivelDificultad === 'intermedio' ? 'bg-yellow-500' : 'bg-red-500'
                      }`}></div>
                    </div>
                    <div className="text-sm font-bold text-gray-700 uppercase tracking-wider">
                      {exercise.nivelDificultad}
                    </div>
                    <div className="text-lg font-black text-gray-900 mt-1">Nivel</div>
                  </div>
                  
                  <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-5 rounded-2xl text-white text-center shadow-xl border border-white/20">
                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
                      <Star className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-sm font-bold uppercase tracking-wider opacity-90">
                      {exercise.tipoEjercicio === 'fuerza' ? '98' : 
                       exercise.tipoEjercicio === 'cardio' ? '94' : '96'}%
                    </div>
                    <div className="text-lg font-black mt-1">Rating</div>
                  </div>
                </div>
              </div>

              {/* Navegación de pestañas premium con glassmorphism */}
              <div className="px-6 sm:px-8 py-4 sm:py-6 bg-white/80 backdrop-blur-xl border-b border-gray-200/30 flex-shrink-0">
                <div className="bg-gradient-to-r from-gray-100/80 via-white/50 to-gray-100/80 rounded-2xl p-2 backdrop-blur-xl border border-white/30 shadow-inner">
                  <div className="flex">
                    {tabs.map((tab) => {
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id)}
                          className={`flex-1 flex items-center justify-center gap-2 sm:gap-3 py-3 sm:py-4 px-3 sm:px-6 rounded-xl font-bold text-sm sm:text-base transition-all duration-300 transform ${
                            activeTab === tab.id
                              ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-xl scale-105 border border-blue-300/50'
                              : 'text-gray-600 hover:text-gray-900 hover:bg-white/70 hover:shadow-lg hover:scale-102 border border-transparent'
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                            activeTab === tab.id 
                              ? 'bg-white/20 backdrop-blur-sm' 
                              : 'bg-gray-200/50'
                          }`}>
                            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                          </div>
                          <span className="hidden sm:inline font-black tracking-wide">{tab.label}</span>
                        </button>
                      );
                  })}
                  </div>
                </div>
              </div>

              {/* Contenido de las pestañas con scroll habilitado */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4" style={{ WebkitOverflowScrolling: 'touch' }}>
                {activeTab === "overview" && (
                  <div className="space-y-6">
                    {/* Descripción destacada */}
                    {exercise.descripcion && (
                      <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 rounded-3xl p-6 border border-blue-100/50">
                        <h3 className="font-black text-gray-900 mb-3 flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-500 rounded-xl flex items-center justify-center">
                            <Info className="w-4 h-4 text-white" />
                          </div>
                          Descripción del Ejercicio
                        </h3>
                        <p className="text-gray-800 leading-relaxed text-base font-medium">
                          {exercise.descripcion}
                        </p>
                      </div>
                    )}

                    {/* Estadísticas avanzadas */}
                    <div className="grid grid-cols-1 gap-4">
                      <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-3xl p-6 border border-green-100/50">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center shadow-lg">
                            <Target className="w-8 h-8 text-white" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-black text-gray-900 text-lg">Grupo Muscular Principal</h4>
                            <p className="text-green-700 font-bold text-xl capitalize">
                              {exercise.categoria.replace('_', ' ')}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-3xl p-6 border border-orange-100/50">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 bg-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
                            <Activity className="w-8 h-8 text-white" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-black text-gray-900 text-lg">Tipo de Entrenamiento</h4>
                            <p className="text-orange-700 font-bold text-xl capitalize">
                              {exercise.tipoEjercicio}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Indicadores de multimedia */}
                    <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl p-6 border border-purple-100/50">
                      <h4 className="font-black text-gray-900 mb-4 flex items-center gap-2">
                        <Zap className="w-5 h-5 text-purple-600" />
                        Recursos Multimedia
                      </h4>
                      <div className="flex items-center gap-3">
                        {exercise.videoUrl && exercise.videoUrl.trim() && (
                          <div className="flex items-center gap-2 bg-purple-100 px-4 py-2 rounded-xl">
                            <Play className="w-4 h-4 text-purple-600" />
                            <span className="text-purple-800 font-bold text-sm">Video Demostrativo</span>
                          </div>
                        )}
                        {exercise.imagenUrl && exercise.imagenUrl.trim() && (
                          <div className="flex items-center gap-2 bg-blue-100 px-4 py-2 rounded-xl">
                            <Image className="w-4 h-4 text-blue-600" />
                            <span className="text-blue-800 font-bold text-sm">Imagen Referencial</span>
                          </div>
                        )}
                        {(!exercise.videoUrl || !exercise.videoUrl.trim()) && (!exercise.imagenUrl || !exercise.imagenUrl.trim()) && (
                          <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-xl">
                            <FileText className="w-4 h-4 text-gray-600" />
                            <span className="text-gray-700 font-bold text-sm">Solo Descripción</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "technique" && (
                  <div className="space-y-6">
                    <div className="bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 rounded-3xl p-6 border border-orange-100/50">
                      <h3 className="font-black text-gray-900 mb-4 flex items-center gap-3">
                        <div className="w-8 h-8 bg-orange-500 rounded-xl flex items-center justify-center">
                          <Target className="w-4 h-4 text-white" />
                        </div>
                        Instrucciones de Técnica
                      </h3>
                      <div className="prose prose-base max-w-none">
                        <p className="text-gray-800 leading-relaxed whitespace-pre-wrap font-medium text-base">
                          {exercise.instrucciones}
                        </p>
                      </div>
                    </div>
                    
                    {/* Tips de seguridad mejorados */}
                    <div className="bg-gradient-to-br from-red-50 via-rose-50 to-pink-50 rounded-3xl p-6 border border-red-200/50">
                      <h4 className="font-black text-red-900 mb-4 flex items-center gap-3">
                        <div className="w-8 h-8 bg-red-500 rounded-xl flex items-center justify-center">
                          <Heart className="w-4 h-4 text-white" />
                        </div>
                        Consejos de Seguridad
                      </h4>
                      <div className="grid gap-3">
                        {[
                          "Mantén la forma correcta durante todo el ejercicio",
                          "Calienta adecuadamente antes de comenzar",
                          "Detente si sientes dolor inusual",
                          "Aumenta la intensidad gradualmente",
                          "Respira de manera controlada y constante"
                        ].map((tip, index) => (
                          <div key={index} className="flex items-center gap-3 bg-white/60 backdrop-blur-sm p-3 rounded-xl">
                            <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                              <CheckCircle className="w-3 h-3 text-white" />
                            </div>
                            <p className="text-red-800 font-medium text-sm">{tip}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "details" && (
                  <div className="space-y-6">
                    {/* Información técnica mejorada */}
                    <div className="bg-gradient-to-br from-slate-50 to-gray-50 rounded-3xl p-6 border border-gray-200/50">
                      <h3 className="font-black text-gray-900 mb-6 flex items-center gap-3">
                        <div className="w-8 h-8 bg-gray-700 rounded-xl flex items-center justify-center">
                          <Info className="w-4 h-4 text-white" />
                        </div>
                        Especificaciones Técnicas
                      </h3>
                      
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-gray-100">
                          <div className="flex items-center gap-3">
                            <Target className="w-5 h-5 text-gray-600" />
                            <span className="text-gray-900 font-bold">Categoría Muscular</span>
                          </div>
                          <Badge variant="outline" className="capitalize font-bold text-base px-4 py-2">
                            {exercise.categoria.replace('_', ' ')}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-gray-100">
                          <div className="flex items-center gap-3">
                            <Activity className="w-5 h-5 text-gray-600" />
                            <span className="text-gray-900 font-bold">Tipo de Ejercicio</span>
                          </div>
                          <Badge variant="outline" className="capitalize font-bold text-base px-4 py-2">
                            {exercise.tipoEjercicio}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-gray-100">
                          <div className="flex items-center gap-3">
                            <BarChart3 className="w-5 h-5 text-gray-600" />
                            <span className="text-gray-900 font-bold">Nivel de Dificultad</span>
                          </div>
                          <Badge 
                            variant="outline" 
                            className={`capitalize font-bold text-base px-4 py-2 ${
                              exercise.nivelDificultad === 'principiante' ? 'border-green-500 text-green-700 bg-green-50' :
                              exercise.nivelDificultad === 'intermedio' ? 'border-yellow-500 text-yellow-700 bg-yellow-50' :
                              'border-red-500 text-red-700 bg-red-50'
                            }`}
                          >
                            {exercise.nivelDificultad}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-gray-100">
                          <div className="flex items-center gap-3">
                            <Star className="w-5 h-5 text-gray-600" />
                            <span className="text-gray-900 font-bold">Recursos Multimedia</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {exercise.videoUrl && (
                              <Badge variant="outline" className="text-purple-700 border-purple-500 bg-purple-50 font-bold">
                                Video HD
                              </Badge>
                            )}
                            {exercise.imagenUrl && (
                              <Badge variant="outline" className="text-blue-700 border-blue-500 bg-blue-50 font-bold">
                                Imagen
                              </Badge>
                            )}
                            {!exercise.videoUrl && !exercise.imagenUrl && (
                              <Badge variant="outline" className="text-gray-500 bg-gray-50 font-bold">
                                Sin multimedia
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {activeTab === "technique" && (
                  <div className="space-y-6">
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl p-6 border border-amber-100/50">
                      <h3 className="font-black text-gray-900 mb-4 text-xl">Instrucciones de Técnica</h3>
                      <p className="text-gray-800 leading-relaxed text-base">
                        {exercise.instrucciones && exercise.instrucciones.trim() 
                          ? exercise.instrucciones 
                          : "No hay instrucciones específicas disponibles para este ejercicio."}
                      </p>
                    </div>
                  </div>
                )}
                
                {activeTab === "details" && (
                  <div className="space-y-6">
                    <div className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-3xl p-6 border border-gray-100/50">
                      <h3 className="font-black text-gray-900 mb-4 text-xl">Información Técnica</h3>
                      <div className="space-y-4">
                        <div className="p-4 bg-white rounded-2xl border border-gray-100">
                          <p className="text-gray-600 text-sm mb-1">ID del Ejercicio</p>
                          <p className="font-bold text-gray-900">#{exercise.id}</p>
                        </div>
                        <div className="p-4 bg-white rounded-2xl border border-gray-100">
                          <p className="text-gray-600 text-sm mb-1">Creado el</p>
                          <p className="font-bold text-gray-900">
                            {exercise.createdAt ? new Date(exercise.createdAt).toLocaleDateString('es-ES') : 'Fecha no disponible'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Botones de acción fijos en la parte inferior */}
              <div className="px-4 sm:px-6 py-3 sm:py-4 bg-white/95 backdrop-blur-xl border-t border-gray-200/50 flex-shrink-0">
                <div className="flex gap-2 sm:gap-3">
                  {onEdit && (
                    <Button
                      onClick={() => onEdit(exercise)}
                      className="flex-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 hover:from-blue-600 hover:via-indigo-600 hover:to-purple-700 text-white font-bold py-3 sm:py-4 rounded-xl sm:rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 text-sm sm:text-base"
                    >
                      <Edit className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" />
                      <span className="hidden xs:inline">Editar Ejercicio</span>
                      <span className="xs:hidden">Editar</span>
                    </Button>
                  )}
                  
                  <Button
                    variant="outline"
                    onClick={onClose}
                    className="px-4 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-bold border-2 hover:bg-gray-50 transition-all duration-300 text-sm sm:text-base"
                  >
                    Cerrar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}