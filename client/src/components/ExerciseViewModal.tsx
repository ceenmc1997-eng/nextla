
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  X, 
  Clock, 
  Target,
  Zap,
  TrendingUp,
  Activity,
  BookOpen,
  ImageIcon,
  VideoIcon,
  Info
} from "lucide-react";
import { useState, useRef } from "react";

interface ExerciseViewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exercise: any;
}

export function ExerciseViewModal({ 
  open, 
  onOpenChange, 
  exercise 
}: ExerciseViewModalProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{type: 'image' | 'video', url: string} | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fullscreenVideoRef = useRef<HTMLVideoElement>(null);

  const toggleVideoPlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const openFullscreen = (type: 'image' | 'video', url: string) => {
    setFullscreenMedia({ type, url });
    setIsFullscreen(true);
  };

  const closeFullscreen = () => {
    setIsFullscreen(false);
    setFullscreenMedia(null);
    if (fullscreenVideoRef.current) {
      fullscreenVideoRef.current.pause();
    }
  };

  const getDifficultyColor = (level: string) => {
    switch (level) {
      case 'principiante':
        return 'bg-gradient-to-r from-green-500 to-emerald-500';
      case 'intermedio':
        return 'bg-gradient-to-r from-orange-500 to-yellow-500';
      case 'avanzado':
        return 'bg-gradient-to-r from-red-500 to-pink-500';
      default:
        return 'bg-gradient-to-r from-gray-500 to-gray-600';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'fuerza':
        return '💪';
      case 'cardio':
        return '❤️';
      case 'flexibilidad':
        return '🤸';
      case 'resistencia':
        return '⚡';
      default:
        return '🏋️';
    }
  };

  if (!exercise) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-screen h-screen max-w-none max-h-none m-0 p-0 rounded-none border-0 bg-white overflow-hidden flex flex-col">
        {/* Header con imagen/video o placeholder */}
        <div className="relative h-64 sm:h-80 bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden flex-shrink-0">
          {exercise.videoUrl ? (
            <div className="relative w-full h-full bg-black cursor-pointer" onClick={() => openFullscreen('video', exercise.videoUrl)}>
              <video
                ref={videoRef}
                src={exercise.videoUrl}
                className="w-full h-full object-cover"
                onEnded={() => setIsPlaying(false)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                poster=""
                preload="metadata"
              />
              <div className="absolute inset-0 bg-black/20 hover:bg-black/30 text-white transition-all duration-300 flex items-center justify-center">
                <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <div className="w-0 h-0 border-l-[12px] border-l-white border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent ml-1"></div>
                </div>
              </div>
              <div className="absolute top-4 left-4">
                <div className="flex items-center gap-2 bg-black/50 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-sm font-medium">
                  <VideoIcon className="w-4 h-4" />
                  VIDEO DEMOSTRATIVO
                </div>
              </div>
            </div>
          ) : exercise.imagenUrl ? (
            <div className="relative w-full h-full cursor-pointer" onClick={() => openFullscreen('image', exercise.imagenUrl)}>
              <img
                src={exercise.imagenUrl}
                alt={exercise.nombre}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                  console.error('Error cargando imagen:', exercise.imagenUrl);
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  // Mostrar placeholder
                  const parent = target.parentElement;
                  if (parent) {
                    parent.innerHTML = `
                      <div class="flex items-center justify-center h-full bg-gradient-to-br from-gray-200 to-gray-300">
                        <div class="text-center space-y-3">
                          <div class="w-16 h-16 bg-gray-400 rounded-full flex items-center justify-center mx-auto">
                            <svg class="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                            </svg>
                          </div>
                          <p class="text-gray-600 text-sm font-medium">Imagen no disponible</p>
                        </div>
                      </div>
                    `;
                  }
                }}
                onLoad={() => {
                  console.log('Imagen cargada correctamente:', exercise.imagenUrl);
                }}
              />
              <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-all duration-300"></div>
              <div className="absolute top-4 left-4">
                <div className="flex items-center gap-2 bg-black/50 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-sm font-medium">
                  <ImageIcon className="w-4 h-4" />
                  IMAGEN
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full bg-gradient-to-br from-gray-200 to-gray-300">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-gray-400 rounded-full flex items-center justify-center mx-auto">
                  <ImageIcon className="w-8 h-8 text-gray-600" />
                </div>
                <p className="text-gray-600 font-medium">Sin imagen</p>
              </div>
            </div>
          )}

          {/* Botón cerrar */}
          <button
            onClick={() => onOpenChange(false)}
            className="absolute top-4 right-4 w-10 h-10 bg-black/50 hover:bg-black/70 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-all duration-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido scrolleable */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-8">
            {/* Título y badges */}
            <div className="space-y-4">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight">
                {exercise.nombre}
              </h1>
              
              {exercise.descripcion && (
                <p className="text-gray-600 text-base leading-relaxed">
                  {exercise.descripcion}
                </p>
              )}

              {/* Stats cards estilo fitness app */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                      <Target className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-blue-600 uppercase tracking-wide">Músculo</p>
                      <p className="font-bold text-blue-900 capitalize text-sm">{exercise.categoria}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                      <Activity className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-purple-600 uppercase tracking-wide">Tipo</p>
                      <div className="flex items-center gap-1">
                        <span className="text-sm">{getTypeIcon(exercise.tipoEjercicio)}</span>
                        <p className="font-bold text-purple-900 capitalize text-sm">{exercise.tipoEjercicio}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border border-green-100 col-span-2 sm:col-span-1">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-green-600 uppercase tracking-wide">Nivel</p>
                      <p className="font-bold text-green-900 capitalize text-sm">{exercise.nivelDificultad}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-4 border border-orange-100 col-span-2 sm:col-span-1">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                      <Zap className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-orange-600 uppercase tracking-wide">Estado</p>
                      <div className="flex items-center gap-1.5">
                        <div className={`w-2 h-2 rounded-full ${exercise.activo ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                        <p className="font-bold text-orange-900 text-sm">{exercise.activo ? 'Activo' : 'Inactivo'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Dificultad visual */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-5 h-5 text-gray-600" />
                <h3 className="text-lg font-bold text-gray-900">Nivel de Dificultad</h3>
              </div>
              <div className={`${getDifficultyColor(exercise.nivelDificultad)} rounded-xl p-4 text-white`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-lg capitalize">{exercise.nivelDificultad}</p>
                    <p className="text-white/90 text-sm">
                      {exercise.nivelDificultad === 'principiante' && 'Perfecto para comenzar tu journey fitness'}
                      {exercise.nivelDificultad === 'intermedio' && 'Ideal cuando ya tienes experiencia'}
                      {exercise.nivelDificultad === 'avanzado' && 'Para atletas experimentados'}
                    </p>
                  </div>
                  <div className="text-3xl">
                    {exercise.nivelDificultad === 'principiante' && '🌱'}
                    {exercise.nivelDificultad === 'intermedio' && '🔥'}
                    {exercise.nivelDificultad === 'avanzado' && '⚡'}
                  </div>
                </div>
              </div>
            </div>

            {/* Media section */}
            {(exercise.videoUrl || exercise.imagenUrl) && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <VideoIcon className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-bold text-gray-900">Media</h3>
                </div>
                <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6 border border-blue-200">
                  <div className="grid gap-4">
                    {exercise.videoUrl && (
                      <div 
                        className="relative bg-black rounded-lg overflow-hidden cursor-pointer group hover:scale-[1.02] transition-all duration-300"
                        onClick={() => openFullscreen('video', exercise.videoUrl)}
                      >
                        <video
                          src={exercise.videoUrl}
                          className="w-full h-48 object-cover"
                          poster=""
                        />
                        <div className="absolute inset-0 bg-black/40 group-hover:bg-black/60 transition-all duration-300 flex items-center justify-center">
                          <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center">
                            <div className="w-0 h-0 border-l-[12px] border-l-white border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent ml-1"></div>
                          </div>
                        </div>
                        <div className="absolute top-3 left-3">
                          <div className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                            🎥 VIDEO DEMOSTRATIVO
                          </div>
                        </div>
                      </div>
                    )}
                    {exercise.imagenUrl && (
                      <div 
                        className="relative rounded-lg overflow-hidden cursor-pointer group hover:scale-[1.02] transition-all duration-300"
                        onClick={() => openFullscreen('image', exercise.imagenUrl)}
                      >
                        <img
                          src={exercise.imagenUrl}
                          alt={exercise.nombre}
                          className="w-full h-48 object-cover"
                          onError={(e) => {
                            console.error('Error cargando imagen en vista previa:', exercise.imagenUrl);
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            // Mostrar placeholder
                            const parent = target.parentElement;
                            if (parent) {
                              parent.innerHTML = `
                                <div class="flex items-center justify-center h-48 bg-gradient-to-br from-gray-200 to-gray-300 rounded-lg">
                                  <div class="text-center space-y-2">
                                    <div class="w-12 h-12 bg-gray-400 rounded-full flex items-center justify-center mx-auto">
                                      <svg class="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                      </svg>
                                    </div>
                                    <p class="text-gray-600 text-xs font-medium">Imagen no disponible</p>
                                  </div>
                                </div>
                              `;
                            }
                          }}
                          onLoad={() => {
                            console.log('Imagen de vista previa cargada correctamente:', exercise.imagenUrl);
                          }}
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300"></div>
                        <div className="absolute top-3 left-3">
                          <div className="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                            📷 IMAGEN
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  <p className="text-blue-700 text-sm mt-3 font-medium">
                    💡 Haz clic en la imagen o video para verlo a pantalla completa
                  </p>
                </div>
              </div>
            )}

            {/* Instrucciones */}
            {exercise.instrucciones && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <BookOpen className="w-5 h-5 text-gray-600" />
                  <h3 className="text-lg font-bold text-gray-900">Técnica de Ejecución</h3>
                </div>
                <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200">
                  <div className="prose prose-sm max-w-none">
                    <p className="text-gray-800 leading-relaxed whitespace-pre-line text-base">
                      {exercise.instrucciones}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Información adicional */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-200">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-indigo-500 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Info className="w-6 h-6 text-white" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-bold text-indigo-900 text-lg">Consejos Importantes</h4>
                  <div className="space-y-1 text-indigo-800">
                    <p className="text-sm">• Mantén siempre una postura correcta durante todo el ejercicio</p>
                    <p className="text-sm">• Respira de manera controlada y constante</p>
                    <p className="text-sm">• Si sientes dolor, detente inmediatamente</p>
                    <p className="text-sm">• Aumenta la intensidad gradualmente</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Espaciado final */}
            <div className="h-6"></div>
          </div>
        </div>
      </DialogContent>
      
      {/* Fullscreen Media Modal */}
      {isFullscreen && fullscreenMedia && (
        <div 
          className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center"
          onClick={closeFullscreen}
        >
          <button
            onClick={closeFullscreen}
            className="absolute top-4 right-4 w-12 h-12 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-all duration-300 z-10"
          >
            <X className="w-6 h-6" />
          </button>
          
          <div className="relative max-w-[95vw] max-h-[95vh] flex items-center justify-center">
            {fullscreenMedia.type === 'video' ? (
              <video
                ref={fullscreenVideoRef}
                src={fullscreenMedia.url}
                className="max-w-full max-h-full object-contain"
                controls
                autoPlay
                preload="metadata"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <img
                src={fullscreenMedia.url}
                alt="Fullscreen view"
                className="max-w-full max-h-full object-contain"
                onClick={(e) => e.stopPropagation()}
              />
            )}
          </div>
          
          {/* Media info overlay */}
          <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm text-white px-4 py-2 rounded-lg">
            <div className="flex items-center gap-2">
              {fullscreenMedia.type === 'video' ? (
                <VideoIcon className="w-4 h-4" />
              ) : (
                <ImageIcon className="w-4 h-4" />
              )}
              <span className="text-sm font-medium">
                {exercise.nombre} - {fullscreenMedia.type === 'video' ? 'Video' : 'Imagen'}
              </span>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}
