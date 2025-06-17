import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  X, 
  Play, 
  Image,
  FileText,
  Dumbbell,
  Target,
  Info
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
}

interface SimpleExercisePreviewProps {
  exercise: Exercise | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SimpleExercisePreview({ exercise, isOpen, onClose }: SimpleExercisePreviewProps) {
  if (!isOpen || !exercise) {
    return null;
  }

  const getCategoryColor = (categoria: string) => {
    const colors: { [key: string]: string } = {
      'pecho': 'bg-red-100 text-red-800',
      'espalda': 'bg-blue-100 text-blue-800',
      'piernas': 'bg-green-100 text-green-800',
      'brazos': 'bg-purple-100 text-purple-800',
      'hombros': 'bg-yellow-100 text-yellow-800',
      'core': 'bg-orange-100 text-orange-800',
      'cardio': 'bg-pink-100 text-pink-800'
    };
    return colors[categoria] || 'bg-gray-100 text-gray-800';
  };

  const getDifficultyColor = (nivel: string) => {
    const colors: { [key: string]: string } = {
      'principiante': 'bg-green-100 text-green-800',
      'intermedio': 'bg-yellow-100 text-yellow-800',
      'avanzado': 'bg-red-100 text-red-800'
    };
    return colors[nivel] || 'bg-gray-100 text-gray-800';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[95vh] p-0 bg-white rounded-3xl overflow-hidden shadow-2xl border-0">
        {/* Header profesional con gradiente dinámico */}
        <div className="relative bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white p-8">
          {/* Efectos visuales de fondo */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-0 right-0 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl transform translate-x-24 -translate-y-24"></div>
            <div className="absolute bottom-0 left-0 w-56 h-56 bg-purple-500/10 rounded-full blur-2xl transform -translate-x-16 translate-y-16"></div>
          </div>
          
          <button
            onClick={onClose}
            className="absolute top-6 right-6 p-3 hover:bg-white/10 rounded-2xl transition-all duration-300 backdrop-blur-sm border border-white/20 group"
          >
            <X className="w-6 h-6 text-white group-hover:rotate-90 transition-transform duration-300" />
          </button>
          
          <div className="relative z-10 pr-16">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/20 shadow-xl">
                <Dumbbell className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-black mb-2 leading-tight">{exercise.nombre}</h1>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/20">
                    <div className={`w-3 h-3 rounded-full ${
                      exercise.nivelDificultad === 'principiante' ? 'bg-green-400' :
                      exercise.nivelDificultad === 'intermedio' ? 'bg-yellow-400' : 'bg-red-400'
                    }`}></div>
                    <span className="text-sm font-semibold capitalize">{exercise.nivelDificultad}</span>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/20">
                    <span className="text-sm font-semibold capitalize">{exercise.categoria}</span>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/20">
                    <span className="text-sm font-semibold capitalize">{exercise.tipoEjercicio}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contenido principal mejorado */}
        <div className="p-8 max-h-[60vh] overflow-y-auto">
          {/* Media Section Premium */}
          {(exercise.videoUrl || exercise.imagenUrl) && (
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                  {exercise.videoUrl ? <Play className="w-5 h-5 text-white" /> : <Image className="w-5 h-5 text-white" />}
                </div>
                <h3 className="text-xl font-bold text-gray-900">
                  {exercise.videoUrl ? 'Demostración en Video' : 'Imagen de Referencia'}
                </h3>
              </div>
              
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl p-6 shadow-inner">
                {exercise.videoUrl ? (
                  <div className="aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl">
                    <video
                      src={exercise.videoUrl}
                      controls
                      className="w-full h-full object-cover"
                      poster={exercise.imagenUrl || undefined}
                    />
                  </div>
                ) : exercise.imagenUrl ? (
                  <div className="aspect-video bg-gray-200 rounded-2xl overflow-hidden shadow-2xl">
                    <img
                      src={exercise.imagenUrl}
                      alt={exercise.nombre}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Descripción */}
            {exercise.descripcion && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center">
                    <Info className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Descripción</h3>
                </div>
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border border-emerald-100">
                  <p className="text-gray-700 leading-relaxed text-lg">{exercise.descripcion}</p>
                </div>
              </div>
            )}

            {/* Instrucciones */}
            {exercise.instrucciones && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center">
                    <Target className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Instrucciones</h3>
                </div>
                <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-6 border border-orange-100">
                  <p className="text-gray-700 leading-relaxed text-lg whitespace-pre-line">
                    {exercise.instrucciones}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Información técnica mejorada */}
          <div className="mt-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Información Técnica</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl p-6 text-center border border-purple-100 hover:shadow-lg transition-shadow">
                <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <Dumbbell className="w-8 h-8 text-white" />
                </div>
                <p className="font-bold text-purple-900 text-lg mb-1">Categoría</p>
                <p className="text-purple-700 capitalize font-semibold">{exercise.categoria}</p>
              </div>
              
              <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-6 text-center border border-orange-100 hover:shadow-lg transition-shadow">
                <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <Target className="w-8 h-8 text-white" />
                </div>
                <p className="font-bold text-orange-900 text-lg mb-1">Tipo</p>
                <p className="text-orange-700 capitalize font-semibold">{exercise.tipoEjercicio}</p>
              </div>
              
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 text-center border border-emerald-100 hover:shadow-lg transition-shadow">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg ${
                  exercise.nivelDificultad === 'principiante' ? 'bg-gradient-to-br from-green-500 to-emerald-600' :
                  exercise.nivelDificultad === 'intermedio' ? 'bg-gradient-to-br from-yellow-500 to-orange-600' : 
                  'bg-gradient-to-br from-red-500 to-rose-600'
                }`}>
                  <Info className="w-8 h-8 text-white" />
                </div>
                <p className="font-bold text-emerald-900 text-lg mb-1">Dificultad</p>
                <p className="text-emerald-700 capitalize font-semibold">{exercise.nivelDificultad}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer profesional */}
        <div className="border-t border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100 p-6">
          <div className="flex justify-end">
            <Button 
              onClick={onClose}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-2xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
            >
              Cerrar Vista Previa
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}