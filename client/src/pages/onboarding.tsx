import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Dumbbell, Utensils, Target, Play, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";
import { useOnboarding } from "@/hooks/use-onboarding";
import gymImage1 from "@assets/bradley-gossett-Hfc8VGI2ekU-unsplash_1750364320805.jpg";
import gymImage2 from "@assets/charles-gaudreault-xXofYCc3hqc-unsplash_1750364254393.jpg";
import gymImage3 from "@assets/edgar-chaparro-sHfo3WOgGTU-unsplash_1750364301849.jpg";
import logoImage from "@assets/image_1750364196415.png";

const slides = [
  {
    id: 1,
    title: "Rutinas Personalizadas",
    subtitle: "Tu entrenamiento, adaptado a ti",
    description: "Rutinas diseñadas específicamente para tus objetivos, nivel de experiencia y disponibilidad de tiempo.",
    icon: <Dumbbell className="w-12 h-12" />,
    gradient: "from-blue-600/95 via-purple-600/90 to-indigo-800/95",
    bgImage: gymImage1,
    accentColor: "from-blue-400 to-purple-500"
  },
  {
    id: 2,
    title: "Dietas Personalizadas", 
    subtitle: "Nutrición que funciona",
    description: "Planes nutricionales balanceados que se adaptan a tu estilo de vida y preferencias alimentarias.",
    icon: <Utensils className="w-12 h-12" />,
    gradient: "from-emerald-600/95 via-green-600/90 to-teal-800/95",
    bgImage: gymImage2,
    accentColor: "from-emerald-400 to-green-500"
  },
  {
    id: 3,
    title: "Alcanza tus Objetivos",
    subtitle: "Tu éxito es nuestro compromiso", 
    description: "Seguimiento continuo y ajustes personalizados para garantizar que logres tus metas fitness.",
    icon: <Target className="w-12 h-12" />,
    gradient: "from-orange-600/95 via-red-600/90 to-pink-800/95",
    bgImage: gymImage3,
    accentColor: "from-orange-400 to-red-500"
  }
];

export default function OnboardingPage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [, setLocation] = useLocation();
  const { markOnboardingComplete } = useOnboarding();
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    if (!isAutoPlaying) return;
    
    const timer = setInterval(() => {
      setIsTransitioning(true);
      setTimeout(() => {
        setCurrentSlide((prev) => (prev + 1) % slides.length);
        setIsTransitioning(false);
      }, 150);
    }, 4000);

    return () => clearInterval(timer);
  }, [isAutoPlaying]);

  const goToSlide = (index: number) => {
    if (index === currentSlide) return;
    setIsAutoPlaying(false);
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentSlide(index);
      setIsTransitioning(false);
    }, 150);
  };

  const nextSlide = () => {
    setIsAutoPlaying(false);
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
      setIsTransitioning(false);
    }, 150);
  };

  const prevSlide = () => {
    setIsAutoPlaying(false);
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
      setIsTransitioning(false);
    }, 150);
  };

  const handleGetStarted = () => {
    markOnboardingComplete();
    setLocation("/auth");
  };

  const currentSlideData = slides[currentSlide];

  return (
    <div className="min-h-screen relative overflow-hidden bg-black">
      {/* Background Image con overlay */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-1000 ease-in-out"
        style={{ 
          backgroundImage: `url(${currentSlideData.bgImage})`,
          transform: isTransitioning ? 'scale(1.1)' : 'scale(1)',
          filter: 'brightness(0.7) contrast(1.1)'
        }}
      />
      
      {/* Gradient Overlay */}
      <div className={`absolute inset-0 bg-gradient-to-br ${currentSlideData.gradient} transition-all duration-1000 ease-in-out`} />
      
      {/* Animated particles background */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-white/20 rounded-full animate-pulse"
            style={{
              left: `${20 + i * 15}%`,
              top: `${30 + (i % 2) * 40}%`,
              animationDelay: `${i * 0.5}s`,
              animationDuration: '3s'
            }}
          />
        ))}
      </div>

      {/* Content Container */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header con Logo */}
        <div className="flex justify-center pt-8 pb-4">
          <div className="relative">
            <img 
              src={logoImage} 
              alt="NextLevel Fitness" 
              className="h-16 w-auto drop-shadow-2xl transition-transform duration-300 hover:scale-105" 
            />
            <div className="absolute -inset-2 bg-white/10 rounded-full blur-xl -z-10 animate-pulse" />
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col justify-center px-6 py-8">
          <div className={`text-center transition-all duration-500 ease-in-out ${isTransitioning ? 'opacity-0 transform translate-y-8' : 'opacity-100 transform translate-y-0'}`}>
            
            {/* Icon con animación */}
            <div className="flex justify-center mb-8">
              <div className={`p-6 rounded-full bg-gradient-to-r ${currentSlideData.accentColor} shadow-2xl transform transition-all duration-500 hover:scale-110`}>
                <div className="text-white drop-shadow-lg">
                  {currentSlideData.icon}
                </div>
              </div>
            </div>

            {/* Título Principal */}
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight drop-shadow-lg">
              {currentSlideData.title}
            </h1>

            {/* Subtítulo */}
            <p className="text-xl md:text-2xl text-white/90 mb-6 font-medium drop-shadow-md">
              {currentSlideData.subtitle}
            </p>

            {/* Descripción */}
            <p className="text-lg text-white/80 mb-12 max-w-md mx-auto leading-relaxed drop-shadow-sm">
              {currentSlideData.description}
            </p>

            {/* Progress Indicators */}
            <div className="flex justify-center space-x-3 mb-12">
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToSlide(index)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    index === currentSlide 
                      ? 'w-8 bg-white shadow-lg' 
                      : 'w-2 bg-white/40 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="pb-8 px-6">
          {/* Navigation Buttons */}
          <div className="flex justify-between items-center mb-8">
            <button
              onClick={prevSlide}
              className="p-4 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white hover:bg-white/20 transition-all duration-300 hover:scale-110 shadow-lg"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <div className="text-center">
              <span className="text-white/60 text-sm font-medium">
                {currentSlide + 1} de {slides.length}
              </span>
            </div>

            <button
              onClick={nextSlide}
              className="p-4 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white hover:bg-white/20 transition-all duration-300 hover:scale-110 shadow-lg"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* CTA Button */}
          <div className="text-center">
            <Button
              onClick={handleGetStarted}
              size="lg"
              className={`
                w-full max-w-sm mx-auto h-14 text-lg font-semibold
                bg-gradient-to-r ${currentSlideData.accentColor}
                hover:shadow-2xl hover:scale-105 
                transition-all duration-300 
                border-0 rounded-xl
                text-white shadow-xl
                backdrop-blur-sm
                group
              `}
            >
              <span className="mr-2">Iniciar Sesión / Registrarme</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
            </Button>
          </div>

          {/* Auto-play indicator */}
          {isAutoPlaying && (
            <div className="flex justify-center mt-6">
              <div className="flex items-center space-x-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20">
                <Play className="w-3 h-3 text-white/60" />
                <span className="text-white/60 text-xs font-medium">Auto</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtle animated overlay effects */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-black/10 pointer-events-none" />
    </div>
  );
}