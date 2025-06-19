import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Dumbbell, Utensils, Target, Star, Users, Trophy, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { useOnboarding } from "@/hooks/use-onboarding";

const slides = [
  {
    icon: Dumbbell,
    title: "Entrena Inteligente",
    subtitle: "Rutinas personalizadas para ti",
    description: "Entrenamientos diseñados específicamente para tu nivel, objetivos y disponibilidad. Progresa de forma constante con rutinas que se adaptan a tu evolución.",
    features: ["Rutinas adaptadas", "Progreso medible", "Flexibilidad total"],
    bgGradient: "from-slate-900 via-blue-900 to-indigo-900",
    accentColor: "from-blue-400 to-cyan-400",
    bgImage: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&h=800&fit=crop&crop=center"
  },
  {
    icon: Utensils,
    title: "Nutrición Inteligente", 
    subtitle: "Alimentación que funciona",
    description: "Planes nutricionales balanceados y prácticos, diseñados para complementar tu entrenamiento y adaptarse a tu estilo de vida.",
    features: ["Planes flexibles", "Recetas simples", "Resultados reales"],
    bgGradient: "from-slate-900 via-emerald-900 to-green-900",
    accentColor: "from-emerald-400 to-teal-400",
    bgImage: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1200&h=800&fit=crop&crop=center"
  },
  {
    icon: Target,
    title: "Alcanza tus Metas",
    subtitle: "Tu transformación empieza aquí", 
    description: "Con seguimiento personalizado y herramientas profesionales, transformarás tu cuerpo y alcanzarás la mejor versión de ti mismo.",
    features: ["Seguimiento 24/7", "Soporte experto", "Resultados garantizados"],
    bgGradient: "from-slate-900 via-purple-900 to-violet-900",
    accentColor: "from-purple-400 to-pink-400",
    bgImage: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&h=800&fit=crop&crop=center"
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
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      {/* Background with parallax effect */}
      <div 
        className="absolute inset-0 transition-all duration-1000 ease-in-out"
        style={{
          backgroundImage: `url(${currentSlideData.bgImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          transform: `scale(${1.1 + currentSlide * 0.02})`
        }}
      >
        <div className={`absolute inset-0 bg-gradient-to-br ${currentSlideData.bgGradient} opacity-90`} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/30" />
      </div>

      {/* Animated particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-white/20 rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 3}s`
            }}
          />
        ))}
      </div>

      {/* Main content */}
      <div 
        className="relative z-10 h-screen flex flex-col"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 pt-8">
          <div className="flex items-center space-x-2">
            <div className={`p-1.5 rounded-lg bg-gradient-to-r ${currentSlideData.accentColor} shadow-xl`}>
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight">NextLevel</h1>
              <p className="text-xs text-white/70">Fitness Premium</p>
            </div>
          </div>
          
          {/* Progress indicators */}
          <div className="flex space-x-1.5">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  index === currentSlide 
                    ? `w-6 bg-gradient-to-r ${currentSlideData.accentColor} shadow-lg` 
                    : 'w-1.5 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 flex items-center justify-center px-6 py-4 pb-8 overflow-y-auto">
          <div className="w-full max-w-sm mx-auto text-center">
            {/* Icon with glow effect */}
            <div className="mb-6 flex justify-center">
              <div className={`relative p-5 rounded-3xl bg-gradient-to-r ${currentSlideData.accentColor} shadow-2xl backdrop-blur-sm`}>
                <currentSlideData.icon className="w-14 h-14 text-white" />
                <div className={`absolute inset-0 rounded-3xl bg-gradient-to-r ${currentSlideData.accentColor} opacity-50 blur-xl scale-110`} />
              </div>
            </div>

            {/* Title and subtitle */}
            <div className="mb-5 space-y-2">
              <h2 className="text-2xl font-black tracking-tight leading-tight">
                <span className={`bg-gradient-to-r ${currentSlideData.accentColor} bg-clip-text text-transparent`}>
                  {currentSlideData.title}
                </span>
              </h2>
              <p className="text-base font-light text-white/90 tracking-wide">
                {currentSlideData.subtitle}
              </p>
            </div>

            {/* Description */}
            <p className="text-sm text-white/80 leading-relaxed mb-6 px-1">
              {currentSlideData.description}
            </p>

            {/* Features */}
            <div className="space-y-2 mb-8">
              {currentSlideData.features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-center justify-center space-x-2 bg-white/10 backdrop-blur-sm rounded-xl py-3 px-4 border border-white/20"
                >
                  <Star className="w-4 h-4 text-yellow-400 flex-shrink-0" />
                  <span className="text-sm font-medium">{feature}</span>
                </div>
              ))}
            </div>

            {/* CTA Button */}
            <div className="mb-4">
              <Button
                onClick={handleGetStarted}
                size="lg"
                className={`w-full py-4 text-base font-bold rounded-xl bg-gradient-to-r ${currentSlideData.accentColor} text-white shadow-2xl hover:scale-105 transform transition-all duration-300 border-0 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)]`}
              >
                Comenzar Ahora
              </Button>
            </div>
          </div>
        </div>

        {/* Navigation arrows */}
        <div className="absolute left-4 right-4 top-1/2 transform -translate-y-1/2 flex justify-between pointer-events-none">
          <Button
            onClick={prevSlide}
            variant="ghost"
            size="icon"
            className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white hover:bg-white/20 hover:scale-110 transform transition-all duration-300 pointer-events-auto"
          >
            <ChevronLeft className="w-6 h-6" />
          </Button>
          <Button
            onClick={nextSlide}
            variant="ghost"
            size="icon"
            className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white hover:bg-white/20 hover:scale-110 transform transition-all duration-300 pointer-events-auto"
          >
            <ChevronRight className="w-6 h-6" />
          </Button>
        </div>

        {/* Bottom gradient overlay */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
      </div>
    </div>
  );
}