import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Dumbbell, Utensils, Target } from "lucide-react";
import { useLocation } from "wouter";
import { useOnboarding } from "@/hooks/use-onboarding";

const slides = [
  {
    id: 1,
    title: "Rutinas Personalizadas",
    subtitle: "Tu entrenamiento, adaptado a ti",
    description: "Rutinas diseñadas específicamente para tus objetivos, nivel de experiencia y disponibilidad de tiempo.",
    icon: <Dumbbell className="w-8 h-8" />,
    gradient: "from-blue-600 to-purple-600",
    bgImage: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&h=800&fit=crop&crop=center"
  },
  {
    id: 2,
    title: "Dietas Personalizadas", 
    subtitle: "Nutrición que funciona",
    description: "Planes nutricionales balanceados que se adaptan a tu estilo de vida y preferencias alimentarias.",
    icon: <Utensils className="w-8 h-8" />,
    gradient: "from-green-600 to-teal-600",
    bgImage: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1200&h=800&fit=crop&crop=center"
  },
  {
    id: 3,
    title: "Alcanza tus Objetivos",
    subtitle: "Tu éxito es nuestro compromiso", 
    description: "Seguimiento continuo y ajustes personalizados para garantizar que logres tus metas fitness.",
    icon: <Target className="w-8 h-8" />,
    gradient: "from-orange-600 to-red-600",
    bgImage: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&h=800&fit=crop&crop=center"
  }
];

export default function OnboardingPage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [, setLocation] = useLocation();
  const { markOnboardingComplete } = useOnboarding();

  useEffect(() => {
    if (!isAutoPlaying) return;
    
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [isAutoPlaying]);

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
    <div className="min-h-screen flex flex-col bg-black text-white relative overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0">
        <img
          src={currentSlideData.bgImage}
          alt={currentSlideData.title}
          className="w-full h-full object-cover transition-all duration-1000 ease-in-out"
        />
        <div className={`absolute inset-0 bg-gradient-to-br ${currentSlideData.gradient} opacity-75`}></div>
        <div className="absolute inset-0 bg-black opacity-50"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 flex flex-col justify-between p-6 md:p-8">
        {/* Logo */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <Dumbbell className="w-6 h-6" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold">NextLevel Fitness</h1>
          </div>
          
          {/* Skip Button */}
          <Button
            variant="ghost"
            onClick={handleGetStarted}
            className="text-white hover:bg-white hover:bg-opacity-20 text-sm md:text-base"
          >
            Saltar
          </Button>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col justify-center items-center text-center max-w-4xl mx-auto px-4">
          {/* Icon */}
          <div className="w-16 h-16 md:w-20 md:h-20 bg-white bg-opacity-20 rounded-full flex items-center justify-center mb-6 md:mb-8 backdrop-blur-sm">
            {currentSlideData.icon}
          </div>

          {/* Title */}
          <h2 className="text-3xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-3 md:mb-4 leading-tight">
            {currentSlideData.title}
          </h2>

          {/* Subtitle */}
          <h3 className="text-lg md:text-2xl lg:text-3xl font-light mb-4 md:mb-6 opacity-90">
            {currentSlideData.subtitle}
          </h3>

          {/* Description */}
          <p className="text-base md:text-lg lg:text-xl opacity-80 max-w-2xl leading-relaxed">
            {currentSlideData.description}
          </p>
        </div>

        {/* Bottom Controls */}
        <div className="flex flex-col items-center space-y-4 md:space-y-6">
          {/* Slide Indicators */}
          <div className="flex space-x-3">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`w-2 h-2 md:w-3 md:h-3 rounded-full transition-all duration-300 ${
                  index === currentSlide
                    ? "bg-white scale-125"
                    : "bg-white bg-opacity-50 hover:bg-opacity-75"
                }`}
              />
            ))}
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between w-full max-w-xs">
            <Button
              variant="ghost"
              size="lg"
              onClick={prevSlide}
              className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 md:p-3"
            >
              <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
            </Button>

            {currentSlide === slides.length - 1 ? (
              <Button
                onClick={handleGetStarted}
                size="lg"
                className="bg-white text-black hover:bg-gray-200 font-semibold px-6 md:px-8 py-2 md:py-3 rounded-full text-sm md:text-base"
              >
                Comenzar
              </Button>
            ) : (
              <Button
                onClick={nextSlide}
                size="lg"
                variant="ghost"
                className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 md:p-3"
              >
                <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
              </Button>
            )}
          </div>

          {/* Action Button for non-final slides */}
          {currentSlide < slides.length - 1 && (
            <Button
              onClick={handleGetStarted}
              variant="outline"
              className="border-white text-white hover:bg-white hover:text-black mt-2 md:mt-4 text-sm md:text-base px-4 md:px-6"
            >
              Iniciar Sesión / Registrarme
            </Button>
          )}
        </div>
      </div>

      {/* Decorative Elements */}
      <div className="absolute top-10 right-10 md:top-20 md:right-20 w-32 h-32 md:w-64 md:h-64 bg-white bg-opacity-5 rounded-full blur-2xl md:blur-3xl"></div>
      <div className="absolute bottom-10 left-10 md:bottom-20 md:left-20 w-24 h-24 md:w-48 md:h-48 bg-white bg-opacity-5 rounded-full blur-xl md:blur-2xl"></div>
    </div>
  );
}