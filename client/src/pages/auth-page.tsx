import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useOnboarding } from "@/hooks/use-onboarding";
import { useEmailValidation } from "@/hooks/useEmailValidation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, extendedUserSchema, type LoginData } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Eye, EyeOff, Lock, Mail, User, Phone, ArrowLeft, ArrowRight, Target, Activity, Dumbbell, Calendar, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

type ExtendedUserData = z.infer<typeof extendedUserSchema>;

export default function AuthPage() {
  const { user, loginMutation, logoutMutation, registerMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentView, setCurrentView] = useState<'login' | 'register'>('login');
  const [registrationStep, setRegistrationStep] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState<'mensual' | 'trimestral' | 'semestral' | null>(null);
  // Variable eliminada - ya no necesaria con nueva lógica
  const { hasSeenOnboarding, resetOnboarding } = useOnboarding();
  const { toast } = useToast();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { emailStatus, checkEmail, resetEmailStatus } = useEmailValidation();

  // Redirigir usuarios autenticados
  useEffect(() => {
    if (user && !loginMutation.isPending && !registerMutation.isPending) {
      console.log("Auth page: Usuario autenticado, redirigiendo...");
      if (user.rol === "entrenador") {
        setLocation("/trainer/dashboard");
      } else {
        setLocation("/client/dashboard");
      }
      return;
    }
  }, [user, setLocation, loginMutation.isPending, registerMutation.isPending]);

  // Limpiar estado de email cuando cambie la vista
  useEffect(() => {
    resetEmailStatus();
  }, [currentView, resetEmailStatus]);

  // Verificar si ha visto el onboarding
  useEffect(() => {
    if (!user && !hasSeenOnboarding) {
      setLocation("/onboarding");
      return;
    }
  }, [user, hasSeenOnboarding, setLocation]);

  // Configurar timeout de 15 segundos para regresar al onboarding (solo en login, no en registro)
  useEffect(() => {
    // No activar el temporizador durante el proceso de registro
    if (currentView === 'register') {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      return;
    }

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
  }, [resetOnboarding, setLocation, currentView]);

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
      confirmPassword: "",
      nombre: "",
      telefono: "",
      rol: "usuario",
      planMembresia: "mensual",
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

  // Función mejorada para manejar el envío del registro con debounce
  const handleRegistrationSubmit = async () => {
    // Prevenir múltiples clics con estado detallado
    if (isLoading || registerMutation.isPending) {
      console.log("Registro ya en progreso, ignorando clic adicional", {
        isLoading,
        isPending: registerMutation.isPending
      });
      return;
    }

    // Validar que estemos en el paso correcto
    if (registrationStep !== 5) {
      console.log("No en paso 5, no se puede registrar. Paso actual:", registrationStep);
      return;
    }

    console.log("=== INICIANDO REGISTRO DESDE BOTÓN ===");
    setIsLoading(true);
    
    try {
      // Validar formulario antes de proceder
      const isValid = registerForm.formState.isValid;
      if (!isValid) {
        console.log("Formulario no válido, ejecutando validación...");
        const validationResult = await registerForm.trigger();
        console.log("Resultado de validación:", validationResult);
        
        if (!validationResult) {
          console.log("Validación falló:", registerForm.formState.errors);
          setIsLoading(false);
          toast({
            title: "Formulario incompleto",
            description: "Por favor completa todos los campos requeridos",
            variant: "destructive"
          });
          return;
        }
      }
      
      // Obtener datos actuales del formulario
      const formData = registerForm.getValues();
      console.log("Datos actuales del formulario:", formData);
      console.log("Plan seleccionado:", selectedPlan);
      
      // Validar que haya un plan seleccionado
      if (!selectedPlan && !formData.planMembresia) {
        setIsLoading(false);
        toast({
          title: "Plan requerido",
          description: "Por favor selecciona un plan de membresía",
          variant: "destructive"
        });
        return;
      }
      
      // Remover confirmPassword antes de enviar al backend
      const { confirmPassword, ...registrationData } = formData;
      
      // Preparar datos con tipos correctos
      const preparedData = {
        ...registrationData,
        planMembresia: selectedPlan || registrationData.planMembresia
      };
      
      console.log("Datos preparados para backend:", preparedData);
      
      // Registrar el usuario completo con el plan seleccionado
      const result = await registerMutation.mutateAsync(preparedData);
      console.log("Usuario registrado exitosamente:", result);
      
      // El registro exitoso redirigirá automáticamente al dashboard
      toast({
        title: "¡Registro exitoso!",
        description: "Te estamos redirigiendo a tu dashboard...",
        variant: "default"
      });
      
    } catch (error) {
      console.error("Error completo en registro:", error);
      console.error("Tipo de error:", typeof error);
      console.error("Stack trace:", error instanceof Error ? error.stack : "No stack");
      
      // Manejo de errores más específico
      let errorMessage = "Error al crear la cuenta. Intenta nuevamente.";
      if (error instanceof Error) {
        if (error.message.includes("email")) {
          errorMessage = "Este email ya está registrado";
        } else if (error.message.includes("network") || error.message.includes("fetch")) {
          errorMessage = "Error de conexión. Verifica tu internet e intenta nuevamente.";
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Error en el registro",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onRegister = async (data: ExtendedUserData) => {
    // Esta función ya no se usa directamente, pero la mantenemos por compatibilidad
    console.log("onRegister llamada - redirigiendo a handleRegistrationSubmit");
    await handleRegistrationSubmit();
  };



  const nextStep = async () => {
    // Definir los campos requeridos para cada paso
    const getFieldsForStep = (step: number) => {
      switch (step) {
        case 1:
          return ['nombre', 'email', 'telefono', 'password', 'confirmPassword'];
        case 2:
          return ['edad', 'peso', 'altura'];
        case 3:
          return ['objetivo', 'experiencia'];
        case 4:
          return ['nivelActividad', 'entrenamientosPorSemana'];
        case 5:
          return ['planMembresia'];
        default:
          return [];
      }
    };

    const fieldsToValidate = getFieldsForStep(registrationStep);
    const isValid = await registerForm.trigger(fieldsToValidate as any);

    // Validación especial para el paso 1: verificar disponibilidad de email
    if (registrationStep === 1) {
      const email = registerForm.getValues('email');
      
      // Si el email no está disponible, no permitir avanzar
      if (emailStatus.isAvailable === false) {
        toast({
          variant: "destructive",
          title: "Email no disponible",
          description: "Este correo ya está registrado. Usa un email diferente o inicia sesión.",
          duration: 4000
        });
        return;
      }

      // Si aún estamos verificando el email, no permitir avanzar
      if (emailStatus.isChecking) {
        toast({
          variant: "destructive",
          title: "Verificando email",
          description: "Por favor espera mientras verificamos el email.",
          duration: 3000
        });
        return;
      }

      // Si no sabemos si el email está disponible, verificarlo
      if (emailStatus.isAvailable === null && email && email.includes('@')) {
        checkEmail(email);
        toast({
          title: "Verificando email",
          description: "Verificando disponibilidad del correo...",
          duration: 2000
        });
        return;
      }
    }

    if (isValid && registrationStep < 5) {
      setRegistrationStep(registrationStep + 1);
    } else if (!isValid) {
      // Mostrar mensaje de error si hay campos faltantes
      const errors = registerForm.formState.errors;
      console.log('Errores de validación:', errors);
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
      case 5: return "Plan de Membresía";
      default: return "Registro";
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Base background color */}
      <div className="absolute inset-0 bg-slate-900 z-0" />

      {/* Professional gradient background */}
      <div className="absolute inset-0 z-5 bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900" />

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
                    Paso {registrationStep} de 5 - NextLevel Fitness
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-white/10 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-pink-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(registrationStep / 5) * 100}%` }}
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
                                    className={`pl-12 pr-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all ${
                                      emailStatus.isAvailable === false ? 'border-red-500 focus:border-red-500' : 
                                      emailStatus.isAvailable === true ? 'border-green-500 focus:border-green-500' : ''
                                    }`}
                                    {...field}
                                    onChange={(e) => {
                                      field.onChange(e);
                                      const email = e.target.value;
                                      if (timeoutRef.current) {
                                        clearTimeout(timeoutRef.current);
                                      }
                                      timeoutRef.current = setTimeout(() => {
                                        checkEmail(email);
                                      }, 800);
                                    }}
                                  />
                                  {/* Email validation status icon */}
                                  <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                                    {emailStatus.isChecking && (
                                      <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                                    )}
                                    {!emailStatus.isChecking && emailStatus.isAvailable === true && (
                                      <CheckCircle className="w-5 h-5 text-green-500" />
                                    )}
                                    {!emailStatus.isChecking && emailStatus.isAvailable === false && (
                                      <XCircle className="w-5 h-5 text-red-500" />
                                    )}
                                  </div>
                                </div>
                              </FormControl>
                              <FormMessage className="text-red-400" />
                              {/* Email validation messages */}
                              <div className="min-h-[24px] mt-2">
                                {(() => {
                                  console.log('Rendering email status:', emailStatus);
                                  if (emailStatus.isChecking) {
                                    return (
                                      <div className="flex items-center space-x-2">
                                        <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                                        <p className="text-blue-400 text-sm">Verificando disponibilidad...</p>
                                      </div>
                                    );
                                  }
                                  
                                  if (emailStatus.isAvailable === false) {
                                    return (
                                      <div className="flex items-center space-x-2">
                                        <XCircle className="w-4 h-4 text-red-400" />
                                        <p className="text-red-400 text-sm font-medium">
                                          Este correo ya está registrado. Intenta iniciar sesión.
                                        </p>
                                      </div>
                                    );
                                  }
                                  
                                  if (emailStatus.isAvailable === true) {
                                    return (
                                      <div className="flex items-center space-x-2">
                                        <CheckCircle className="w-4 h-4 text-green-400" />
                                        <p className="text-green-400 text-sm font-medium">Correo disponible</p>
                                      </div>
                                    );
                                  }
                                  
                                  if (emailStatus.error) {
                                    return (
                                      <div className="flex items-center space-x-2">
                                        <XCircle className="w-4 h-4 text-red-400" />
                                        <p className="text-red-400 text-sm">Error verificando el correo</p>
                                      </div>
                                    );
                                  }
                                  
                                  return null;
                                })()}
                              </div>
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
                                    type="tel"
                                    placeholder="Teléfono (10 dígitos)"
                                    maxLength={10}
                                    className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                                    {...field}
                                    value={field.value || ""}
                                    onChange={(e) => {
                                      const value = e.target.value.replace(/\D/g, ''); // Solo números
                                      field.onChange(value);
                                    }}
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
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === '' || (/^\d+$/.test(value) && parseInt(value) >= 16 && parseInt(value) <= 100)) {
                                      field.onChange(value === '' ? undefined : parseInt(value));
                                    }
                                  }}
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
                                  type="number"
                                  min="30"
                                  max="200"
                                  step="0.1"
                                  placeholder="70"
                                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/30 transition-all"
                                  {...field}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    // Solo permitir números y un punto decimal
                                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                      field.onChange(value);
                                    }
                                  }}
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

                    {/* Step 5: Plan de Membresía */}
                    {registrationStep === 5 && (
                      <div className="space-y-6">
                        <div className="text-center space-y-2">
                          <h3 className="text-lg font-semibold text-white">Selecciona tu Plan de Membresía</h3>
                          <p className="text-gray-300 text-sm">Acceso completo a entrenamientos, dietas y seguimiento personalizado</p>
                        </div>

                        <FormField
                          control={registerForm.control}
                          name="planMembresia"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <div className="space-y-3">
                                  {/* Plan Mensual */}
                                  <button
                                    type="button"
                                    className={`relative p-4 rounded-xl border transition-all cursor-pointer w-full text-left ${
                                      field.value === 'mensual' 
                                        ? 'border-pink-500 bg-pink-500/10' 
                                        : 'border-white/20 bg-white/5 hover:border-white/30'
                                    }`}
                                    onClick={() => {
                                      field.onChange('mensual');
                                      setSelectedPlan('mensual');
                                    }}
                                  >
                                    <div className="flex justify-between items-center">
                                      <div>
                                        <h4 className="text-white font-semibold">Plan Mensual</h4>
                                        <p className="text-gray-300 text-sm">Acceso completo por 1 mes</p>
                                      </div>
                                      <div className="text-right">
                                        <p className="text-gray-400 text-sm line-through">$900 MXN</p>
                                        <p className="text-pink-400 text-lg font-bold">$799 MXN</p>
                                      </div>
                                    </div>
                                  </button>

                                  {/* Plan Trimestral */}
                                  <button
                                    type="button"
                                    className={`relative p-4 rounded-xl border transition-all cursor-pointer w-full text-left ${
                                      field.value === 'trimestral' 
                                        ? 'border-pink-500 bg-pink-500/10' 
                                        : 'border-white/20 bg-white/5 hover:border-white/30'
                                    }`}
                                    onClick={() => {
                                      field.onChange('trimestral');
                                      setSelectedPlan('trimestral');
                                    }}
                                  >
                                    <div className="absolute -top-2 right-4">
                                      <span className="bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs px-2 py-1 rounded-full font-semibold">
                                        MÁS POPULAR
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <div>
                                        <h4 className="text-white font-semibold">Plan Trimestral</h4>
                                        <p className="text-gray-300 text-sm">Acceso completo por 3 meses</p>
                                        <p className="text-green-400 text-xs font-medium">Ahorra $600 MXN</p>
                                      </div>
                                      <div className="text-right">
                                        <p className="text-gray-400 text-sm line-through">$2,400 MXN</p>
                                        <p className="text-pink-400 text-lg font-bold">$1,800 MXN</p>
                                        <p className="text-gray-300 text-xs">$600/mes</p>
                                      </div>
                                    </div>
                                  </button>

                                  {/* Plan Semestral */}
                                  <button
                                    type="button"
                                    className={`relative p-4 rounded-xl border transition-all cursor-pointer w-full text-left ${
                                      field.value === 'semestral' 
                                        ? 'border-pink-500 bg-pink-500/10' 
                                        : 'border-white/20 bg-white/5 hover:border-white/30'
                                    }`}
                                    onClick={() => {
                                      field.onChange('semestral');
                                      setSelectedPlan('semestral');
                                    }}
                                  >
                                    <div className="absolute -top-2 right-4">
                                      <span className="bg-gradient-to-r from-green-500 to-green-600 text-white text-xs px-2 py-1 rounded-full font-semibold">
                                        MEJOR VALOR
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <div>
                                        <h4 className="text-white font-semibold">Plan Semestral</h4>
                                        <p className="text-gray-300 text-sm">Acceso completo por 6 meses</p>
                                        <p className="text-green-400 text-xs font-medium">Ahorra $1,500 MXN</p>
                                      </div>
                                      <div className="text-right">
                                        <p className="text-gray-400 text-sm line-through">$3,900 MXN</p>
                                        <p className="text-pink-400 text-lg font-bold">$2,400 MXN</p>
                                        <p className="text-gray-300 text-xs">$400/mes</p>
                                      </div>
                                    </div>
                                  </button>
                                </div>
                              </FormControl>
                              <FormMessage className="text-red-400" />
                            </FormItem>
                          )}
                        />

                        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                          <h4 className="text-white font-medium mb-2">Incluido en todos los planes:</h4>
                          <div className="space-y-1 text-gray-300 text-sm">
                            <p>✓ Rutinas de entrenamiento personalizadas</p>
                            <p>✓ Planes nutricionales completos</p>
                            <p>✓ Seguimiento de progreso detallado</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Navigation Buttons */}
                  <div className="flex gap-3 pt-4">
                    {registrationStep > 1 && (
                      <Button
                        type="button"
                        onClick={prevStep}
                        className="h-12 px-6 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl backdrop-blur-sm transition-all duration-200 flex items-center gap-2"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Atrás
                      </Button>
                    )}

                    {registrationStep < 5 ? (
                      <Button
                        type="button"
                        onClick={nextStep}
                        className="flex-1 h-12 bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white font-semibold rounded-xl shadow-lg transform transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
                      >
                        Continuar
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={() => handleRegistrationSubmit()}
                        className="flex-1 h-12 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold rounded-xl shadow-lg transform transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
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