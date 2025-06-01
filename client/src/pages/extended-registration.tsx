import { useState } from "react";
import * as React from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { extendedUserSchema, type ExtendedUser } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, ArrowRight, Target, Activity, Scale, Ruler, Calendar, Trophy } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function ExtendedRegistration() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const totalSteps = 4;

  // Use useEffect for navigation to avoid state updates during render
  React.useEffect(() => {
    if (!user) {
      setLocation("/auth");
      return;
    }

    if (user.registroCompleto) {
      setLocation(user.rol === "entrenador" ? "/trainer" : "/");
      return;
    }
  }, [user, setLocation]);

  // Return early but after all hooks are declared
  if (!user || user.registroCompleto) {
    return null;
  }

  const form = useForm<ExtendedUser>({
    resolver: zodResolver(extendedUserSchema),
    defaultValues: {
      email: user.email,
      password: "",
      nombre: user.nombre,
      rol: user.rol,
      telefono: user.telefono || "",
      edad: undefined,
      peso: "",
      altura: undefined,
      nivelActividad: undefined,
      objetivo: undefined,
      experiencia: undefined,
      entrenamientosPorSemana: undefined,
      lesiones: ""
    }
  });

  const completeMutation = useMutation({
    mutationFn: async (data: Partial<ExtendedUser>) => {
      const res = await apiRequest("PUT", "/api/user/complete-registration", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/user"], (oldData: any) => ({
        ...oldData,
        registroCompleto: true
      }));
      toast({
        title: "¡Registro completado!",
        description: "Bienvenido a FitTracker Pro"
      });
      setLocation(user.rol === "entrenador" ? "/trainer" : "/");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const onSubmit = async (data: ExtendedUser) => {
    setIsLoading(true);
    try {
      await completeMutation.mutateAsync(data);
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = async () => {
    const fieldsToValidate = getFieldsForStep(currentStep);
    const isValid = await form.trigger(fieldsToValidate as any);
    
    if (isValid) {
      if (currentStep < totalSteps) {
        setCurrentStep(currentStep + 1);
      } else {
        form.handleSubmit(onSubmit)();
      }
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const getFieldsForStep = (step: number) => {
    switch (step) {
      case 1:
        return ["edad", "peso", "altura"];
      case 2:
        return ["nivelActividad"];
      case 3:
        return ["objetivo", "experiencia"];
      case 4:
        return ["entrenamientosPorSemana"];
      default:
        return [];
    }
  };

  const progress = (currentStep / totalSteps) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Trophy className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            ¡Vamos a conocerte mejor!
          </h1>
          <p className="text-muted-foreground text-sm">
            Personaliza tu experiencia fitness en {currentStep} de {totalSteps} pasos
          </p>
          <Progress value={progress} className="mt-4" />
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">
              {currentStep === 1 && "Datos físicos básicos"}
              {currentStep === 2 && "Nivel de actividad"}
              {currentStep === 3 && "Objetivos y experiencia"}
              {currentStep === 4 && "Preferencias de entrenamiento"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form className="space-y-4">
                {/* Paso 1: Datos físicos */}
                {currentStep === 1 && (
                  <div className="space-y-4 animate-fade-in">
                    <FormField
                      control={form.control}
                      name="edad"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center space-x-2">
                            <Calendar className="w-4 h-4" />
                            <span>Edad</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="25"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="peso"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center space-x-2">
                            <Scale className="w-4 h-4" />
                            <span>Peso actual (kg)</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.1"
                              placeholder="70.5"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="altura"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center space-x-2">
                            <Ruler className="w-4 h-4" />
                            <span>Altura (cm)</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="175"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* Paso 2: Nivel de actividad */}
                {currentStep === 2 && (
                  <div className="space-y-4 animate-fade-in">
                    <FormField
                      control={form.control}
                      name="nivelActividad"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center space-x-2">
                            <Activity className="w-4 h-4" />
                            <span>¿Cuál es tu nivel de actividad actual?</span>
                          </FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecciona tu nivel de actividad" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="sedentario">
                                <div className="space-y-1">
                                  <div className="font-medium">Sedentario</div>
                                  <div className="text-xs text-muted-foreground">
                                    Poco o nada de ejercicio
                                  </div>
                                </div>
                              </SelectItem>
                              <SelectItem value="ligero">
                                <div className="space-y-1">
                                  <div className="font-medium">Ligero</div>
                                  <div className="text-xs text-muted-foreground">
                                    Ejercicio ligero 1-3 días/semana
                                  </div>
                                </div>
                              </SelectItem>
                              <SelectItem value="moderado">
                                <div className="space-y-1">
                                  <div className="font-medium">Moderado</div>
                                  <div className="text-xs text-muted-foreground">
                                    Ejercicio moderado 3-5 días/semana
                                  </div>
                                </div>
                              </SelectItem>
                              <SelectItem value="activo">
                                <div className="space-y-1">
                                  <div className="font-medium">Activo</div>
                                  <div className="text-xs text-muted-foreground">
                                    Ejercicio intenso 6-7 días/semana
                                  </div>
                                </div>
                              </SelectItem>
                              <SelectItem value="muy_activo">
                                <div className="space-y-1">
                                  <div className="font-medium">Muy activo</div>
                                  <div className="text-xs text-muted-foreground">
                                    Ejercicio muy intenso, entrenamiento 2x/día
                                  </div>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* Paso 3: Objetivos y experiencia */}
                {currentStep === 3 && (
                  <div className="space-y-4 animate-fade-in">
                    <FormField
                      control={form.control}
                      name="objetivo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center space-x-2">
                            <Target className="w-4 h-4" />
                            <span>¿Cuál es tu objetivo principal?</span>
                          </FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecciona tu objetivo" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="ganar_musculo">
                                <div className="space-y-1">
                                  <div className="font-medium">Ganar músculo</div>
                                  <div className="text-xs text-muted-foreground">
                                    Aumentar masa muscular y fuerza
                                  </div>
                                </div>
                              </SelectItem>
                              <SelectItem value="perder_peso">
                                <div className="space-y-1">
                                  <div className="font-medium">Perder peso</div>
                                  <div className="text-xs text-muted-foreground">
                                    Reducir grasa corporal
                                  </div>
                                </div>
                              </SelectItem>
                              <SelectItem value="mantenimiento">
                                <div className="space-y-1">
                                  <div className="font-medium">Mantenimiento</div>
                                  <div className="text-xs text-muted-foreground">
                                    Mantener forma física actual
                                  </div>
                                </div>
                              </SelectItem>
                              <SelectItem value="resistencia">
                                <div className="space-y-1">
                                  <div className="font-medium">Resistencia</div>
                                  <div className="text-xs text-muted-foreground">
                                    Mejorar resistencia cardiovascular
                                  </div>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="experiencia"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>¿Cuál es tu experiencia en ejercicio?</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecciona tu nivel" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="principiante">Principiante (menos de 6 meses)</SelectItem>
                              <SelectItem value="intermedio">Intermedio (6 meses - 2 años)</SelectItem>
                              <SelectItem value="avanzado">Avanzado (más de 2 años)</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* Paso 4: Preferencias de entrenamiento */}
                {currentStep === 4 && (
                  <div className="space-y-4 animate-fade-in">
                    <FormField
                      control={form.control}
                      name="entrenamientosPorSemana"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>¿Cuántos días por semana quieres entrenar?</FormLabel>
                          <Select 
                            onValueChange={(value) => field.onChange(parseInt(value))} 
                            value={field.value?.toString()}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecciona los días" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="1">1 día por semana</SelectItem>
                              <SelectItem value="2">2 días por semana</SelectItem>
                              <SelectItem value="3">3 días por semana</SelectItem>
                              <SelectItem value="4">4 días por semana</SelectItem>
                              <SelectItem value="5">5 días por semana</SelectItem>
                              <SelectItem value="6">6 días por semana</SelectItem>
                              <SelectItem value="7">7 días por semana</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="lesiones"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>¿Tienes alguna lesión o limitación? (opcional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Describe cualquier lesión o limitación física que debamos conocer..."
                              className="resize-none"
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                          <FormDescription>
                            Esta información nos ayudará a personalizar tus rutinas de manera segura
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </form>
            </Form>

            {/* Navigation buttons */}
            <div className="flex justify-between mt-8">
              <Button
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="flex items-center space-x-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Anterior</span>
              </Button>

              <Button
                onClick={nextStep}
                disabled={isLoading || completeMutation.isPending}
                className="gradient-primary text-white flex items-center space-x-2"
              >
                <span>
                  {currentStep === totalSteps 
                    ? (isLoading || completeMutation.isPending ? "Finalizando..." : "Finalizar")
                    : "Siguiente"
                  }
                </span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
