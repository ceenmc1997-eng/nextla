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
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 bg-white rounded-3xl overflow-hidden">
        {/* Header con título y botón cerrar */}
        <div className="relative bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="pr-12">
            <h2 className="text-2xl font-bold mb-2">{exercise.nombre}</h2>
            <div className="flex flex-wrap gap-2">
              <Badge className={getCategoryColor(exercise.categoria)}>
                {exercise.categoria}
              </Badge>
              <Badge className={getDifficultyColor(exercise.nivelDificultad)}>
                {exercise.nivelDificultad}
              </Badge>
              <Badge className="bg-blue-100 text-blue-800">
                {exercise.tipoEjercicio}
              </Badge>
            </div>
          </div>
        </div>

        {/* Contenido principal */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {/* Media Section */}
          {(exercise.videoUrl || exercise.imagenUrl) && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Image className="w-5 h-5" />
                Multimedia
              </h3>
              
              <div className="bg-gray-100 rounded-2xl p-4">
                {exercise.videoUrl ? (
                  <div className="aspect-video bg-black rounded-xl overflow-hidden">
                    <video
                      src={exercise.videoUrl}
                      controls
                      className="w-full h-full object-cover"
                      poster={exercise.imagenUrl || undefined}
                    />
                  </div>
                ) : exercise.imagenUrl ? (
                  <div className="aspect-video bg-gray-200 rounded-xl overflow-hidden">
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

          {/* Descripción */}
          {exercise.descripcion && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Info className="w-5 h-5" />
                Descripción
              </h3>
              <div className="bg-blue-50 rounded-xl p-4">
                <p className="text-gray-700 leading-relaxed">{exercise.descripcion}</p>
              </div>
            </div>
          )}

          {/* Instrucciones */}
          {exercise.instrucciones && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Target className="w-5 h-5" />
                Instrucciones
              </h3>
              <div className="bg-green-50 rounded-xl p-4">
                <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {exercise.instrucciones}
                </p>
              </div>
            </div>
          )}

          {/* Información técnica */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-purple-50 rounded-xl p-4 text-center">
              <Dumbbell className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <p className="font-semibold text-purple-900">Categoría</p>
              <p className="text-purple-700 capitalize">{exercise.categoria}</p>
            </div>
            
            <div className="bg-orange-50 rounded-xl p-4 text-center">
              <Target className="w-8 h-8 text-orange-600 mx-auto mb-2" />
              <p className="font-semibold text-orange-900">Tipo</p>
              <p className="text-orange-700 capitalize">{exercise.tipoEjercicio}</p>
            </div>
            
            <div className="bg-green-50 rounded-xl p-4 text-center">
              <Info className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <p className="font-semibold text-green-900">Dificultad</p>
              <p className="text-green-700 capitalize">{exercise.nivelDificultad}</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t bg-gray-50 p-4">
          <div className="flex justify-end">
            <Button 
              onClick={onClose}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2"
            >
              Cerrar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}