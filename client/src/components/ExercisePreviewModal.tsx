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
  Zap
} from "lucide-react";

interface Exercise {
  id: number;
  nombre: string;
  descripcion?: string;
  categoria: string;
  tipoEjercicio: string;
  instrucciones: string;
  nivelDificultad: string;
  videoUrl?: string;
  imagenUrl?: string;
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
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      setCurrentTime(0);
      setActiveTab("overview");
    }
  }, [isOpen]);

  if (!exercise) return null;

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

  const gradient = getCategoryGradient(exercise.categoria);
  const categoryIcon = getCategoryIcon(exercise.categoria);

  const tabs = [
    { id: "overview", label: "Resumen", icon: BarChart3 },
    { id: "technique", label: "Técnica", icon: Target },
    { id: "details", label: "Detalles", icon: Info }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto p-0 overflow-hidden rounded-3xl bg-white border-0 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header con imagen/video */}
        <div className="relative">
          {exercise.videoUrl || exercise.imagenUrl ? (
            <div className="relative h-64 overflow-hidden">
              {exercise.videoUrl ? (
                <div className="relative w-full h-full">
                  <video
                    ref={videoRef}
                    src={exercise.videoUrl}
                    className="w-full h-full object-cover"
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onEnded={() => setIsPlaying(false)}
                    muted={isMuted}
                    playsInline
                  />
                  
                  {/* Controles de video superpuestos */}
                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-300">
                    <button
                      onClick={handleVideoPlay}
                      className="w-16 h-16 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-xl hover:scale-110 transition-transform duration-200"
                    >
                      {isPlaying ? (
                        <Pause className="w-8 h-8 text-gray-900" />
                      ) : (
                        <Play className="w-8 h-8 text-gray-900 ml-1" />
                      )}
                    </button>
                  </div>

                  {/* Controles de audio */}
                  <div className="absolute bottom-4 right-4">
                    <button
                      onClick={handleMute}
                      className="w-10 h-10 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-black/70 transition-colors"
                    >
                      {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Barra de progreso */}
                  {duration > 0 && (
                    <div className="absolute bottom-0 left-0 right-0 bg-black/30 p-3">
                      <div className="flex items-center gap-2 text-white text-sm">
                        <span>{formatTime(currentTime)}</span>
                        <div className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-white rounded-full transition-all duration-200"
                            style={{ width: `${(currentTime / duration) * 100}%` }}
                          />
                        </div>
                        <span>{formatTime(duration)}</span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <img
                  src={exercise.imagenUrl}
                  alt={exercise.nombre}
                  className="w-full h-full object-cover"
                />
              )}

              {/* Overlay con gradiente */}
              <div className={`absolute inset-0 bg-gradient-to-t ${gradient} opacity-60`}></div>

              {/* Contenido superpuesto */}
              <div className="absolute inset-0 p-6 flex flex-col justify-between text-white">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/30">
                      <span className="text-2xl">{categoryIcon}</span>
                    </div>
                    <div>
                      <div className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full border border-white/30 mb-2">
                        <span className="text-sm font-bold uppercase tracking-wide">
                          {exercise.categoria.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${
                          exercise.nivelDificultad === 'principiante' ? 'bg-green-400' :
                          exercise.nivelDificultad === 'intermedio' ? 'bg-yellow-400' : 'bg-red-400'
                        }`}></div>
                        <span className="text-sm font-bold uppercase">
                          {exercise.nivelDificultad}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={onClose}
                    className="w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/50 transition-colors"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>

                <div>
                  <h1 className="text-2xl font-black leading-tight mb-2">
                    {exercise.nombre}
                  </h1>
                  {exercise.descripcion && (
                    <p className="text-white/90 text-sm leading-relaxed line-clamp-2">
                      {exercise.descripcion}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            // Sin imagen/video - usar gradiente
            <div className={`bg-gradient-to-br ${gradient} h-64 p-6 text-white relative overflow-hidden`}>
              <div className="absolute top-4 right-4 opacity-20">
                <div className="grid grid-cols-3 gap-1">
                  {Array.from({length: 9}).map((_, i) => (
                    <div key={i} className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  ))}
                </div>
              </div>

              <div className="relative z-10 h-full flex flex-col justify-between">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/30">
                      <span className="text-2xl">{categoryIcon}</span>
                    </div>
                    <div>
                      <div className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full border border-white/30 mb-2">
                        <span className="text-sm font-bold uppercase tracking-wide">
                          {exercise.categoria.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${
                          exercise.nivelDificultad === 'principiante' ? 'bg-green-400' :
                          exercise.nivelDificultad === 'intermedio' ? 'bg-yellow-400' : 'bg-red-400'
                        }`}></div>
                        <span className="text-sm font-bold uppercase">
                          {exercise.nivelDificultad}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={onClose}
                    className="w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/50 transition-colors"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>

                <div>
                  <h1 className="text-2xl font-black leading-tight mb-2">
                    {exercise.nombre}
                  </h1>
                  {exercise.descripcion && (
                    <p className="text-white/90 text-sm leading-relaxed">
                      {exercise.descripcion}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navegación de pestañas */}
        <div className="px-6 pt-6">
          <div className="flex bg-gray-100 rounded-2xl p-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-medium text-sm transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Contenido de las pestañas */}
        <div className="px-6 pb-6">
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Métricas principales */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-4 text-center">
                  <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <Dumbbell className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-lg font-black text-gray-900 capitalize">
                    {exercise.tipoEjercicio}
                  </div>
                  <div className="text-sm text-gray-600 font-medium">Tipo de ejercicio</div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-4 text-center">
                  <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <Target className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-lg font-black text-gray-900 capitalize">
                    {exercise.categoria.replace('_', ' ')}
                  </div>
                  <div className="text-sm text-gray-600 font-medium">Grupo muscular</div>
                </div>
              </div>

              {/* Descripción */}
              {exercise.descripcion && (
                <div className="bg-gray-50 rounded-2xl p-4">
                  <h3 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <Info className="w-4 h-4" />
                    Descripción
                  </h3>
                  <p className="text-gray-700 leading-relaxed text-sm">
                    {exercise.descripcion}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "technique" && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl p-4">
                <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Target className="w-5 h-5 text-orange-600" />
                  Instrucciones de Técnica
                </h3>
                <div className="prose prose-sm max-w-none">
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {exercise.instrucciones}
                  </p>
                </div>
              </div>
              
              {/* Tips de seguridad */}
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                <h4 className="font-bold text-red-800 mb-2 flex items-center gap-2">
                  <Heart className="w-4 h-4" />
                  Consejos de Seguridad
                </h4>
                <ul className="text-red-700 text-sm space-y-1">
                  <li>• Mantén la forma correcta durante todo el ejercicio</li>
                  <li>• Calienta adecuadamente antes de comenzar</li>
                  <li>• Detente si sientes dolor inusual</li>
                  <li>• Aumenta la intensidad gradualmente</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === "details" && (
            <div className="space-y-4">
              {/* Información técnica */}
              <div className="space-y-3">
                <div className="flex items-center justify-between py-3 border-b border-gray-200">
                  <span className="text-gray-600 font-medium">Categoría</span>
                  <Badge variant="outline" className="capitalize">
                    {exercise.categoria.replace('_', ' ')}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between py-3 border-b border-gray-200">
                  <span className="text-gray-600 font-medium">Tipo</span>
                  <Badge variant="outline" className="capitalize">
                    {exercise.tipoEjercicio}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between py-3 border-b border-gray-200">
                  <span className="text-gray-600 font-medium">Nivel</span>
                  <Badge 
                    variant="outline" 
                    className={`capitalize ${
                      exercise.nivelDificultad === 'principiante' ? 'border-green-500 text-green-700' :
                      exercise.nivelDificultad === 'intermedio' ? 'border-yellow-500 text-yellow-700' :
                      'border-red-500 text-red-700'
                    }`}
                  >
                    {exercise.nivelDificultad}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between py-3">
                  <span className="text-gray-600 font-medium">Multimedia</span>
                  <div className="flex items-center gap-2">
                    {exercise.videoUrl && (
                      <Badge variant="outline" className="text-purple-700 border-purple-500">
                        Video
                      </Badge>
                    )}
                    {exercise.imagenUrl && (
                      <Badge variant="outline" className="text-blue-700 border-blue-500">
                        Imagen
                      </Badge>
                    )}
                    {!exercise.videoUrl && !exercise.imagenUrl && (
                      <Badge variant="outline" className="text-gray-500">
                        Sin multimedia
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Botones de acción */}
        <div className="px-6 pb-6">
          <div className="flex gap-3">
            {onEdit && (
              <Button
                onClick={() => onEdit(exercise)}
                className="flex-1 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-medium py-3 rounded-xl"
              >
                <Edit className="w-4 h-4 mr-2" />
                Editar Ejercicio
              </Button>
            )}
            
            <Button
              variant="outline"
              onClick={onClose}
              className="px-6 py-3 rounded-xl font-medium"
            >
              Cerrar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}