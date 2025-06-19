import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Dumbbell, Utensils, Target, Star, Users, Trophy, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { useOnboarding } from "@/hooks/use-onboarding";

const slides = [
  {
    icon: Dumbbell,
    title: "Entrenamiento Personalizado",
    subtitle: "Con José Luis, tu entrenador personal",
    description: "Rutinas diseñadas específicamente para ti por José Luis, entrenador certificado con años de experiencia. Cada ejercicio adaptado a tu nivel y objetivos únicos.",
    features: ["Planes únicos", "Seguimiento directo", "Técnicas probadas"],
    bgGradient: "from-slate-900 via-blue-900 to-indigo-900",
    accentColor: "from-blue-400 to-cyan-400",
    bgImage: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&h=800&fit=crop&crop=center"
  },
  {
    icon: Utensils,
    title: "Nutrición Profesional", 
    subtitle: "Alimentación que transforma",
    description: "José Luis diseña tu plan nutricional basado en tu metabolismo y estilo de vida. Recetas deliciosas y estrategias nutricionales para maximizar tus resultados.",
    features: ["Planes personales", "Recetas fáciles", "Apoyo continuo"],
    bgGradient: "from-slate-900 via-emerald-900 to-green-900",
    accentColor: "from-emerald-400 to-teal-400",
    bgImage: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1200&h=800&fit=crop&crop=center"
  },
  {
    icon: Target,
    title: "Tu Transformación",
    subtitle: "Resultados reales, compromiso real", 
    description: "Con José Luis a tu lado, alcanzarás tus objetivos más rápido. Coaching personal directo, motivación constante y el apoyo que necesitas para cambiar tu vida.",
    features: ["Coach personal", "Atención directa", "Resultados reales"],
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

  // Auto-progression logic
  useEffect(() => {
    if (!isAutoPlaying) return;

    const timer = setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);

    return () => clearTimeout(timer);
  }, [currentSlide, isAutoPlaying]);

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
      <div className="relative z-10 h-screen flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 md:p-8">
          <div className="flex items-center space-x-2 sm:space-x-3">
            <div className={`p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-gradient-to-r ${currentSlideData.accentColor} shadow-2xl`}>
              <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">NextLevel</h1>
              <p className="text-xs sm:text-sm text-white/70">con José Luis</p>
            </div>
          </div>
          
          {/* Progress indicators */}
          <div className="flex space-x-2 sm:space-x-3">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`h-2 sm:h-3 rounded-full transition-all duration-500 ${
                  index === currentSlide 
                    ? `w-8 sm:w-12 bg-gradient-to-r ${currentSlideData.accentColor} shadow-lg` 
                    : 'w-2 sm:w-3 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 flex items-center justify-center px-4 sm:px-6 md:px-8">
          <div className="max-w-4xl mx-auto text-center">
            {/* Icon with glow effect */}
            <div className="mb-6 md:mb-8 flex justify-center">
              <div className={`relative p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-r ${currentSlideData.accentColor} shadow-2xl backdrop-blur-sm`}>
                <currentSlideData.icon className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 text-white" />
                <div className={`absolute inset-0 rounded-2xl sm:rounded-3xl bg-gradient-to-r ${currentSlideData.accentColor} opacity-50 blur-xl scale-110`} />
              </div>
            </div>

            {/* Title and subtitle */}
            <div className="mb-6 md:mb-8 space-y-2 md:space-y-4">
              <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight leading-none">
                <span className={`bg-gradient-to-r ${currentSlideData.accentColor} bg-clip-text text-transparent`}>
                  {currentSlideData.title}
                </span>
              </h2>
              <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-light text-white/90 tracking-wide">
                {currentSlideData.subtitle}
              </p>
            </div>

            {/* Description */}
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-white/80 leading-relaxed max-w-3xl mx-auto mb-8 md:mb-10 px-4">
              {currentSlideData.description}
            </p>

            {/* Features */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 mb-8 md:mb-12 max-w-2xl mx-auto px-4">
              {currentSlideData.features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-center justify-center space-x-2 bg-white/10 backdrop-blur-sm rounded-xl md:rounded-2xl py-3 md:py-4 px-4 md:px-6 border border-white/20"
                >
                  <Star className="w-4 h-4 md:w-5 md:h-5 text-yellow-400 flex-shrink-0" />
                  <span className="text-sm md:text-lg font-medium text-center">{feature}</span>
                </div>
              ))}
            </div>

            {/* CTA Button */}
            <Button
              onClick={handleGetStarted}
              size="lg"
              className={`w-full sm:w-auto px-8 sm:px-12 py-4 sm:py-6 text-lg sm:text-xl font-bold rounded-xl sm:rounded-2xl bg-gradient-to-r ${currentSlideData.accentColor} text-white shadow-2xl hover:scale-105 transform transition-all duration-300 border-0 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] mx-4 sm:mx-0`}
            >
              Comenzar con José Luis
            </Button>

            {/* Social proof */}
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 lg:space-x-8 mt-8 md:mt-12 text-white/60 px-4">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 md:w-5 md:h-5" />
                <span className="text-sm md:text-lg">500+ transformaciones</span>
              </div>
              <div className="flex items-center space-x-2">
                <Trophy className="w-4 h-4 md:w-5 md:h-5" />
                <span className="text-sm md:text-lg">Entrenador certificado</span>
              </div>
              <div className="flex items-center space-x-2">
                <Star className="w-4 h-4 md:w-5 md:h-5 text-yellow-400" />
                <span className="text-sm md:text-lg">5+ años experiencia</span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation arrows */}
        <div className="absolute left-4 right-4 sm:left-6 sm:right-6 md:left-8 md:right-8 top-1/2 transform -translate-y-1/2 flex justify-between pointer-events-none">
          <Button
            onClick={prevSlide}
            variant="ghost"
            size="icon"
            className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white hover:bg-white/20 hover:scale-110 transform transition-all duration-300 pointer-events-auto"
          >
            <ChevronLeft className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8" />
          </Button>
          <Button
            onClick={nextSlide}
            variant="ghost"
            size="icon"
            className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white hover:bg-white/20 hover:scale-110 transform transition-all duration-300 pointer-events-auto"
          >
            <ChevronRight className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8" />
          </Button>
        </div>

        {/* Bottom gradient overlay */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
      </div>
    </div>
  );
}