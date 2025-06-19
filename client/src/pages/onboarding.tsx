import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Dumbbell, Utensils, Target, Star, Users, Trophy, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { useOnboarding } from "@/hooks/use-onboarding";

const slides = [
  {
    icon: Dumbbell,
    title: "Rutinas de Élite",
    subtitle: "Entrenamiento de clase mundial",
    description: "Accede a rutinas diseñadas por entrenadores certificados, personalizadas según tu biotipo, objetivos y disponibilidad de tiempo. Tecnología de vanguardia para resultados extraordinarios.",
    features: ["Planes adaptativos", "Seguimiento en tiempo real", "Técnicas avanzadas"],
    bgGradient: "from-slate-900 via-blue-900 to-indigo-900",
    accentColor: "from-blue-400 to-cyan-400",
    bgImage: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&h=800&fit=crop&crop=center"
  },
  {
    icon: Utensils,
    title: "Nutrición Premium", 
    subtitle: "Ciencia aplicada a tu alimentación",
    description: "Planes nutricionales respaldados por investigación científica, adaptados a tu metabolismo y preferencias. Recetas gourmet que nutren tu cuerpo y deleitan tu paladar.",
    features: ["Análisis metabólico", "Recetas exclusivas", "Suplementación precisa"],
    bgGradient: "from-slate-900 via-emerald-900 to-green-900",
    accentColor: "from-emerald-400 to-teal-400",
    bgImage: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1200&h=800&fit=crop&crop=center"
  },
  {
    icon: Target,
    title: "Transformación Total",
    subtitle: "Resultados que hablan por sí solos", 
    description: "Únete a miles de personas que han transformado sus vidas con nuestro sistema integral. Coaching personalizado, comunidad exclusiva y soporte 24/7 para garantizar tu éxito.",
    features: ["Coaching personalizado", "Comunidad premium", "Soporte 24/7"],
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
        <div className="flex items-center justify-between p-8">
          <div className="flex items-center space-x-3">
            <div className={`p-3 rounded-2xl bg-gradient-to-r ${currentSlideData.accentColor} shadow-2xl`}>
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">NextLevel</h1>
              <p className="text-sm text-white/70">Premium Fitness</p>
            </div>
          </div>
          
          {/* Progress indicators */}
          <div className="flex space-x-3">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`h-3 rounded-full transition-all duration-500 ${
                  index === currentSlide 
                    ? `w-12 bg-gradient-to-r ${currentSlideData.accentColor} shadow-lg` 
                    : 'w-3 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 flex items-center justify-center px-8">
          <div className="max-w-4xl mx-auto text-center">
            {/* Icon with glow effect */}
            <div className="mb-8 flex justify-center">
              <div className={`relative p-6 rounded-3xl bg-gradient-to-r ${currentSlideData.accentColor} shadow-2xl backdrop-blur-sm`}>
                <currentSlideData.icon className="w-16 h-16 text-white" />
                <div className={`absolute inset-0 rounded-3xl bg-gradient-to-r ${currentSlideData.accentColor} opacity-50 blur-xl scale-110`} />
              </div>
            </div>

            {/* Title and subtitle */}
            <div className="mb-8 space-y-4">
              <h2 className="text-6xl md:text-7xl font-black tracking-tight leading-none">
                <span className={`bg-gradient-to-r ${currentSlideData.accentColor} bg-clip-text text-transparent`}>
                  {currentSlideData.title}
                </span>
              </h2>
              <p className="text-2xl md:text-3xl font-light text-white/90 tracking-wide">
                {currentSlideData.subtitle}
              </p>
            </div>

            {/* Description */}
            <p className="text-xl md:text-2xl text-white/80 leading-relaxed max-w-3xl mx-auto mb-10">
              {currentSlideData.description}
            </p>

            {/* Features */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 max-w-2xl mx-auto">
              {currentSlideData.features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-center justify-center space-x-2 bg-white/10 backdrop-blur-sm rounded-2xl py-4 px-6 border border-white/20"
                >
                  <Star className="w-5 h-5 text-yellow-400" />
                  <span className="text-lg font-medium">{feature}</span>
                </div>
              ))}
            </div>

            {/* CTA Button */}
            <Button
              onClick={handleGetStarted}
              size="lg"
              className={`px-12 py-6 text-xl font-bold rounded-2xl bg-gradient-to-r ${currentSlideData.accentColor} text-white shadow-2xl hover:scale-105 transform transition-all duration-300 border-0 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)]`}
            >
              Comenzar Mi Transformación
            </Button>

            {/* Social proof */}
            <div className="flex items-center justify-center space-x-8 mt-12 text-white/60">
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5" />
                <span className="text-lg">10,000+ miembros</span>
              </div>
              <div className="flex items-center space-x-2">
                <Trophy className="w-5 h-5" />
                <span className="text-lg">Resultados garantizados</span>
              </div>
              <div className="flex items-center space-x-2">
                <Star className="w-5 h-5 text-yellow-400" />
                <span className="text-lg">4.9/5 estrellas</span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation arrows */}
        <div className="absolute left-8 right-8 top-1/2 transform -translate-y-1/2 flex justify-between pointer-events-none">
          <Button
            onClick={prevSlide}
            variant="ghost"
            size="icon"
            className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white hover:bg-white/20 hover:scale-110 transform transition-all duration-300 pointer-events-auto"
          >
            <ChevronLeft className="w-8 h-8" />
          </Button>
          <Button
            onClick={nextSlide}
            variant="ghost"
            size="icon"
            className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white hover:bg-white/20 hover:scale-110 transform transition-all duration-300 pointer-events-auto"
          >
            <ChevronRight className="w-8 h-8" />
          </Button>
        </div>

        {/* Bottom gradient overlay */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
      </div>
    </div>
  );
}