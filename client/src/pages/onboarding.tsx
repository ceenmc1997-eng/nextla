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
    features: ["Seguimiento 24/7", "Método científico", "Resultados garantizados"],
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

      {/* Professional floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <div
            key={`particle-${i}`}
            className={`absolute rounded-full ${
              i % 4 === 0 ? 'w-4 h-4 bg-gradient-to-r from-white/40 to-cyan-400/30' : 
              i % 4 === 1 ? 'w-3 h-3 bg-gradient-to-r from-purple-400/30 to-pink-400/20' : 
              i % 4 === 2 ? 'w-2 h-2 bg-gradient-to-r from-blue-400/40 to-indigo-400/30' :
              'w-1 h-1 bg-white/60'
            }`}
            style={{
              left: `${Math.random() * 100}%`,
              top: `100%`,
              animation: 'particleDrift 12s linear infinite',
              animationDelay: `${Math.random() * 12}s`
            }}
          />
        ))}
      </div>

      {/* Morphing glow orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(3)].map((_, i) => (
          <div
            key={`morph-${i}`}
            className={`absolute w-32 h-32 opacity-10`}
            style={{
              left: `${20 + i * 30}%`,
              top: `${20 + i * 20}%`,
              background: `radial-gradient(circle, ${currentSlideData.accentColor.replace('from-', '').replace('to-', ', ')})`,
              animation: 'morphGlow 8s ease-in-out infinite',
              animationDelay: `${i * 2}s`,
              filter: 'blur(20px)'
            }}
          />
        ))}
      </div>

      {/* Floating gradient orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute w-96 h-96 rounded-full blur-3xl opacity-20 animate-pulse"
          style={{
            background: `linear-gradient(45deg, ${currentSlideData.accentColor.replace('from-', '').replace('to-', ', ')})`,
            top: '10%',
            left: '20%',
            animationDuration: '4s'
          }}
        />
        <div 
          className="absolute w-80 h-80 rounded-full blur-3xl opacity-15 animate-pulse"
          style={{
            background: `linear-gradient(135deg, ${currentSlideData.accentColor.replace('from-', '').replace('to-', ', ')})`,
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
        {/* Premium Header with advanced effects */}
        <div className="flex items-center justify-between p-4 pt-8">
          <div className="flex items-center space-x-2">
            <div 
              className={`p-1.5 rounded-lg bg-gradient-to-r ${currentSlideData.accentColor} shadow-xl relative overflow-hidden`}
              style={{
                animation: 'float 3s ease-in-out infinite',
                boxShadow: '0 0 20px rgba(255,255,255,0.2)'
              }}
            >
              <Sparkles className="w-5 h-5 text-white relative z-10" />
              <div className={`absolute inset-0 bg-gradient-to-r ${currentSlideData.accentColor} opacity-50 blur-sm animate-pulse`} />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight drop-shadow-lg">NextLevel</h1>
              <p className="text-xs text-white/70">Fitness Premium</p>
            </div>
          </div>
          
          {/* Enhanced Progress indicators */}
          <div className="flex space-x-1.5 items-center">
            {slides.map((_, index) => (
              <div
                key={index}
                className={`relative h-2 rounded-full transition-all duration-700 overflow-hidden ${
                  index === currentSlide 
                    ? 'w-6' 
                    : index < currentSlide 
                      ? 'w-3' 
                      : 'w-2'
                }`}
                style={{
                  background: index === currentSlide 
                    ? `linear-gradient(90deg, ${currentSlideData.accentColor.replace('from-', '').replace('to-', ', ')})` 
                    : index < currentSlide 
                      ? 'rgba(255,255,255,0.8)' 
                      : 'rgba(255,255,255,0.2)'
                }}
              >
                {/* Active indicator shimmer */}
                {index === currentSlide && (
                  <div 
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                    style={{
                      animation: 'shimmer 1.5s ease-in-out infinite'
                    }}
                  />
                )}
                
                {/* Completed indicator glow */}
                {index < currentSlide && (
                  <div className="absolute inset-0 bg-white/20 animate-pulse" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 flex items-center justify-center px-6 py-4 pb-8 overflow-y-auto">
          <div className="w-full max-w-sm mx-auto text-center">
            {/* Icon with ultra-professional glow effect */}
            <div className="mb-6 flex justify-center">
              <div 
                className={`relative p-5 rounded-3xl bg-gradient-to-r ${currentSlideData.accentColor} shadow-2xl backdrop-blur-sm transform transition-all duration-700 hover:scale-110`}
                key={`icon-${currentSlide}`}
                style={{ 
                  animation: 'scaleIn 0.8s ease-out forwards, float 4s ease-in-out infinite',
                  animationDelay: '0.1s',
                  opacity: 0,
                  transform: 'scale(0.9)'
                }}
              >
                <currentSlideData.icon className="w-14 h-14 text-white transform transition-transform duration-500 hover:rotate-12 relative z-10" />
                
                {/* Multiple layered glow effects */}
                <div className={`absolute inset-0 rounded-3xl bg-gradient-to-r ${currentSlideData.accentColor} opacity-60 blur-lg scale-110 animate-pulse`} 
                     style={{ animationDuration: '2s' }} />
                <div className={`absolute inset-0 rounded-3xl bg-gradient-to-r ${currentSlideData.accentColor} opacity-40 blur-xl scale-125 animate-pulse`} 
                     style={{ animationDuration: '3s', animationDelay: '0.5s' }} />
                <div className={`absolute inset-0 rounded-3xl bg-gradient-to-r ${currentSlideData.accentColor} opacity-20 blur-2xl scale-150 animate-pulse`} 
                     style={{ animationDuration: '4s', animationDelay: '1s' }} />
                
                {/* Rotating ring effect */}
                <div className="absolute inset-0 rounded-3xl border-2 border-white/20 animate-spin" 
                     style={{ animationDuration: '8s' }} />
              </div>
            </div>

            {/* Title and subtitle with professional animations */}
            <div className="mb-5 space-y-2">
              <h2 
                className="text-2xl font-black tracking-tight leading-tight transform transition-all duration-1000"
                key={`title-${currentSlide}`}
                style={{ 
                  animation: 'slideInFromLeft 0.8s ease-out forwards',
                  animationDelay: '0.3s',
                  opacity: 0,
                  transform: 'translateX(-30px)'
                }}
              >
                <span 
                  className={`bg-gradient-to-r ${currentSlideData.accentColor} bg-clip-text text-transparent relative`}
                  style={{
                    backgroundSize: '200% 200%',
                    animation: 'textGradientShift 3s ease-in-out infinite',
                    textShadow: '0 0 20px rgba(255,255,255,0.1)'
                  }}
                >
                  {currentSlideData.title}
                  {/* Subtle shimmer effect */}
                  <div 
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 animate-pulse"
                    style={{
                      animation: 'shimmer 2s ease-in-out infinite',
                      animationDelay: '1s'
                    }}
                  />
                </span>
              </h2>
              <p 
                className="text-base font-light text-white/90 tracking-wide transform transition-all duration-1000 relative"
                key={`subtitle-${currentSlide}`}
                style={{ 
                  animation: 'slideInFromRight 0.8s ease-out forwards',
                  animationDelay: '0.5s',
                  opacity: 0,
                  transform: 'translateX(30px)',
                  textShadow: '0 2px 10px rgba(0,0,0,0.3)'
                }}
              >
                {currentSlideData.subtitle}
              </p>
            </div>

            {/* Description with fade animation */}
            <p 
              className="text-sm text-white/80 leading-relaxed mb-6 px-1 transform transition-all duration-1000"
              key={`description-${currentSlide}`}
              style={{ 
                animation: 'fadeInUp 0.8s ease-out forwards',
                animationDelay: '0.7s',
                opacity: 0,
                transform: 'translateY(20px)'
              }}
            >
              {currentSlideData.description}
            </p>

            {/* Hero Image Section */}
            <div 
              className="mb-6 relative"
              style={{
                animation: 'scaleIn 1s ease-out forwards',
                animationDelay: '0.8s',
                opacity: 0,
                transform: 'scale(0.95)'
              }}
            >
              <div className="relative h-44 rounded-2xl overflow-hidden shadow-2xl">
                <img 
                  src={currentSlide === 0 
                    ? "/api/assets/bradley-gossett-Hfc8VGI2ekU-unsplash_1750364320805.jpg"
                    : currentSlide === 1
                      ? "/api/assets/charles-gaudreault-xXofYCc3hqc-unsplash_1750364254393.jpg"
                      : "/api/assets/edgar-chaparro-sHfo3WOgGTU-unsplash_1750364301849.jpg"
                  }
                  alt="Fitness Professional"
                  className="w-full h-full object-cover transition-all duration-500"
                  style={{
                    filter: 'brightness(0.8) contrast(1.2) saturate(1.1)'
                  }}
                />
                
                {/* Professional gradient overlay */}
                <div 
                  className={`absolute inset-0 bg-gradient-to-t ${
                    currentSlide === 0 ? 'from-purple-900/70 via-purple-600/20 to-transparent'
                    : currentSlide === 1 ? 'from-cyan-900/70 via-cyan-600/20 to-transparent'
                    : 'from-orange-900/70 via-orange-600/20 to-transparent'
                  }`}
                />
                
                {/* Floating professional badge */}
                <div className="absolute top-3 right-3">
                  <div className={`px-3 py-1.5 rounded-full bg-gradient-to-r ${currentSlideData.accentColor} text-white text-xs font-bold shadow-xl backdrop-blur-sm border border-white/20`}>
                    ✦ Profesional
                  </div>
                </div>

                {/* Bottom stats overlay */}
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="flex justify-between items-center text-white text-xs">
                    <div className="bg-black/40 backdrop-blur-sm rounded-lg px-2 py-1 border border-white/20">
                      <span className="font-semibold">Método Científico</span>
                    </div>
                    <div className="bg-black/40 backdrop-blur-sm rounded-lg px-2 py-1 border border-white/20">
                      <span className="font-semibold">Resultados Garantizados</span>
                    </div>
                  </div>
                </div>

                {/* Shimmer effect overlay */}
                <div 
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0"
                  style={{
                    animation: 'shimmer 3s ease-in-out infinite',
                    animationDelay: '2s'
                  }}
                />
              </div>
            </div>

            {/* Features with staggered animations */}
            <div className="space-y-2 mb-8">
              {currentSlideData.features.map((feature, index) => (
                <div
                  key={`${currentSlide}-feature-${index}`}
                  className="flex items-center justify-center space-x-2 bg-white/10 backdrop-blur-sm rounded-xl py-3 px-4 border border-white/20 transform transition-all duration-1000 hover:scale-105 hover:bg-white/20"
                  style={{ 
                    animation: 'scaleIn 0.6s ease-out forwards',
                    animationDelay: `${0.9 + index * 0.1}s`,
                    opacity: 0,
                    transform: 'scale(0.9)'
                  }}
                >
                  <Star className="w-4 h-4 text-yellow-400 flex-shrink-0 animate-pulse" />
                  <span className="text-sm font-medium">{feature}</span>
                </div>
              ))}
            </div>

            {/* Premium CTA Button with multiple effects */}
            <div className="mb-4 relative">
              <Button
                onClick={handleGetStarted}
                size="lg"
                className={`w-full py-4 text-base font-bold rounded-xl bg-gradient-to-r ${currentSlideData.accentColor} text-white shadow-2xl hover:scale-105 transform transition-all duration-300 border-0 relative overflow-hidden group`}
                key={`cta-${currentSlide}`}
                style={{ 
                  animation: 'scaleIn 0.8s ease-out forwards, float 3s ease-in-out infinite',
                  animationDelay: '1.2s',
                  opacity: 0,
                  transform: 'scale(0.9)',
                  boxShadow: `0 0 40px rgba(255,255,255,0.2), 0 10px 30px rgba(0,0,0,0.3)`
                }}
              >
                {/* Multiple layered backgrounds */}
                <div className={`absolute inset-0 bg-gradient-to-r ${currentSlideData.accentColor} opacity-100`} />
                <div className="absolute inset-0 bg-gradient-to-r from-white/20 via-transparent to-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                {/* Animated shimmer effect */}
                <div 
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full"
                  style={{
                    animation: 'shimmer 2s ease-in-out infinite',
                    animationDelay: '2s'
                  }}
                />
                
                {/* Pulsing outer glow */}
                <div 
                  className={`absolute inset-0 rounded-xl bg-gradient-to-r ${currentSlideData.accentColor} opacity-50 blur-md scale-110 animate-pulse`}
                  style={{ animationDuration: '2s' }}
                />
                
                <span className="relative z-10 drop-shadow-lg">
                  Comenzar Ahora
                </span>
              </Button>
              
              {/* External glow ring */}
              <div 
                className={`absolute inset-0 rounded-xl bg-gradient-to-r ${currentSlideData.accentColor} opacity-20 blur-xl scale-125 animate-pulse pointer-events-none`}
                style={{ animationDuration: '3s', animationDelay: '0.5s' }}
              />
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