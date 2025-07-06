import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Dumbbell, Utensils, Target, Star, Users, Trophy, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { useOnboarding } from "@/hooks/use-onboarding";
import { useAuth } from "@/hooks/use-auth";

const slides = [
  {
    icon: Star,
    title: "Planes de Membresía",
    subtitle: "Selecciona tu Plan Ideal",
    description: "Acceso completo a entrenamientos, dietas y seguimiento personalizado",
    features: ["Planes flexibles", "Mejor valor", "Acceso total"],
    bgGradient: "from-slate-900 via-indigo-900 to-slate-900",
    accentColor: "from-pink-400 to-pink-600",
    isPlansSlide: true
  },
  {
    icon: Dumbbell,
    title: "Entrenamiento Profesional",
    subtitle: "Plataforma NextLevel Fitness",
    description: "Rutinas personalizadas diseñadas por entrenadores profesionales. Progresa de forma constante con entrenamientos que se adaptan a tu evolución personal.",
    features: ["Rutinas exclusivas", "Progreso medible", "Acompañamiento profesional"],
    bgGradient: "from-slate-900 via-indigo-900 to-slate-900",
    accentColor: "from-pink-400 to-pink-600"
  },
  {
    icon: Utensils,
    title: "Nutrición Inteligente", 
    subtitle: "Alimentación Profesional",
    description: "Planes nutricionales balanceados y profesionales, diseñados para complementar tu entrenamiento y maximizar tus resultados.",
    features: ["Planes personalizados", "Seguimiento nutricional", "Resultados garantizados"],
    bgGradient: "from-slate-900 via-indigo-900 to-slate-900",
    accentColor: "from-pink-400 to-pink-600"
  },
  {
    icon: Target,
    title: "Transformación Total",
    subtitle: "Tu mejor versión te espera", 
    description: "Con seguimiento personalizado y herramientas profesionales, transformarás tu cuerpo y alcanzarás la mejor versión de ti mismo.",
    features: ["Seguimiento 24/7", "Coaching personalizado", "Comunidad exclusiva"],
    bgGradient: "from-slate-900 via-indigo-900 to-slate-900",
    accentColor: "from-pink-400 to-pink-600"
  }
];

export default function OnboardingPage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [, setLocation] = useLocation();
  const { markOnboardingComplete } = useOnboarding();
  const { user, logoutMutation } = useAuth();

  // Redirigir usuarios autenticados
  useEffect(() => {
    if (user) {
      console.log("Onboarding: Usuario autenticado, redirigiendo...");
      if (user.rol === "entrenador") {
        setLocation("/trainer/dashboard");
      } else {
        setLocation("/client/dashboard");
      }
      return;
    }
  }, [user, setLocation]);
  
  // Touch handling for mobile swipe gestures
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  // Auto-progression logic - 15 seconds for first slide, 2 seconds for others
  useEffect(() => {
    if (!isAutoPlaying) return;

    const duration = currentSlide === 0 ? 8000 : 2000; // 8 seconds for plans slide, 2 seconds for others

    const timer = setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, duration);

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
      
      {/* Dynamic gradient background */}
      <div 
        className={`absolute inset-0 z-5 transition-all duration-1000 ease-in-out bg-gradient-to-br ${currentSlideData.bgGradient}`}
      />
      
      {/* Gradient overlay for readability - matching login style */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/85 z-10" />
      
      {/* Additional texture overlay - matching login */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-transparent to-purple-900/20 z-15" />

      {/* Header oval shape decoration - behind content */}
      <div className="absolute top-0 left-0 w-full h-40 z-5 pointer-events-none">
        <div 
          className="w-full h-full bg-gradient-to-br from-pink-500/50 to-purple-600/50 backdrop-blur-sm"
          style={{
            clipPath: 'ellipse(140% 100% at 50% 0%)'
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

        {/* Professional Content Area - scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="w-full max-w-md mx-auto text-center space-y-4">
            {/* Professional Icon - compact */}
            <div className="mb-4 flex justify-center">
              <div 
                className="relative p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm shadow-2xl"
                style={{ 
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
                }}
              >
                <currentSlideData.icon className="w-12 h-12 text-white" />
              </div>
            </div>

            {/* Professional Titles - compact with solid readability */}
            <div className="mb-4 space-y-2 bg-black/85 rounded-xl p-4 border border-pink-500/40">
              <h2 className="text-2xl font-bold text-white leading-tight" style={{ 
                textShadow: '0 0 15px rgba(0,0,0,1), 3px 3px 6px rgba(0,0,0,1)', 
                filter: 'drop-shadow(0 0 3px #000)' 
              }}>
                {currentSlideData.title}
              </h2>
              <p className="text-base text-white font-semibold" style={{ 
                textShadow: '0 0 10px rgba(0,0,0,1), 2px 2px 4px rgba(0,0,0,1)', 
                filter: 'drop-shadow(0 0 2px #000)' 
              }}>
                {currentSlideData.subtitle}
              </p>
            </div>

            {/* Professional Description - visible white text */}
            <div className="mb-4 bg-black/85 rounded-lg p-4 border border-pink-500/40">
              <p className="text-sm text-white leading-relaxed font-medium text-center" style={{ 
                textShadow: '0 0 8px rgba(0,0,0,1), 2px 2px 4px rgba(0,0,0,1)', 
                filter: 'drop-shadow(0 0 2px #000)' 
              }}>
                {currentSlideData.description}
              </p>
            </div>

            {/* Plans Section - Exact match to reference image */}
            {currentSlideData.isPlansSlide && (
              <div className="space-y-3 mb-4">
                {/* Plan Mensual - Exact style match */}
                <div className="relative bg-gradient-to-r from-purple-800 to-pink-800 rounded-xl p-4 border border-pink-500/30 backdrop-blur-sm transform hover:scale-[1.02] transition-all duration-500 shadow-xl animate-fade-in">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-white font-bold text-lg">Plan Mensual</h3>
                      <p className="text-white/80 text-sm">Acceso completo por 1 mes</p>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-300 text-sm line-through">$900 MXN</p>
                      <p className="text-white text-xl font-bold">$799 MXN</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="bg-pink-500 text-white text-xs px-3 py-1 rounded-full font-bold animate-bounce">
                      MÁS POPULAR
                    </span>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-r from-pink-500/10 to-purple-500/10 rounded-xl animate-pulse"></div>
                </div>

                {/* Plan Trimestral - Exact style match */}
                <div className="relative bg-gradient-to-r from-green-800 to-emerald-800 rounded-xl p-4 border border-green-500/30 backdrop-blur-sm transform hover:scale-[1.02] transition-all duration-500 shadow-xl animate-fade-in animation-delay-150">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-white font-bold text-lg">Plan Trimestral</h3>
                      <p className="text-white/80 text-sm">Acceso completo por 3 meses</p>
                      <p className="text-green-400 text-xs font-semibold">Ahorra $600 MXN</p>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-300 text-sm line-through">$2,400 MXN</p>
                      <p className="text-white text-xl font-bold">$1,800 MXN</p>
                      <p className="text-green-300 text-xs">$600/mes</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="bg-green-500 text-white text-xs px-3 py-1 rounded-full font-bold">
                      MEJOR VALOR
                    </span>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-xl animate-pulse"></div>
                </div>

                {/* Plan Semestral - Exact style match */}
                <div className="relative bg-gradient-to-r from-blue-800 to-indigo-800 rounded-xl p-4 border border-blue-500/30 backdrop-blur-sm transform hover:scale-[1.02] transition-all duration-500 shadow-xl animate-fade-in animation-delay-300">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-white font-bold text-lg">Plan Semestral</h3>
                      <p className="text-white/80 text-sm">Acceso completo por 6 meses</p>
                      <p className="text-blue-400 text-xs font-semibold">Ahorra $1,500 MXN</p>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-300 text-sm line-through">$3,900 MXN</p>
                      <p className="text-white text-xl font-bold">$2,400 MXN</p>
                      <p className="text-blue-300 text-xs">$400/mes</p>
                    </div>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-indigo-500/10 rounded-xl animate-pulse"></div>
                </div>

                {/* Included Features - Exact style match */}
                <div className="bg-gray-900/90 rounded-xl p-4 border border-gray-600/40 backdrop-blur-sm animate-fade-in animation-delay-450">
                  <h4 className="text-white font-semibold text-base mb-3">Incluido en todos los planes:</h4>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-3 animate-slide-right animation-delay-500">
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                      <span className="text-white/90 text-sm">Rutinas de entrenamiento personalizadas</span>
                    </div>
                    <div className="flex items-center space-x-3 animate-slide-right animation-delay-600">
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                      <span className="text-white/90 text-sm">Planes nutricionales completos</span>
                    </div>
                    <div className="flex items-center space-x-3 animate-slide-right animation-delay-700">
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                      <span className="text-white/90 text-sm">Seguimiento de progreso detallado</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Professional Features List - show only for non-plans slides */}
            {!currentSlideData.isPlansSlide && (
              <div className="space-y-2 mb-6">
                {currentSlideData.features.map((feature, index) => (
                  <div
                    key={`${currentSlide}-feature-${index}`}
                    className="flex items-center space-x-3 bg-black/90 backdrop-blur-md rounded-lg py-3 px-4 border border-pink-500/60 shadow-xl"
                  >
                    <Star className="w-4 h-4 text-pink-400 flex-shrink-0" />
                    <span className="text-xs font-bold text-white" style={{ 
                      textShadow: '0 0 8px rgba(0,0,0,1), 2px 2px 4px rgba(0,0,0,1)', 
                      filter: 'drop-shadow(0 0 2px #000)' 
                    }}>
                      {feature}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Professional CTA Button - different style for plans slide */}
            <div className="mb-6">
              {currentSlideData.isPlansSlide ? (
                <Button
                  onClick={nextSlide}
                  className="w-full h-14 text-base font-bold rounded-xl bg-gradient-to-r from-pink-500 to-pink-600 text-white shadow-xl hover:from-pink-600 hover:to-pink-700 transition-all duration-300 border-0"
                >
                  CONTINUAR
                </Button>
              ) : (
                <Button
                  onClick={handleGetStarted}
                  className="w-full h-12 text-base font-bold rounded-xl bg-gradient-to-r from-pink-500 to-pink-600 text-white shadow-xl hover:from-pink-600 hover:to-pink-700 transition-all duration-300 border-0"
                >
                  {currentSlide === slides.length - 1 ? 'COMENZAR AHORA' : 'CONTINUAR'}
                </Button>
              )}
            </div>
          </div>
        </div>



        {/* Bottom gradient overlay */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
      </div>
    </div>
  );
}