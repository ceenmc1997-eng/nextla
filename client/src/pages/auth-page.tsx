import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useOnboarding } from "@/hooks/use-onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, extendedUserSchema, type LoginData } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Eye, EyeOff, Lock, Mail, User, Phone, ArrowLeft, ArrowRight, Target, Activity, Dumbbell, Calendar } from "lucide-react";
import imagePath from "@assets/Imagen de WhatsApp 2025-06-19 a las 16.18.09_f3a57df6_1750371490621.jpg";
import { z } from "zod";

type ExtendedUserData = z.infer<typeof extendedUserSchema>;

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentView, setCurrentView] = useState<'login' | 'register'>('login');
  const [registrationStep, setRegistrationStep] = useState(1);
  const { hasSeenOnboarding, resetOnboarding } = useOnboarding();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Redirigir usuarios autenticados
  useEffect(() => {
    if (user) {
      if (user.rol === "entrenador") {
        setLocation("/trainer/dashboard");
      } else {
        setLocation("/client/dashboard");
      }
      return;
    }
  }, [user, setLocation]);

  // Verificar si ha visto el onboarding
  useEffect(() => {
    if (!user && !hasSeenOnboarding) {
      setLocation("/onboarding");
      return;
    }
  }, [user, hasSeenOnboarding, setLocation]);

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

  const registerForm = useForm<ExtendedUserData>({
    resolver: zodResolver(extendedUserSchema),
    defaultValues: {
      email: "",
      password: "",
      nombre: "",
      telefono: "",
      rol: "usuario",
      planMembresia: "gratuito",
      edad: 25,
      peso: "70",
      altura: 170,
      nivelActividad: "moderado",
      objetivo: "mantenimiento",
      experiencia: "principiante",
      entrenamientosPorSemana: 3,
      lesiones: "",
      registroCompleto: true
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

  const onRegister = async (data: ExtendedUserData) => {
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

  const nextStep = () => {
    if (registrationStep < 4) {
      setRegistrationStep(registrationStep + 1);
    }
  };

  const prevStep = () => {
    if (registrationStep > 1) {
      setRegistrationStep(registrationStep - 1);
    }
  };

  const getStepTitle = () => {
    switch (registrationStep) {
      case 1: return "Información Personal";
      case 2: return "Datos Físicos";
      case 3: return "Objetivos y Experiencia";
      case 4: return "Actividad y Entrenamientos";
      default: return "Registro";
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
                  onClick={() => {
                    if (registrationStep === 1) {
                      setCurrentView('login');
                    } else {
                      prevStep();
                    }
                  }}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="flex-1">
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent">
                    {getStepTitle()}
                  </h1>
                  <p className="text-gray-300 text-sm font-medium">
                    Paso {registrationStep} de 4 - NextLevel Fitness
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-white/10 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-pink-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(registrationStep / 4) * 100}%` }}
                />
              </div>

              {/* Register Form */}
              <Form {...registerForm}>
                <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-5">
                  <div className="min-h-[400px] overflow-y-auto scrollbar-thin scrollbar-thumb-white/20">
                    
                    {/* Step 1: Información Personal */}
                    {registrationStep === 1 && (
                      <div className="space-y-4">
                        <FormField
                          control={registerForm.control}
                          name="nombre"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <div className="relative">
                                  <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                  <Input
                                    placeholder="Nombre completo"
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
                      </div>
                    )}

                    {/* Step 2: Datos Físicos */}
                    {registrationStep === 2 && (
                      <div className="space-y-4">
                        <FormField
                          control={registerForm.control}
                          name="edad"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white text-sm font-medium">Edad</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min="16"
                                  max="100"
                                  placeholder="25"
                                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 25)}
                                />
                              </FormControl>
                              <FormMessage className="text-red-400" />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={registerForm.control}
                          name="peso"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white text-sm font-medium">Peso (kg)</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="70"
                                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage className="text-red-400" />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={registerForm.control}
                          name="altura"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white text-sm font-medium">Altura (cm)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min="100"
                                  max="250"
                                  placeholder="170"
                                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 170)}
                                />
                              </FormControl>
                              <FormMessage className="text-red-400" />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    {/* Step 3: Objetivos y Experiencia */}
                    {registrationStep === 3 && (
                      <div className="space-y-4">
                        <FormField
                          control={registerForm.control}
                          name="objetivo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white text-sm font-medium flex items-center gap-2">
                                <Target className="w-4 h-4" />
                                Objetivo Principal
                              </FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-12 bg-white/10 border-white/20 text-white rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30">
                                    <SelectValue placeholder="Selecciona tu objetivo" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="bg-gray-900 border-gray-700">
                                  <SelectItem value="ganar_musculo">Ganar músculo</SelectItem>
                                  <SelectItem value="perder_peso">Perder peso</SelectItem>
                                  <SelectItem value="mantenimiento">Mantenimiento</SelectItem>
                                  <SelectItem value="resistencia">Mejorar resistencia</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage className="text-red-400" />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={registerForm.control}
                          name="experiencia"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white text-sm font-medium flex items-center gap-2">
                                <Dumbbell className="w-4 h-4" />
                                Experiencia en Entrenamientos
                              </FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-12 bg-white/10 border-white/20 text-white rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30">
                                    <SelectValue placeholder="Selecciona tu nivel" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="bg-gray-900 border-gray-700">
                                  <SelectItem value="principiante">Principiante (0-6 meses)</SelectItem>
                                  <SelectItem value="intermedio">Intermedio (6 meses - 2 años)</SelectItem>
                                  <SelectItem value="avanzado">Avanzado (2+ años)</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage className="text-red-400" />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={registerForm.control}
                          name="lesiones"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white text-sm font-medium">Lesiones o Limitaciones</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Describe cualquier lesión, limitación física o condición médica relevante (opcional)"
                                  className="min-h-[80px] bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all resize-none"
                                  {...field}
                                  value={field.value || ""}
                                />
                              </FormControl>
                              <FormMessage className="text-red-400" />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    {/* Step 4: Actividad y Entrenamientos */}
                    {registrationStep === 4 && (
                      <div className="space-y-4">
                        <FormField
                          control={registerForm.control}
                          name="nivelActividad"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white text-sm font-medium flex items-center gap-2">
                                <Activity className="w-4 h-4" />
                                Nivel de Actividad Diaria
                              </FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-12 bg-white/10 border-white/20 text-white rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30">
                                    <SelectValue placeholder="Selecciona tu nivel de actividad" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="bg-gray-900 border-gray-700">
                                  <SelectItem value="sedentario">Sedentario (trabajo de oficina, poco ejercicio)</SelectItem>
                                  <SelectItem value="ligero">Ligero (ejercicio ligero 1-3 días/semana)</SelectItem>
                                  <SelectItem value="moderado">Moderado (ejercicio moderado 3-5 días/semana)</SelectItem>
                                  <SelectItem value="activo">Activo (ejercicio intenso 6-7 días/semana)</SelectItem>
                                  <SelectItem value="muy_activo">Muy activo (ejercicio intenso diario + trabajo físico)</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage className="text-red-400" />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={registerForm.control}
                          name="entrenamientosPorSemana"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white text-sm font-medium flex items-center gap-2">
                                <Calendar className="w-4 h-4" />
                                Entrenamientos por Semana
                              </FormLabel>
                              <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                                <FormControl>
                                  <SelectTrigger className="h-12 bg-white/10 border-white/20 text-white rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30">
                                    <SelectValue placeholder="¿Cuántos días planeas entrenar?" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="bg-gray-900 border-gray-700">
                                  <SelectItem value="1">1 día por semana</SelectItem>
                                  <SelectItem value="2">2 días por semana</SelectItem>
                                  <SelectItem value="3">3 días por semana</SelectItem>
                                  <SelectItem value="4">4 días por semana</SelectItem>
                                  <SelectItem value="5">5 días por semana</SelectItem>
                                  <SelectItem value="6">6 días por semana</SelectItem>
                                  <SelectItem value="7">7 días por semana</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage className="text-red-400" />
                            </FormItem>
                          )}
                        />

                        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                          <p className="text-white text-sm font-medium mb-2">Resumen de tu perfil:</p>
                          <div className="space-y-1 text-gray-300 text-xs">
                            <p>• Objetivo: {registerForm.watch("objetivo")?.replace("_", " ") || "No seleccionado"}</p>
                            <p>• Experiencia: {registerForm.watch("experiencia") || "No seleccionada"}</p>
                            <p>• Entrenamientos: {registerForm.watch("entrenamientosPorSemana") || 0} días/semana</p>
                            <p>• Actividad: {registerForm.watch("nivelActividad") || "No seleccionada"}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Navigation Buttons */}
                  <div className="flex gap-3 pt-4">
                    {registrationStep < 4 ? (
                      <Button
                        type="button"
                        onClick={nextStep}
                        className="w-full h-12 bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white font-semibold rounded-xl shadow-lg transform transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
                      >
                        Continuar
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        className="w-full h-12 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold rounded-xl shadow-lg transform transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                        disabled={isLoading || registerMutation.isPending}
                      >
                        {isLoading || registerMutation.isPending ? "COMPLETANDO REGISTRO..." : "COMPLETAR REGISTRO"}
                      </Button>
                    )}
                  </div>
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