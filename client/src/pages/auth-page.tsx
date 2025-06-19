import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useOnboarding } from "@/hooks/use-onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, registerSchema, type LoginData, type RegisterData } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Eye, EyeOff, Lock, Mail, User, Phone, ArrowLeft } from "lucide-react";
import imagePath from "@assets/charles-gaudreault-xXofYCc3hqc-unsplash(1)_1750370219220.jpg";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentView, setCurrentView] = useState<'login' | 'register'>('login');
  const { hasSeenOnboarding, resetOnboarding } = useOnboarding();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Verificar si ha visto el onboarding
  useEffect(() => {
    if (!hasSeenOnboarding) {
      setLocation("/onboarding");
      return;
    }
  }, [hasSeenOnboarding, setLocation]);

  // Configurar timeout de 15 segundos para regresar al onboarding
  useEffect(() => {
    const resetTimer = () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        resetOnboarding();
        setLocation("/onboarding");
      }, 15000);
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    
    resetTimer();

    const resetTimerHandler = () => resetTimer();
    events.forEach(event => {
      document.addEventListener(event, resetTimerHandler, true);
    });

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      events.forEach(event => {
        document.removeEventListener(event, resetTimerHandler, true);
      });
    };
  }, [resetOnboarding, setLocation]);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      if (user.registroCompleto) {
        setLocation(user.rol === "entrenador" ? "/trainer" : "/user/dashboard");
      } else {
        setLocation("/complete-registration");
      }
    }
  }, [user, setLocation]);

  const loginForm = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: ""
    }
  });

  const registerForm = useForm<RegisterData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      nombre: "",
      rol: "usuario",
      telefono: ""
    }
  });

  const onLogin = async (data: LoginData) => {
    setIsLoading(true);
    try {
      const result = await loginMutation.mutateAsync(data);
      console.log("Login exitoso:", result);
    } catch (error) {
      console.error("Error en login:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRegister = async (data: RegisterData) => {
    setIsLoading(true);
    try {
      const result = await registerMutation.mutateAsync(data);
      console.log("Registro exitoso:", result);
    } catch (error) {
      console.error("Error en registro:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Base background color */}
      <div className="absolute inset-0 bg-slate-900 z-0" />
      
      {/* Fitness background image */}
      <div 
        className="absolute inset-0 z-5"
        style={{
          backgroundImage: `url(${imagePath})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      />
      
      {/* Gradient overlay for readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/85 z-10" />
      
      {/* Additional texture overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-transparent to-purple-900/20 z-15" />
      
      {/* Header oval shape decoration - matching onboarding */}
      <div className="absolute top-0 left-0 w-full h-40 z-5 pointer-events-none">
        <div 
          className="w-full h-full bg-gradient-to-br from-pink-500/50 to-purple-600/50 backdrop-blur-sm"
          style={{
            clipPath: 'ellipse(140% 100% at 50% 0%)'
          }}
        />
      </div>
      
      {/* Content */}
      <div className="relative z-20 flex-1 flex flex-col justify-center px-6 py-8">
        <div className="w-full max-w-sm mx-auto">
          
          {/* Login View */}
          {currentView === 'login' && (
            <div className="space-y-8">
              {/* Header */}
              <div className="text-center text-white space-y-3">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent">
                  Acceso Exclusivo
                </h1>
                <p className="text-gray-300 text-base font-medium">
                  Plataforma NextLevel Fitness
                </p>
                <p className="text-gray-400 text-sm">
                  Conecta con tu entrenador personal
                </p>
              </div>

              {/* Login Form */}
              <Form {...loginForm}>
                <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                  <FormField
                    control={loginForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="relative">
                            <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <Input
                              type="email"
                              placeholder="Email profesional"
                              className="pl-12 h-14 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="text-red-400" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={loginForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="relative">
                            <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <Input
                              type={showPassword ? "text" : "password"}
                              placeholder="Clave de acceso"
                              className="pl-12 pr-12 h-14 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                              {...field}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                            >
                              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage className="text-red-400" />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full h-14 bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white font-semibold rounded-xl shadow-lg transform transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] mt-6"
                    disabled={isLoading || loginMutation.isPending}
                  >
                    {isLoading || loginMutation.isPending ? "AUTENTICANDO..." : "ACCEDER A LA PLATAFORMA"}
                  </Button>
                </form>
              </Form>

              {/* Footer Links */}
              <div className="text-center">
                <div className="text-gray-400 text-sm">
                  ¿Nuevo en la plataforma?{' '}
                  <button
                    onClick={() => setCurrentView('register')}
                    className="text-pink-400 hover:text-pink-300 transition-colors font-medium"
                  >
                    Solicitar acceso
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Register View */}
          {currentView === 'register' && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center text-white space-x-3">
                <button
                  onClick={() => setCurrentView('login')}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent">
                    Registro Profesional
                  </h1>
                  <p className="text-gray-300 text-base font-medium">
                    Plataforma NextLevel Fitness
                  </p>
                  <p className="text-gray-400 text-sm">
                    Únete a nuestro ecosistema de entrenamiento
                  </p>
                </div>
              </div>

              {/* Register Form */}
              <Form {...registerForm}>
                <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                  <FormField
                    control={registerForm.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="relative">
                            <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <Input
                              placeholder="Nombre profesional"
                              className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="text-red-400" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={registerForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="relative">
                            <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <Input
                              type="email"
                              placeholder="Correo electrónico"
                              className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="text-red-400" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={registerForm.control}
                    name="telefono"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="relative">
                            <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <Input
                              placeholder="Teléfono (opcional)"
                              className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                              {...field}
                              value={field.value || ""}
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="text-red-400" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={registerForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="relative">
                            <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <Input
                              type={showRegisterPassword ? "text" : "password"}
                              placeholder="Contraseña"
                              className="pl-12 pr-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                              {...field}
                            />
                            <button
                              type="button"
                              onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                            >
                              {showRegisterPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage className="text-red-400" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={registerForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="relative">
                            <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <Input
                              type={showConfirmPassword ? "text" : "password"}
                              placeholder="Confirmar contraseña"
                              className="pl-12 pr-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                              {...field}
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                            >
                              {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage className="text-red-400" />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full h-12 bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white font-semibold rounded-xl shadow-lg transform transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] mt-6"
                    disabled={isLoading || registerMutation.isPending}
                  >
                    {isLoading || registerMutation.isPending ? "CREANDO..." : "REGISTRARSE"}
                  </Button>
                </form>
              </Form>

              {/* Footer Links */}
              <div className="text-center mt-6">
                <div className="text-gray-400 text-sm">
                  ¿Ya tienes una cuenta?{' '}
                  <button
                    onClick={() => setCurrentView('login')}
                    className="text-pink-400 hover:text-pink-300 transition-colors font-medium"
                  >
                    Iniciar sesión
                  </button>
                </div>
              </div>
            </div>
          )}


        </div>
      </div>
    </div>
  );
}