import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Dumbbell, Utensils, Target, Star, Users, Trophy, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { useOnboarding } from "@/hooks/use-onboarding";
import imagePath from "@assets/charles-gaudreault-xXofYCc3hqc-unsplash(1)_1750370219220.jpg";

const slides = [
  {
    icon: Dumbbell,
    title: "Entrenamiento Profesional",
    subtitle: "Plataforma NextLevel Fitness",
    description: "Rutinas personalizadas diseñadas por entrenadores profesionales. Progresa de forma constante con entrenamientos que se adaptan a tu evolución personal.",
    features: ["Rutinas exclusivas", "Progreso medible", "Acompañamiento profesional"],
    bgGradient: "from-slate-900 via-indigo-900 to-slate-900",
    accentColor: "from-pink-400 to-pink-600",
    bgImage: imagePath
  },
  {
    icon: Utensils,
    title: "Nutrición Inteligente", 
    subtitle: "Alimentación Profesional",
    description: "Planes nutricionales balanceados y profesionales, diseñados para complementar tu entrenamiento y maximizar tus resultados.",
    features: ["Planes personalizados", "Seguimiento nutricional", "Resultados garantizados"],
    bgGradient: "from-slate-900 via-indigo-900 to-slate-900",
    accentColor: "from-pink-400 to-pink-600",
    bgImage: imagePath
  },
  {
    icon: Target,
    title: "Transformación Total",
    subtitle: "Tu mejor versión te espera", 
    description: "Con seguimiento personalizado y herramientas profesionales, transformarás tu cuerpo y alcanzarás la mejor versión de ti mismo.",
    features: ["Seguimiento 24/7", "Coaching personalizado", "Comunidad exclusiva"],
    bgGradient: "from-slate-900 via-indigo-900 to-slate-900",
    accentColor: "from-pink-400 to-pink-600",
    bgImage: imagePath
  }
];

export default function OnboardingPage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [, setLocation] = useLocation();
  const { markOnboardingComplete } = useOnboarding();
  
  // Touch handling for mobile swipe gestures
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  // Auto-progression logic
  useEffect(() => {
    if (!isAutoPlaying) return;

    const timer = setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearTimeout(timer);
  }, [currentSlide, isAutoPlaying]);

  // Touch handlers for mobile swipe gestures
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(0); // Reset touchEnd
    setTouchStart(e.targetTouches[0].clientX);
    setIsAutoPlaying(false); // Pause auto-play on interaction
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe && currentSlide < slides.length - 1) {
      setCurrentSlide(prev => prev + 1);
    }
    if (isRightSwipe && currentSlide > 0) {
      setCurrentSlide(prev => prev - 1);
    }
  };

  const nextSlide = () => {
    setIsAutoPlaying(false);
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setIsAutoPlaying(false);
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goToSlide = (index: number) => {
    setIsAutoPlaying(false);
    setCurrentSlide(index);
  };

  const handleGetStarted = () => {
    markOnboardingComplete();
    setLocation("/auth");
  };

  const currentSlideData = slides[currentSlide];

  return (
    <div className="min-h-screen overflow-hidden relative">
      {/* Base background color */}
      <div className="absolute inset-0 bg-slate-900 z-0" />
      
      {/* Fitness background image - consistent with login */}
      <div 
        className="absolute inset-0 z-5 transition-all duration-1000 ease-in-out"
        style={{
          backgroundImage: `url(${currentSlideData.bgImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed',
          transform: `scale(${1.0 + currentSlide * 0.02})`
        }}
      />
      
      {/* Gradient overlay for readability - matching login style */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/85 z-10" />
      
      {/* Additional texture overlay - matching login */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-transparent to-purple-900/20 z-15" />

      {/* Subtle glass-morphism effects - matching login style */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-20">
        <div 
          className="absolute w-96 h-96 rounded-full blur-3xl opacity-10 animate-pulse"
          style={{
            background: `linear-gradient(45deg, #ec4899, #8b5cf6)`,
            top: '10%',
            left: '20%',
            animationDuration: '4s'
          }}
        />
        <div 
          className="absolute w-80 h-80 rounded-full blur-3xl opacity-8 animate-pulse"
          style={{
            background: `linear-gradient(135deg, #ec4899, #8b5cf6)`,
            bottom: '20%',
            right: '15%',
            animationDelay: '2s',
            animationDuration: '5s'
          }}
        />
      </div>

      {/* Main content */}
      <div 
        className="relative z-10 h-screen flex flex-col"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Professional Header - matching login style */}
        <div className="flex items-center justify-between p-6 pt-12">
          <div className="flex items-center space-x-3">
            <div 
              className="p-2 rounded-xl bg-gradient-to-r from-pink-500 to-pink-600 shadow-xl relative overflow-hidden backdrop-blur-sm"
              style={{
                boxShadow: '0 8px 32px rgba(236, 72, 153, 0.3)'
              }}
            >
              <Sparkles className="w-6 h-6 text-white relative z-10" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white drop-shadow-lg">NextLevel</h1>
              <p className="text-sm text-white/80 font-medium">Plataforma Fitness</p>
            </div>
          </div>
          
          {/* Professional Progress indicators - matching login style */}
          <div className="flex space-x-2 items-center">
            {slides.map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-full transition-all duration-500 ${
                  index === currentSlide 
                    ? 'w-8 bg-gradient-to-r from-pink-400 to-pink-600' 
                    : index < currentSlide 
                      ? 'w-4 bg-white/90' 
                      : 'w-2 bg-white/30'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Professional Content Area - matching login style */}
        <div className="flex-1 flex items-center justify-center px-8 py-8 pb-12">
          <div className="w-full max-w-md mx-auto text-center">
            {/* Professional Icon with glass-morphism effect */}
            <div className="mb-8 flex justify-center">
              <div 
                className="relative p-6 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm shadow-2xl"
                style={{ 
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
                }}
              >
                <currentSlideData.icon className="w-16 h-16 text-white" />
              </div>
            </div>

            {/* Professional Titles - solid readability */}
            <div className="mb-6 space-y-3 bg-black/80 rounded-2xl p-6 border border-pink-500/30">
              <h2 className="text-3xl font-bold text-white leading-tight" style={{ 
                textShadow: '0 0 15px rgba(0,0,0,1), 3px 3px 6px rgba(0,0,0,1)', 
                filter: 'drop-shadow(0 0 3px #000)' 
              }}>
                {currentSlideData.title}
              </h2>
              <p className="text-lg text-white font-semibold" style={{ 
                textShadow: '0 0 10px rgba(0,0,0,1), 2px 2px 4px rgba(0,0,0,1)', 
                filter: 'drop-shadow(0 0 2px #000)' 
              }}>
                {currentSlideData.subtitle}
              </p>
            </div>

            {/* Professional Description - solid readability */}
            <div className="mb-8 bg-black/80 rounded-xl p-5 border border-pink-500/30">
              <p className="text-base text-white leading-relaxed font-medium text-center" style={{ 
                textShadow: '0 0 10px rgba(0,0,0,1), 2px 2px 4px rgba(0,0,0,1)', 
                filter: 'drop-shadow(0 0 2px #000)' 
              }}>
                {currentSlideData.description}
              </p>
            </div>



            {/* Professional Features List - solid background for readability */}
            <div className="space-y-3 mb-10">
              {currentSlideData.features.map((feature, index) => (
                <div
                  key={`${currentSlide}-feature-${index}`}
                  className="flex items-center justify-center space-x-3 bg-black/90 backdrop-blur-md rounded-xl py-4 px-6 border-2 border-pink-500/50 shadow-2xl"
                >
                  <Star className="w-5 h-5 text-pink-400 flex-shrink-0" />
                  <span className="text-sm font-bold text-white" style={{ 
                    textShadow: '0 0 10px rgba(0,0,0,1), 2px 2px 4px rgba(0,0,0,1)', 
                    filter: 'drop-shadow(0 0 2px #000)' 
                  }}>
                    {feature}
                  </span>
                </div>
              ))}
            </div>

            {/* Professional CTA Button - matching login style */}
            <div className="mb-6">
              <Button
                onClick={handleGetStarted}
                className="w-full h-12 text-base font-bold rounded-xl bg-gradient-to-r from-pink-500 to-pink-600 text-white shadow-xl hover:from-pink-600 hover:to-pink-700 transition-all duration-300 border-0"
              >
                {currentSlide === slides.length - 1 ? 'COMENZAR AHORA' : 'CONTINUAR'}
              </Button>
            </div>
          </div>
        </div>



        {/* Bottom gradient overlay */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
      </div>
    </div>
  );
}