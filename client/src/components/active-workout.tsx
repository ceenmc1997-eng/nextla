import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Pause, Play, SkipBack, SkipForward, X } from "lucide-react";

interface ActiveWorkoutProps {
  onClose: () => void;
  onPause: () => void;
}

export default function ActiveWorkout({ onClose, onPause }: ActiveWorkoutProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState(45);
  const [currentExercise, setCurrentExercise] = useState({
    name: "Sentadillas",
    series: 2,
    totalSeries: 4,
    repeticiones: 15,
    exerciseNumber: 3,
    totalExercises: 8
  });

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isPlaying && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isPlaying, timeRemaining]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = ((45 - timeRemaining) / 45) * 100;
  const strokeDashoffset = 276 - (276 * progress) / 100;

  const toggleTimer = () => {
    setIsPlaying(!isPlaying);
    if (!isPlaying) {
      onPause();
    }
  };

  const nextExercise = () => {
    if (currentExercise.series < currentExercise.totalSeries) {
      setCurrentExercise(prev => ({
        ...prev,
        series: prev.series + 1
      }));
    } else if (currentExercise.exerciseNumber < currentExercise.totalExercises) {
      setCurrentExercise(prev => ({
        ...prev,
        exerciseNumber: prev.exerciseNumber + 1,
        series: 1,
        name: "Flexiones de Pecho" // Este sería dinámico en una implementación real
      }));
    }
    setTimeRemaining(45);
  };

  const previousExercise = () => {
    if (currentExercise.series > 1) {
      setCurrentExercise(prev => ({
        ...prev,
        series: prev.series - 1
      }));
    } else if (currentExercise.exerciseNumber > 1) {
      setCurrentExercise(prev => ({
        ...prev,
        exerciseNumber: prev.exerciseNumber - 1,
        series: prev.totalSeries,
        name: "Plancha" // Este sería dinámico en una implementación real
      }));
    }
    setTimeRemaining(45);
  };

  return (
    <section className="px-4 py-4 animate-slide-up" id="activeWorkout">
      <div className="bg-gradient-to-r from-primary/90 to-secondary/90 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Entrenamiento en progreso</h3>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-white opacity-80 hover:opacity-100 hover:bg-white hover:bg-opacity-20"
              onClick={toggleTimer}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-white opacity-80 hover:opacity-100 hover:bg-white hover:bg-opacity-20"
              onClick={onClose}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        <div className="mb-6">
          <h4 className="text-xl font-bold mb-2">{currentExercise.name}</h4>
          <p className="text-sm opacity-90 mb-4">
            Serie {currentExercise.series} de {currentExercise.totalSeries} • {currentExercise.repeticiones} repeticiones
          </p>
          
          {/* Timer Display */}
          <div className="flex items-center justify-center mb-4">
            <div className="relative w-24 h-24">
              <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 96 96">
                <circle 
                  cx="48" 
                  cy="48" 
                  r="44" 
                  stroke="white" 
                  strokeWidth="4" 
                  fill="none" 
                  strokeOpacity="0.3"
                />
                <circle 
                  cx="48" 
                  cy="48" 
                  r="44" 
                  stroke="white" 
                  strokeWidth="4" 
                  fill="none" 
                  strokeDasharray="276"
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl font-bold">{formatTime(timeRemaining)}</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-center space-x-4">
            <Button 
              className="bg-white bg-opacity-20 w-12 h-12 rounded-full flex items-center justify-center hover:bg-white hover:bg-opacity-30"
              onClick={previousExercise}
              disabled={currentExercise.exerciseNumber === 1 && currentExercise.series === 1}
            >
              <SkipBack className="w-4 h-4" />
            </Button>
            <Button 
              className="bg-white bg-opacity-30 w-16 h-16 rounded-full flex items-center justify-center hover:bg-white hover:bg-opacity-40"
              onClick={toggleTimer}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-1" />}
            </Button>
            <Button 
              className="bg-white bg-opacity-20 w-12 h-12 rounded-full flex items-center justify-center hover:bg-white hover:bg-opacity-30"
              onClick={nextExercise}
              disabled={currentExercise.exerciseNumber === currentExercise.totalExercises && currentExercise.series === currentExercise.totalSeries}
            >
              <SkipForward className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        <div className="flex items-center justify-between text-sm opacity-90">
          <span>Ejercicio {currentExercise.exerciseNumber} de {currentExercise.totalExercises}</span>
          <span>Tiempo restante: 22 min</span>
        </div>

        {/* Decorative background */}
        <div className="absolute top-0 right-0 w-32 h-32 opacity-5">
          <div className="w-full h-full rounded-full bg-white"></div>
        </div>
      </div>
    </section>
  );
}
