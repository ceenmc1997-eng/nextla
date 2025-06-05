import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertDietaSchema, type InsertDieta } from "@shared/schema";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  Search, 
  Filter, 
  Users,
  Eye,
  Edit,
  Trash2,
  ChefHat,
  Apple,
  Calendar,
  Target,
  Utensils,
  Clock,
  Save,
  X,
  CheckCircle,
  AlertCircle,
  Dumbbell,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Activity,
  TrendingUp
} from "lucide-react";

// Schema para comidas individuales
const comidaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  tipo: z.enum(["desayuno", "almuerzo", "merienda", "cena"]),
  calorias: z.number().min(0),
  proteinas: z.number().min(0),
  carbohidratos: z.number().min(0),
  grasas: z.number().min(0),
  ingredientes: z.array(z.string()),
  instrucciones: z.string().optional(),
  dia: z.number().min(1).max(7) // Día de la semana (1-7)
});

// Schema para asignación de dieta
const asignacionSchema = z.object({
  usuarioId: z.number(),
  dietaId: z.number(),
  fechaInicio: z.date().optional(),
  fechaFin: z.date().optional()
});

// Tipos de comida para cada día
const tiposComida = ["desayuno", "almuerzo", "merienda", "cena"] as const;
const diasSemana = [
  { id: 1, nombre: "Lunes" },
  { id: 2, nombre: "Martes" },
  { id: 3, nombre: "Miércoles" },
  { id: 4, nombre: "Jueves" },
  { id: 5, nombre: "Viernes" },
  { id: 6, nombre: "Sábado" },
  { id: 7, nombre: "Domingo" }
];

export default function TrainerNutrition() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados del diálogo
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedDiet, setSelectedDiet] = useState<any>(null);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [editingDiet, setEditingDiet] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  // Estados para la creación de dietas
  const [activeDay, setActiveDay] = useState(1);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [activeMealType, setActiveMealType] = useState<"desayuno" | "almuerzo" | "merienda" | "cena">("desayuno");
  const [planSemanal, setPlanSemanal] = useState<Map<string, z.infer<typeof comidaSchema>>>(new Map());
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;

  // Estados para modal de confirmación de edición
  const [showEditConfirmDialog, setShowEditConfirmDialog] = useState(false);
  const [editConfirmData, setEditConfirmData] = useState<{
    diaEditado: number;
    otrosDiasConComidas: number[];
    onConfirm: (aplicarATodos: boolean) => void;
  } | null>(null);

  // Estados para comida actual
  const [currentComida, setCurrentComida] = useState<Partial<z.infer<typeof comidaSchema>>>({
    tipo: "desayuno",
    calorias: 0,
    proteinas: 0,
    carbohidratos: 0,
    grasas: 0,
    ingredientes: [],
    nombre: "",
    instrucciones: "",
    dia: 1
  });
  const [ingredienteActual, setIngredienteActual] = useState("");

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: dietas = [], isLoading: dietasLoading, error: dietasError } = useQuery({
    queryKey: ["/api/dietas"],
    queryFn: async () => {
      console.log("Fetching dietas for trainer...");
      const response = await fetch("/api/dietas", {
        credentials: "include"
      });
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      console.log("Dietas received:", data);
      return Array.isArray(data) ? data : [];
    },
    enabled: !!user && user.rol === "entrenador",
    staleTime: 30 * 1000, // 30 segundos - más frecuente para ver cambios
    cacheTime: 5 * 60 * 1000, // 5 minutos
    retry: 2,
    refetchOnWindowFocus: true, // Refrescar cuando se enfoca la ventana
    refetchOnMount: true // Siempre refrescar al montar
  });

  const { data: usuarios = [], isLoading: usuariosLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    queryFn: () => apiRequest("/api/usuarios"),
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    retry: 2
  });

  // Schema específico para el formulario (sin el campo comidas requerido)
  const dietFormSchema = insertDietaSchema.omit({ comidas: true });

  // Forms
  const dietForm = useForm<Omit<InsertDieta, 'comidas'>>({
    resolver: zodResolver(dietFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivoCaloriasdiarias: 2000,
      duracionDias: 15
    }
  });

  const assignForm = useForm<z.infer<typeof asignacionSchema>>({
    resolver: zodResolver(asignacionSchema),
    defaultValues: {
      usuarioId: 0,
      dietaId: 0
    }
  });

  // Mutations
  const createDietMutation = useMutation({
    mutationFn: async (data: InsertDieta) => {
      console.log("Enviando datos de dieta:", data);

      try {
        const response = await fetch("/api/dietas", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(data)
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();
        console.log("Respuesta del servidor:", result);
        return result;
      } catch (error) {
        console.error("Error en la petición:", error);
        throw error;
      }
    },
    onSuccess: (newDiet) => {
      console.log("Dieta creada exitosamente:", newDiet);

      // Análisis del plan creado
      const comidas = newDiet.comidas || [];
      const diasUnicos = new Set(comidas.map((c: any) => c.dia)).size;
      const duracion = newDiet.duracionDias || 15;

      toast({
        title: "✅ Dieta creada exitosamente",
        description: `Plan de ${duracion} días con ${comidas.length} comidas distribuidas en ${diasUnicos} días únicos. ¡Lista para asignar!`
      });

      // Invalidar las queries para refrescar la lista de dietas
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] }).catch(console.error);
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/stats"] }).catch(console.error);

      // Refetch manual para asegurar que los datos se actualicen
      queryClient.refetchQueries({ queryKey: ["/api/dietas"] }).catch(console.error);

      resetForm();
    },
    onError: (error: any) => {
      console.error("Error creating diet:", error);
      toast({
        title: "❌ Error al crear dieta",
        description: error.message || "No se pudo crear la dieta. Por favor intenta de nuevo.",
        variant: "destructive"
      });
    }
  });

  const assignDietMutation = useMutation({
    mutationFn: async (data: z.infer<typeof asignacionSchema>) => {
      // Si hay usuarios seleccionados múltiples, asignar a cada uno
      if (selectedUsers.length > 0) {
        const promises = selectedUsers.map(usuarioId =>
          apiRequest("/api/dietas/asignar", {
            method: "POST",
            body: JSON.stringify({
              ...data,
              usuarioId
            })
          })
        );
        return Promise.all(promises);
      } else {
        // Asignación individual
        return await apiRequest("/api/dietas/asignar", {
          method: "POST",
          body: JSON.stringify(data)
        });
      }
    },
    onSuccess: () => {
      const count = selectedUsers.length > 0 ? selectedUsers.length : 1;
      toast({
        title: "✅ Dieta asignada",
        description: `La dieta ha sido asignada exitosamente a ${count} usuario(s)`
      });
      setShowAssignDialog(false);
      setSelectedUsers([]);
      assignForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo asignar la dieta",
        variant: "destructive"
      });
    }
  });

  const updateDietMutation = useMutation({
    mutationFn: async (data: InsertDieta & { id: number }) => {
      console.log("Actualizando dieta con ID:", data.id);
      console.log("Datos a enviar:", data);

      const response = await fetch(`/api/dietas/${data.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          nombre: data.nombre,
          descripcion: data.descripcion,
          objetivoCaloriasdiarias: data.objetivoCaloriasdiarias,
          comidas: data.comidas
        })
      });

      console.log("Respuesta del servidor:", response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("Error del servidor:", errorData);
        throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      console.log("Respuesta exitosa:", result);
      return result;
    },
    onSuccess: (result) => {
      console.log("Dieta actualizada exitosamente en el cliente:", result);
      toast({
        title: "✅ Dieta actualizada",
        description: "La dieta ha sido actualizada exitosamente"
      });
      // Invalidar y refrescar la cache de dietas
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      queryClient.refetchQueries({ queryKey: ["/api/dietas"] });
      // Resetear formulario completamente incluyendo el modo de edición
      resetForm(true);
    },
    onError: (error: any) => {
      console.error("Error actualizando dieta en el cliente:", error);
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo actualizar la dieta",
        variant: "destructive"
      });
    }
  });

  const deleteDietMutation = useMutation({
    mutationFn: async (dietId: number) => {
      console.log("Eliminando dieta:", dietId);

      const response = await fetch(`/api/dietas/${dietId}`, {
        method: "DELETE",
        credentials: "include"
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "✅ Dieta eliminada",
        description: "La dieta ha sido eliminada exitosamente"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      queryClient.refetchQueries({ queryKey: ["/api/dietas"] });
      setShowDeleteDialog(false);
      setSelectedDiet(null);
      console.log("Dieta eliminada exitosamente");
    },
    onError: (error: any) => {
      console.error("Error deleting diet:", error);
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo eliminar la dieta",
        variant: "destructive"
      });
    }
  });

  // Funciones auxiliares
  const resetForm = (cancelarEdicion = true) => {
    console.log("=== RESETEANDO FORMULARIO ===");
    console.log("Cancelar edición:", cancelarEdicion);

    // Primero cerrar el modal
    setShowCreateDialog(false);

    // Luego resetear todos los estados en la próxima tick
    setTimeout(() => {
      // Solo resetear modo de edición si se cancela explícitamente
      if (cancelarEdicion) {
        console.log("Cancelando modo de edición");
        setIsEditMode(false);
        setEditingDiet(null);
      } else {
        console.log("Manteniendo estado de edición");
      }

      // Reset form con valores por defecto
      dietForm.reset({
        nombre: "",
        descripcion: "",
        objetivoCaloriasdiarias: 2000,
        duracionDias: 15
      });

      setPlanSemanal(new Map());
      setActiveDay(1);
      setSelectedDays([]);
      setActiveMealType("desayuno");
      setCurrentStep(1);

      // Reset currentComida con todos los campos
      const resetFields: any = {
        tipo: "desayuno",
        calorias: 0,
        proteinas: 0,
        carbohidratos: 0,
        grasas: 0,
        ingredientes: [],
        nombre: "",
        instrucciones: "",
        dia: 1
      };

      // Limpiar campos específicos del plan completo
      tiposComida.forEach(tipo => {
        resetFields[`${tipo}_nombre`] = "";
        resetFields[`${tipo}_calorias`] = 0;
        resetFields[`${tipo}_proteinas`] = 0;
        resetFields[`${tipo}_carbohidratos`] = 0;
        resetFields[`${tipo}_grasas`] = 0;
        resetFields[`${tipo}_ingredientes`] = "";
        resetFields[`${tipo}_instrucciones`] = "";
      });

      setCurrentComida(resetFields);

      console.log("Formulario reseteado completamente");
    }, 100);
  };

  const addIngrediente = () => {
    if (ingredienteActual.trim()) {
      setCurrentComida(prev => ({
        ...prev,
        ingredientes: [...(prev.ingredientes || []), ingredienteActual.trim()]
      }));
      setIngredienteActual("");
    }
  };

  const removeIngrediente = (index: number) => {
    setCurrentComida(prev => ({
      ...prev,
      ingredientes: prev.ingredientes?.filter((_, i) => i !== index) || []
    }));
  };

  const toggleDaySelection = (dayId: number) => {
    setSelectedDays(prev => 
      prev.includes(dayId) 
        ? prev.filter(d => d !== dayId)
        : [...prev, dayId]
    );
  };

  const assignToSelectedDays = () => {
    if (selectedDays.length === 0) {
      toast({
        title: "⚠️ Datos incompletos",
        description: "Por favor selecciona al menos un día",
        variant: "destructive"
      });
      return;
    }

    // Verificar que al menos una comida tenga datos
    const hasAnyMealData = tiposComida.some(tipo => 
      currentComida[`${tipo}_nombre`] && 
      currentComida[`${tipo}_calorias`]
    );

    if (!hasAnyMealData) {
      toast({
        title: "⚠️ Datos incompletos",
        description: "Por favor completa al menos una comida (nombre y calorías)",
        variant: "destructive"
      });
      return;
    }

    // Detectar si hay días que ya tienen comidas programadas
    const diasConComidasExistentes = selectedDays.filter(dia => 
      tiposComida.some(tipo => getComidaFromPlan(dia, tipo))
    );

    const diasVacios = selectedDays.filter(dia => 
      !tiposComida.some(tipo => getComidaFromPlan(dia, tipo))
    );

    // Función para procesar los días finales - declarada antes de ser usada
    const procesarDiasFinales = (diasFinales: number[], modoActualizacion: string) => {
      console.log("=== EJECUTANDO procesarDiasFinales ===");
      console.log("Días finales:", diasFinales);
      console.log("Modo actualización:", modoActualizacion);
      console.log("Current comida data:", currentComida);

      const newPlan = new Map(planSemanal);
      const diasTexto = diasFinales.map(dia => diasSemana.find(d => d.id === dia)?.nombre).join(", ");
      let comidasCreadas = 0;
      let comidasActualizadas = 0;

      diasFinales.forEach(dia => {
        tiposComida.forEach(tipoComida => {
          // Solo crear la comida si tiene datos
          if (currentComida[`${tipoComida}_nombre`]) {
            const key = `${dia}-${tipoComida}`;
            const ingredientesArray = currentComida[`${tipoComida}_ingredientes`] 
              ? currentComida[`${tipoComida}_ingredientes`].split(',').map(i => i.trim()).filter(Boolean)
              : [];

            const comidaCompleta = {
              nombre: currentComida[`${tipoComida}_nombre`] || "",
              tipo: tipoComida,
              calorias: currentComida[`${tipoComida}_calorias`] || 0,
              proteinas: currentComida[`${tipoComida}_proteinas`] || 0,
              carbohidratos: currentComida[`${tipoComida}_carbohidratos`] || 0,
              grasas: currentComida[`${tipoComida}_grasas`] || 0,
              ingredientes: ingredientesArray,
              instrucciones: currentComida[`${tipoComida}_instrucciones`] || "",
              dia: dia
            } as z.infer<typeof comidaSchema>;

            console.log(`Creando/actualizando comida para día ${dia}, tipo ${tipoComida}:`, comidaCompleta);

            // Verificar si ya existía la comida
            const existeComida = newPlan.has(key);
            newPlan.set(key, comidaCompleta);

            if (existeComida) {
              comidasActualizadas++;
            } else {
              comidasCreadas++;
            }
          }
        });
      });

      console.log("Plan anterior size:", planSemanal.size);
      console.log("Plan nuevo size:", newPlan.size);
      console.log("Comidas creadas:", comidasCreadas);
      console.log("Comidas actualizadas:", comidasActualizadas);

      // Actualizar el estado del plan semanal
      setPlanSemanal(newPlan);

      // Reset form - limpiar todos los campos del plan completo
      const resetFields: any = {
        tipo: activeMealType,
        calorias: 0,
        proteinas: 0,
        carbohidratos: 0,
        grasas: 0,
        ingredientes: [],
        nombre: "",
        instrucciones: "",
        dia: activeDay
      };

      // Limpiar campos específicos del plan completo
      tiposComida.forEach(tipo => {
        resetFields[`${tipo}_nombre`] = "";
        resetFields[`${tipo}_calorias`] = 0;
        resetFields[`${tipo}_proteinas`] = 0;
        resetFields[`${tipo}_carbohidratos`] = 0;
        resetFields[`${tipo}_grasas`] = 0;
        resetFields[`${tipo}_ingredientes`] = "";
        resetFields[`${tipo}_instrucciones`] = "";
      });

      setCurrentComida(resetFields);
      setSelectedDays([]);

      // Mensaje diferenciado según el modo de actualización
      let mensaje = "";
      if (modoActualizacion === "actualizar_uno") {
        mensaje = `Se ha actualizado específicamente "${diasTexto}" con ${comidasActualizadas + comidasCreadas} comidas`;
      } else if (modoActualizacion === "actualizar_todos") {
        mensaje = `Se han aplicado los cambios a ${diasFinales.length} días: ${diasTexto}`;
      } else if (comidasCreadas > 0 && comidasActualizadas > 0) {
        mensaje = `Se han creado ${comidasCreadas} comidas nuevas y actualizado ${comidasActualizadas} comidas existentes para: ${diasTexto}`;
      } else if (comidasCreadas > 0) {
        mensaje = `Se han creado ${comidasCreadas} comidas para: ${diasTexto}`;
      } else if (comidasActualizadas > 0) {
        mensaje = `Se han actualizado ${comidasActualizadas} comidas para: ${diasTexto}`;
      }

      toast({
        title: "✅ Plan procesado exitosamente",
        description: `${mensaje}. Los cambios han sido aplicados correctamente.`
      });

      console.log("=== FIN procesarDiasFinales ===");
    };

    // NUEVA LÓGICA: Validar intención de edición
    let diasFinales = [...selectedDays];
    let modoActualizacion = "crear"; // "crear", "actualizar_uno", "actualizar_todos"

    // Caso 1: Solo hay 1 día seleccionado y tiene comidas existentes (edición específica)
    if (selectedDays.length === 1 && diasConComidasExistentes.length === 1) {
      const diaEditado = selectedDays[0];
      const diaInfo = diasSemana.find(d => d.id === diaEditado);

      // Verificar si hay otros días con comidas en el plan
      const otrosDiasConComidas = Array.from(new Set(Array.from(planSemanal.values()).map(c => c.dia)))
        .filter(dia => dia !== diaEditado);

      if (otrosDiasConComidas.length > 0) {
        // Hay otros días con comidas, mostrar modal de confirmación profesional
        setEditConfirmData({
          diaEditado,
          otrosDiasConComidas,
          onConfirm: (aplicarATodos: boolean) => {
            console.log("=== CONFIRMACIÓN RECIBIDA ===");
            console.log("Aplicar a todos:", aplicarATodos);

            let diasParaProcesar: number[];
            let modo: string;

            if (aplicarATodos) {
              // Actualizar todos los días con comidas
              diasParaProcesar = [diaEditado, ...otrosDiasConComidas];
              modo = "actualizar_todos";

              toast({
                title: "📋 Aplicando a múltiples días",
                description: `Los cambios se aplicarán a ${diasParaProcesar.length} días: ${diasParaProcesar.map(d => diasSemana.find(ds => ds.id === d)?.nombre).join(", ")}`,
              });
            } else {
              // Solo actualizar el día específico
              diasParaProcesar = [diaEditado];
              modo = "actualizar_uno";

              toast({
                title: "🎯 Edición específica",
                description: `Los cambios se aplicarán solo a ${diaInfo?.nombre}`,
              });
            }

            console.log("Procesando días:", diasParaProcesar);
            console.log("Modo:", modo);

            // Ejecutar el procesamiento inmediatamente
            procesarDiasFinales(diasParaProcesar, modo);
          }
        });
        setShowEditConfirmDialog(true);
        return; // Salir aquí para esperar la confirmación del usuario
      } else {
        modoActualizacion = "actualizar_uno";
        diasFinales = [selectedDays[0]];
      }
    }
    // Caso 2: Múltiples días seleccionados con comidas existentes
    else if (selectedDays.length > 1 && diasConComidasExistentes.length > 0) {
      // Usar el modal profesional también para múltiples días
      const diaEjemplo = diasConComidasExistentes[0]; // Tomar el primer día como ejemplo

      setEditConfirmData({
        diaEditado: diaEjemplo,
        otrosDiasConComidas: diasConComidasExistentes.slice(1), // Los demás días
        onConfirm: (aplicarATodos: boolean) => {
          console.log("=== CONFIRMACIÓN MÚLTIPLES DÍAS ===");
          console.log("Aplicar a todos:", aplicarATodos);

          let diasParaProcesar: number[];
          let modo: string;

          if (aplicarATodos) {
            // Sobrescribir todos los días seleccionados
            diasParaProcesar = selectedDays;
            modo = "actualizar_todos";

            toast({
              title: "⚠️ Sobrescribiendo múltiples días",
              description: `Los cambios se aplicarán a TODOS los ${selectedDays.length} días seleccionados`,
            });
          } else {
            // Solo procesar días vacíos
            if (diasVacios.length === 0) {
              toast({
                title: "ℹ️ Sin cambios",
                description: "Todos los días seleccionados ya tienen comidas. No se realizaron cambios.",
              });
              return;
            }
            diasParaProcesar = diasVacios;
            modo = "crear";

            toast({
              title: "📝 Días filtrados",
              description: `Se aplicarán las comidas solo a los ${diasVacios.length} días vacíos`,
            });
          }

          console.log("Procesando días múltiples:", diasParaProcesar);
          console.log("Modo:", modo);

          // Ejecutar el procesamiento
          procesarDiasFinales(diasParaProcesar, modo);
        }
      });
      setShowEditConfirmDialog(true);
      return; // Salir aquí para esperar la confirmación del usuario
    }

    // Procesar directamente si no necesita confirmación especial
    console.log("=== PROCESAMIENTO DIRECTO ===");
    console.log("Días finales:", diasFinales);
    console.log("Modo:", modoActualizacion);
    procesarDiasFinales(diasFinales, modoActualizacion);
  };

  const saveComidaToPlan = () => {
    if (!currentComida.nombre || !currentComida.tipo || !currentComida.dia) {
      toast({
        title: "⚠️ Datos incompletos",
        description: "Por favor completa todos los campos obligatorios",
        variant: "destructive"
      });
      return;
    }

    const key = `${currentComida.dia}-${currentComida.tipo}`;
    const comidaCompleta = {
      ...currentComida,
      calorias: currentComida.calorias || 0,
      proteinas: currentComida.proteinas || 0,
      carbohidratos: currentComida.carbohidratos || 0,
      grasas: currentComida.grasas || 0,
      ingredientes: currentComida.ingredientes || [],
      instrucciones: currentComida.instrucciones || "",
      dia: activeDay,
      tipo: activeMealType
    } as z.infer<typeof comidaSchema>;

    const newPlan = new Map(planSemanal);
    newPlan.set(key, comidaCompleta);
    setPlanSemanal(newPlan);

    // Reset current meal form
    setCurrentComida({
      tipo: activeMealType,
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: [],
      nombre: "",
      instrucciones: "",
      dia: activeDay
    });

    toast({
      title: "✅ Comida guardada",
      description: `${comidaCompleta.nombre} ha sido agregada al plan del ${diasSemana.find(d => d.id === activeDay)?.nombre}`
    });
  };

  const removeComidaFromPlan = (dia: number, tipo: string) => {
    const key = `${dia}-${tipo}`;
    const newPlan = new Map(planSemanal);
    newPlan.delete(key);
    setPlanSemanal(newPlan);
  };

  const getComidaFromPlan = (dia: number, tipo: string) => {
    const key = `${dia}-${tipo}`;
    return planSemanal.get(key);
  };

  const getTotalCaloriasDia = (dia: number) => {
    return tiposComida.reduce((total, tipo) => {
      const comida = getComidaFromPlan(dia, tipo);
      return total + (comida?.calorias || 0);
    }, 0);
  };

  const getTotalCaloriasSemana = () => {
    return Array.from(planSemanal.values()).reduce((total, comida) => total + comida.calorias, 0);
  };

  // Función para generar plan completo según duración
  const generarPlanCompleto = (planSemanalBase: Map<string, z.infer<typeof comidaSchema>>, duracion: number) => {
    console.log("=== GENERANDO PLAN COMPLETO ===");
    console.log("Duración seleccionada:", duracion, "días");
    console.log("Plan semanal base:", planSemanalBase);

    const comidasCompletas: z.infer<typeof comidaSchema>[] = [];
    const comidasBase = Array.from(planSemanalBase.values());

    if (duracion === 15) {
      // 15 días: 3 semanas de días hábiles (lunes a viernes)
      console.log("Generando plan de 15 días (3 semanas, L-V)");

      let diaContador = 1;
      for (let semana = 1; semana <= 3; semana++) {
        // Para cada semana, solo procesar días hábiles (1-5 = lunes a viernes)
        for (let diaSemana = 1; diaSemana <= 5; diaSemana++) {
          const comidasDelDia = comidasBase.filter(c => c.dia === diaSemana);

          comidasDelDia.forEach(comida => {
            comidasCompletas.push({
              ...comida,
              dia: diaContador
            });
          });

          diaContador++;
          if (diaContador > 15) break;
        }
        if (diaContador > 15) break;
      }
    } else if (duracion === 30) {
      // 30 días: 4 semanas completas (lunes a domingo)
      console.log("Generando plan de 30 días (4 semanas completas)");

      for (let diaActual = 1; diaActual <= 30; diaActual++) {
        // Calcular el día de la semana (1-7) basado en el día actual
        const diaSemana = ((diaActual - 1) % 7) + 1;

        const comidasDelDia = comidasBase.filter(c => c.dia === diaSemana);

        comidasDelDia.forEach(comida => {
          comidasCompletas.push({
            ...comida,
            dia: diaActual
          });
        });
        }
      }<replit_final_file>
      } else {
      //      // Plan semanal normal (7 días)
      console.log("Manteniendo plan semanal base");
      comidasCompletas.push(...comidasBase);
    }

    console.log("Plan completo generado:", comidasCompletas.length, "comidas");
    console.log("Días únicos en el plan:", new Set(comidasCompletas.map(c => c.dia)).size);
    console.log("Distribución de días:", comidasCompletas.map(c => c.dia).sort((a, b) => a - b));

    // Validación adicional para plan de 15 días
    if (duracion === 15) {
      const diasUnicos = new Set(comidasCompletas.map(c => c.dia));
      const diasEsperados = Array.from({length: 15}, (_, i) => i + 1);
      const diasConComidas = diasEsperados.filter(dia => diasUnicos.has(dia));

      console.log("Validación plan 15 días:");
      console.log("- Días esperados:", diasEsperados);
      console.log("- Días con comidas:", Array.from(diasUnicos).sort((a, b) => a - b));
      console.log("- Cobertura:", Math.round((diasUnicos.size / 15) * 100) + "%");

      if (diasUnicos.size > 0) {
        toast({
          title: "✅ Plan de 15 días generado",
          description: `Se crearon ${comidasCompletas.length} comidas distribuidas en ${diasUnicos.size} días únicos del plan de 15 días.`
        });
      }
    }

    return comidasCompletas;
  };

  const onSubmit = (data: Omit<InsertDieta, 'comidas'>) => {
    console.log("=== INICIO onSubmit ===");
    console.log("Enviando datos del formulario:", data);
    console.log("Duración seleccionada en formulario:", data.duracionDias);
    console.log("Plan semanal actual:", planSemanal);
    console.log("Tamaño del plan semanal:", planSemanal.size);
    console.log("isEditMode:", isEditMode);
    console.log("editingDiet:", editingDiet);

    if (planSemanal.size === 0) {
      console.warn("Plan semanal vacío");
      toast({
        title: "⚠️ Plan incompleto",
        description: "Por favor agrega al menos una comida al plan semanal",
        variant: "destructive"
      });
      return;
    }

    // Validar datos del formulario
    if (!data.nombre || data.nombre.trim() === "") {
      console.warn("Nombre de dieta faltante");
      toast({
        title: "⚠️ Campo requerido",
        description: "El nombre de la dieta es requerido",
        variant: "destructive"
      });
      return;
    }

    if (!data.objetivoCaloriasdiarias || data.objetivoCaloriasdiarias <= 0) {
      console.warn("Objetivo calórico inválido");
      toast({
        title: "⚠️ Campo requerido",
        description: "El objetivo calórico debe ser mayor a 0",
        variant: "destructive"
      });
      return;
    }

    // Generar plan completo según duración - asegurar que se usa el valor correcto
    const duracion = data.duracionDias !== undefined ? data.duracionDias : 15;
    console.log("Duración final a usar:", duracion);
    console.log("Valor desde formulario:", data.duracionDias);
    console.log("Datos completos del formulario:", data);
    const comidasCompletas = generarPlanCompleto(planSemanal, duracion);
    console.log("Comidas generadas para", duracion, "días:", comidasCompletas);

    const finalData = {
      ...data,
      comidas: comidasCompletas,
      creadoPor: user?.id || 999 // Asegurar que tenemos el ID del usuario
    };

    console.log("Datos finales a enviar:", finalData);

    // Verificar si estamos en modo edición
    console.log("=== VERIFICANDO MODO ===");
    console.log("isEditMode:", isEditMode);
    console.log("editingDiet:", editingDiet);
    console.log("editingDiet?.id:", editingDiet?.id);

    if (isEditMode && editingDiet?.id) {
      console.log("=== MODO EDICIÓN CONFIRMADO ===");
      console.log("Dieta a actualizar:", editingDiet);
      console.log("ID de la dieta:", editingDiet.id);

      toast({
        title: "🔄 Procesando...",
        description: "Actualizando la dieta. Por favor espera.",
      });

      updateDietMutation.mutate({
        ...finalData,
        id: editingDiet.id
      });
    } else {
      console.log("=== MODO CREACIÓN CONFIRMADO ===");
      console.log("Razón para creación:", !isEditMode ? "No está en modo edición" : "No hay ID de dieta");

      toast({
        title: "🔄 Procesando...",
        description: "Creando la dieta semanal. Por favor espera.",
      });

      createDietMutation.mutate(finalData);
    }

    console.log("=== FIN onSubmit ===");
  };

  const startEditDiet = (diet: any) => {
    console.log("=== INICIANDO EDICIÓN DE DIETA ===");
    console.log("Dieta seleccionada para editar:", diet);
    console.log("ID de la dieta:", diet.id);

    // Configurar el modo edición ANTES de resetear
    setEditingDiet(diet);
    setIsEditMode(true);

    console.log("Estados de edición configurados:");
    console.log("- setEditingDiet:", diet);
    console.log("- setIsEditMode:", true);

    // Luego resetear solo los datos del formulario, no los estados de modo
    setTimeout(() => {
      // Limpiar solo los campos del formulario
      dietForm.reset({
        nombre: "",
        descripcion: "",
        objetivoCaloriasdiarias: 2000,
        duracionDias: 15
      });

      setPlanSemanal(new Map());
      setActiveDay(1);
      setSelectedDays([]);
      setActiveMealType("desayuno");
      setCurrentStep(1);

      // Reset currentComida con todos los campos
      const resetFields: any = {
        tipo: "desayuno",
        calorias: 0,
        proteinas: 0,
        carbohidratos: 0,
        grasas: 0,
        ingredientes: [],
        nombre: "",
        instrucciones: "",
        dia: 1
      };

      // Limpiar campos específicos del plan completo
      tiposComida.forEach(tipo => {
        resetFields[`${tipo}_nombre`] = "";
        resetFields[`${tipo}_calorias`] = 0;
        resetFields[`${tipo}_proteinas`] = 0;
        resetFields[`${tipo}_carbohidratos`] = 0;
        resetFields[`${tipo}_grasas`] = 0;
        resetFields[`${tipo}_ingredientes`] = "";
        resetFields[`${tipo}_instrucciones`] = "";
      });

      setCurrentComida(resetFields);

      // Cargar datos de la dieta a editar
      dietForm.setValue("nombre", diet.nombre);
      dietForm.setValue("descripcion", diet.descripcion || "");
      dietForm.setValue("objetivoCaloriasdiarias", diet.objetivoCaloriasdiarias);
      dietForm.setValue("duracionDias", diet.duracionDias || 15);

      console.log("Datos cargados para edición:", {
        nombre: diet.nombre,
        duracionDias: diet.duracionDias || 15,
        objetivoCaloriasdiarias: diet.objetivoCaloriasdiarias
      });

      // Cargar plan semanal existente
      const newPlan = new Map();
      if (diet.comidas && Array.isArray(diet.comidas)) {
        diet.comidas.forEach((comida: any) => {
          const key = `${comida.dia}-${comida.tipo}`;
          newPlan.set(key, comida);
        });
      }
      setPlanSemanal(newPlan);

      // Abrir el modal
      setShowCreateDialog(true);

      toast({
        title: "✏️ Modo edición activado",
        description: `Editando "${diet.nombre}". Puedes revisar la información básica y luego ir al plan semanal.`,
      });

      console.log("=== CONFIGURACIÓN DE EDICIÓN COMPLETADA ===");
      console.log("- Step inicial:", 1);
      console.log("- Plan semanal cargado con", newPlan.size, "comidas");
      console.log("- isEditMode debería ser:", true);
      console.log("- editingDiet debería ser:", diet);
    }, 100);
  };

  const onSubmitAssign = (data: z.infer<typeof asignacionSchema>) => {
    if (selectedUsers.length === 0 && !data.usuarioId) {
      toast({
        title: "⚠️ Selección requerida",
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }
    assignDietMutation.mutate(data);
  };

  // Debug logs
  console.log("TrainerNutrition - dietasLoading:", dietasLoading);
  console.log("TrainerNutrition - dietasError:", dietasError);
  console.log("TrainerNutrition - dietas:", dietas);
  console.log("TrainerNutrition - user:", user);

  if (dietasLoading || usuariosLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 p-4">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-muted-foreground">Cargando datos...</p>
            </div>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/trainer/nutrition" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header optimizado para móviles */}
        <div className="bg-gray-50 px-4 pt-4 pb-4">
          {/* Card principal con gradiente y estadísticas */}
          <div className="bg-gradient-to-r from-green-500 via-blue-500 to-blue-600 rounded-3xl p-4 sm:p-6 text-white shadow-lg">
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                  <ChefHat className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-xl sm:text-2xl font-bold mb-1 sm:mb-2">¡Hola, {user?.nombre?.split(' ')[0] || 'Entrenador'}!</h1>
                  <p className="text-white/90 text-sm sm:text-base">Gestión Nutricional</p>
                </div>
              </div>
              <Button 
                onClick={() => setShowCreateDialog(true)} 
                className="bg-white/20 hover:bg-white/30 text-white rounded-full w-10 h-10 sm:w-12 sm:h-12 p-0 flex items-center justify-center backdrop-blur flex-shrink-0"
              >
                <Plus className="h-5 w-5 sm:h-6 sm:w-6" />
              </Button>
            </div>

            {/* Grid de estadísticas optimizado para móviles con datos reales */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {/* Total Dietas */}
              <div className="bg-white/15 backdrop-blur rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center">
                    <Apple className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/80 font-medium">Total</div>
                    <div className="text-xs text-white/70 hidden sm:block">Dietas</div>
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  {Array.isArray(dietas) ? dietas.length : 0}
                </div>
              </div>

              {/* Dietas Activas - Solo las que tienen comidas reales */}
              <div className="bg-white/15 backdrop-blur rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center">
                    <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/80 font-medium">Activas</div>
                    <div className="text-xs text-white/70 hidden sm:block">Planes</div>
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  {Array.isArray(dietas) ? dietas.filter(d => {
                    if (!d.comidas) return false;

                    const comidas = Array.isArray(d.comidas) ? d.comidas : 
                                   typeof d.comidas === 'string' ? JSON.parse(d.comidas || '[]') : [];

                    return comidas.length > 0;
                  }).length : 0}
                </div>
              </div>

              {/* Duración Promedio Real */}
              <div className="bg-white/15 backdrop-blur rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center">
                    <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/80 font-medium">Duración</div>
                    <div className="text-xs text-white/70 hidden sm:block">Promedio</div>
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  {(() => {
                    if (!Array.isArray(dietas) || dietas.length === 0) {
                      return 0;
                    }

                    const totalDuracion = dietas.reduce((sum, dieta) => {
                      return sum + (dieta.duracionDias || 0);
                    }, 0);

                    return Math.round(totalDuracion / dietas.length);
                  })()}
                  <span className="text-sm font-normal text-white/80 ml-1">días</span>
                </div>
              </div>

              {/* Cobertura Semanal Promedio - Porcentaje de días asignados */}
              <div className="bg-white/15 backdrop-blur rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/80 font-medium">Cobertura</div>
                    <div className="text-xs text-white/70 hidden sm:block">Semanal</div>
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  {(() => {
                    if (!Array.isArray(dietas) || dietas.length === 0) {
                      return 0;
                    }

                    const promedioCobertura = dietas.reduce((sum, dieta) => {
                      if (!dieta.comidas) return sum;

                      const comidas = Array.isArray(dieta.comidas) ? dieta.comidas : 
                                     typeof dieta.comidas === 'string' ? JSON.parse(dieta.comidas || '[]') : [];

                      const diasConComidas = new Set(comidas.map((c: any) => c.dia)).size;
                      const cobertura = (diasConComidas / 7) * 100;

                      return sum + cobertura;
                    }, 0);

                    return Math.round(promedioCobertura / dietas.length);
                  })()}
                  <span className="text-sm font-normal text-white/80 ml-1">%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4">



          {/* Lista de dietas con diseño compacto y paginación */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ChefHat className="h-5 w-5" />
                Dietas Creadas
              </CardTitle>
              <CardDescription>
                Gestiona todas las dietas semanales que has creado
              </CardDescription>
            </CardHeader>
            <CardContent>
              {dietasError ? (
                <div className="text-center py-8">
                  <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">Error al cargar dietas</h3>
                  <p className="text-muted-foreground mb-4">
                    {dietasError instanceof Error ? dietasError.message : "No se pudieron cargar las dietas. Por favor intenta de nuevo."}
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      console.log("Retrying dietas fetch...");
                      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
                      queryClient.refetchQueries({ queryKey: ["/api/dietas"] });
                    }}
                  >
                    Reintentar
                  </Button>
                </div>
              ) : dietas && Array.isArray(dietas) && dietas.length > 0 ? (
                <div className="space-y-4">
                  {/* Contador y filtros */}
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">{dietas.length}</span> dieta{dietas.length !== 1 ? 's' : ''} encontrada{dietas.length !== 1 ? 's' : ''}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm">
                        <Filter className="h-4 w-4 mr-1" />
                        Filtrar
                      </Button>
                    </div>
                  </div>

                  {/* Lista de dietas compacta con scroll */}
                  <div className="space-y-3 max-h-[70vh] overflow-y-auto" style={{
                    WebkitOverflowScrolling: 'touch',
                    overscrollBehavior: 'contain'
                  }}>
                    {dietas.map((dieta: any) => {
                      const comidas = Array.isArray(dieta.comidas) ? dieta.comidas                      : 
                                     typeof dieta.comidas === 'string' ? JSON.parse(dieta.comidas || '[]') : [];
                      const totalComidas = comidas.length;
                      const diasConComidas = new Set(comidas.map((c: any) => c.dia)).size;
                      const totalCalorias = comidas.reduce((sum: number, c: any) => sum + (c.calorias || 0), 0);
                      const promedioDiario = diasConComidas > 0 ? Math.round(totalCalorias / diasConComidas) : 0;

                      // Calcula estadísticas basadas en la duración real de la dieta
                      const duracionDias = dieta.duracionDias || 15;
                      const comidasValidas = comidas.filter((c: any) => c.dia <= duracionDias);
                      const diasCubiertos = new Set(comidasValidas.map((c: any) => c.dia)).size;

                      const stats = {
                        duracionDias: dieta.duracionDias || 15,
                        totalComidas: comidasValidas.length,
                        diasConComidas: diasCubiertos,
                        caloriasPromedio: diasCubiertos > 0 ? Math.round(totalCalorias / diasCubiertos) : 0,
                        porcentajeCompletitud: Math.round((diasCubiertos / duracionDias) * 100)
                      };

                      return (
                        <Card key={dieta.id} className="overflow-hidden border shadow-sm hover:shadow-md transition-all duration-200 bg-white">
                          <div className="flex-1">
                            {/* Header con gradiente y información básica */}
                            <div className="bg-gradient-to-r from-purple-500 via-blue-500 to-teal-400 text-white p-4 rounded-t-xl relative overflow-hidden">
                              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                              <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12"></div>

                              <div className="relative z-10 flex justify-between items-start">
                                <div className="flex-1">
                                  <h3 className="text-xl font-bold mb-2 pr-4">{dieta.nombre}</h3>
                                  <div className="grid grid-cols-2 gap-3 text-sm">
                                    <div>
                                      <div className="text-white/80 text-xs">Objetivo diario</div>
                                      <div className="text-base font-semibold">{dieta.objetivoCaloriasdiarias} cal/día</div>
                                    </div>
                                    <div>
                                      <div className="text-white/80 text-xs">Total comidas</div>
                                      <div className="text-base font-semibold">{stats.totalComidas} comidas</div>
                                    </div>
                                    <div>
                                      <div className="text-white/80 text-xs">Cobertura</div>
                                      <div className="text-base font-semibold">{stats.diasConComidas}/{stats.duracionDias} días</div>
                                    </div>
                                    <div>
                                      <div className="text-white/80 text-xs">Tipo de plan</div>
                                      <div className="text-base font-semibold">
                                        {stats.duracionDias === 30 ? "Mensual" : "Quincenal"}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="text-center flex-shrink-0">
                                  <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mb-2">
                                    <div className="text-center">
                                      <div className="text-lg font-bold">{stats.duracionDias}</div>
                                      <div className="text-xs opacity-90">días</div>
                                    </div>
                                  </div>
                                  <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center mx-auto">
                                    <Utensils className="h-4 w-4" />
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Estadísticas principales */}
                            <div className="p-4 space-y-4">
                              <p className="text-gray-600 text-sm leading-relaxed line-clamp-2">{dieta.descripcion}</p>

                              {/* Grid de estadísticas con mejor espaciado */}
                              <div className="grid grid-cols-4 gap-3">
                                <div className="bg-blue-50 rounded-xl p-3 text-center border border-blue-100">
                                  <div className="text-xl font-bold text-blue-600">{stats.caloriasPromedio}</div>
                                  <div className="text-blue-700 text-xs font-medium">cal promedio</div>
                                </div>
                                <div className="bg-green-50 rounded-xl p-3 text-center border border-green-100">
                                  <div className="text-xl font-bold text-green-600">{stats.porcentajeCompletitud}%</div>
                                  <div className="text-green-700 text-xs font-medium">completitud</div>
                                </div>
                                <div className="bg-purple-50 rounded-xl p-3 text-center border border-purple-100">
                                  <div className="text-xl font-bold text-purple-600">{stats.totalComidas}</div>
                                  <div className="text-purple-700 text-xs font-medium">comidas</div>
                                </div>
                                <div className="bg-orange-50 rounded-xl p-3 text-center border border-orange-100">
                                  <div className="text-xl font-bold text-orange-600">{stats.duracionDias}</div>
                                  <div className="text-orange-700 text-xs font-medium">días plan</div>
                                </div>
                              </div>

                              {/* Indicador visual de días cubiertos */}
                              {stats.totalComidas > 0 && (
                                <div className="space-y-3">
                                  <h5 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-gray-600" />
                                    Cobertura del Plan
                                  </h5>
                                  <div className="flex flex-col gap-2">
                                    {stats.duracionDias === 15 ? (
                                      // Plan quincenal - solo días laborales
                                      <div className="grid grid-cols-5 gap-1">
                                        {["L", "M", "X", "J", "V"].map((dia, index) => {
                                          const diaNumero = index + 1;
                                          const comidas = Array.isArray(dieta.comidas) ? dieta.comidas : 
                                                         typeof dieta.comidas === 'string' ? JSON.parse(dieta.comidas || '[]') : [];
                                          const tieneComidas = comidas.some((c: any) => 
                                            c.dia === diaNumero || 
                                            c.dia === diaNumero + 7 || 
                                            c.dia === diaNumero + 14
                                          );
                                          return (
                                            <div key={index} className={`w-8 h-8 rounded text-xs flex items-center justify-center font-medium transition-colors ${
                                              tieneComidas 
                                                ? 'bg-blue-500 text-white' 
                                                : 'bg-gray-100 text-gray-400'
                                            }`}>
                                              {dia}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      // Plan mensual - todos los días
                                      <div className="space-y-1">
                                        <div className="flex justify-center gap-1">
                                          {["L", "M", "X", "J", "V"].map((dia, index) => {
                                            const diaNumero = index + 1;
                                            const comidas = Array.isArray(dieta.comidas) ? dieta.comidas : 
                                                           typeof dieta.comidas === 'string' ? JSON.parse(dieta.comidas || '[]') : [];
                                            const tieneComidas = comidas.some((c: any) => c.dia === diaNumero);
                                            return (
                                              <div key={index} className={`w-6 h-6 rounded text-xs flex items-center justify-center font-medium ${
                                                tieneComidas ? 'bg-blue-500 text-white' : 'bg-blue-100 text-blue-700'
                                              }`}>
                                                {dia}
                                              </div>
                                            );
                                          })}
                                        </div>
                                        <div className="flex justify-center gap-1">
                                          {["S", "D"].map((dia, index) => {
                                            const diaNumero = index + 6;
                                            const comidas = Array.isArray(dieta.comidas) ? dieta.comidas : 
                                                           typeof dieta.comidas === 'string' ? JSON.parse(dieta.comidas || '[]') : [];
                                            const tieneComidas = comidas.some((c: any) => c.dia === diaNumero);
                                            return (
                                              <div key={index} className={`w-6 h-6 rounded text-xs flex items-center justify-center font-medium ${
                                                tieneComidas ? 'bg-gray-600 text-white' : 'bg-gray-100 text-gray-400'
                                              }`}>
                                                {dia}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}

                            {/* Sección de información del plan */}
                            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                              <p className="text-sm text-gray-700">
                                <span className="font-medium">Plan {stats.duracionDias === 30 ? "Mensual" : "Quincenal"}:</span> 
                                {stats.duracionDias === 30 
                                  ? " Incluye fines de semana y días completos" 
                                  : " Solo días laborales (Lunes a Viernes)"
                                }
                              </p>
                              <div className="mt-2 flex items-center gap-4 text-xs text-gray-600">
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  <span>{stats.duracionDias} días ({stats.duracionDias === 30 ? "Plan Mensual" : "Plan Quincenal"})</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Target className="h-3 w-3" />
                                  <span>{stats.duracionDias === 30 ? "4 semanas completas" : "3 semanas laborales"}</span>
                                </div>
                              </div>

                              {stats.duracionDias === 15 && (
                                <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-800">
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <div className="font-medium">Semana 1-2:</div>
                                      <div>• <span className="font-medium">Adaptación:</span> Días 1-10</div>
                                      <div>• <span className="font-medium">Ideal para rutinas de trabajo:</span> Enfoque en días laborales</div>
                                    </div>
                                    <div>
                                      <div className="font-medium">Semana 3:</div>
                                      <div>• <span className="font-medium">Consolidación:</span> Días 11-15</div>
                                      <div>• <span className="font-medium">Evaluación:</span> Revisión de resultados</div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {stats.duracionDias === 30 && (
                                <div className="mt-2 p-2 bg-purple-50 border border-purple-200 rounded text-xs text-purple-800">
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <div className="font-medium">Primeras 2 semanas:</div>
                                      <div>• <span className="font-medium">Adaptación:</span> Días 1-14</div>
                                      <div>• <span className="font-medium">Incluye fines de semana:</span> Plan completo semanal</div>
                                    </div>
                                    <div>
                                      <div className="font-medium">Últimas 2 semanas:</div>
                                      <div>• <span className="font-medium">Consolidación:</span> Días 15-30</div>
                                      <div>• <span className="font-medium">Evaluación mensual:</span> Seguimiento integral</div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                              {/* Botones de acción */}
                              <div className="grid grid-cols-3 gap-2 mt-4">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedDiet(dieta);
                                    setShowDetailsDialog(true);
                                  }}
                                  className="text-blue-600 border-blue-200 hover:bg-blue-50"
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  Ver
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => startEditDiet(dieta)}
                                  className="text-green-600 border-green-200 hover:bg-green-50"
                                >
                                  <Edit className="h-4 w-4 mr-1" />
                                  Editar
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedDiet(dieta);
                                    setShowDeleteDialog(true);
                                  }}
                                  className="text-red-600 border-red-200 hover:bg-red-50"
                                >
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  Borrar
                                </Button>
                              </div>

                              {/* Botón de asignar */}
                              <Button
                                onClick={() => {
                                  setSelectedDiet(dieta);
                                  setShowAssignDialog(true);
                                }}
                                className="w-full mt-3 bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white"
                                size="sm"
                              >
                                <Users className="h-4 w-4 mr-2" />
                                Asignar a Usuarios
                              </Button>
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                <div className="text-center py-12">
                  <ChefHat className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">No hay dietas creadas</h3>
                  <p className="text-gray-500 mb-6">Crea tu primera dieta nutricional para comenzar</p>
                  <Button 
                    onClick={() => setShowCreateDialog(true)}
                    className="bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Crear Primera Dieta
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>

        {/* Diálogo para crear/editar dieta */}
        <Dialog open={showCreateDialog} onOpenChange={(open) => {
          if (!open) {
            resetForm();
          } else {
            setShowCreateDialog(open);
          }
        }}>
          <DialogContent className="sm:max-w-[825px]">
            <DialogHeader>
              <DialogTitle>{isEditMode ? "Editar Dieta Semanal" : "Crear Nueva Dieta Semanal"}</DialogTitle>
              <DialogDescription>
                {isEditMode
                  ? "Modifica los detalles y comidas de la dieta existente."
                  : "Define los detalles básicos y luego crea el plan de comidas semanal."}
              </DialogDescription>
            </DialogHeader>

            <Form {...dietForm}>
              <form onSubmit={dietForm.handleSubmit(onSubmit)} className="space-y-4">
                {/* Tabs para la navegación de los pasos */}
                <Tabs defaultValue="info" className="mb-4">
                  <TabsList>
                    <TabsTrigger value="info" disabled={currentStep !== 1}>
                      <span className="flex items-center gap-2">
                        {currentStep > 1 ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Dumbbell className="w-4 h-4" />}
                        Información
                      </span>
                    </TabsTrigger>
                    <TabsTrigger value="plan" disabled={currentStep !== 2}>
                      <span className="flex items-center gap-2">
                        {currentStep > 2 ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Utensils className="w-4 h-4" />}
                        Plan Semanal
                      </span>
                    </TabsTrigger>
                    <TabsTrigger value="review" disabled={currentStep !== 3}>
                      <span className="flex items-center gap-2">
                        {currentStep > 3 ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Eye className="w-4 h-4" />}
                        Revisión
                      </span>
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="info">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={dietForm.control}
                        name="nombre"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nombre de la Dieta</FormLabel>
                            <FormControl>
                              <Input placeholder="Ej. Dieta para Principiantes" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={dietForm.control}
                        name="objetivoCaloriasdiarias"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Objetivo Calórico Diario</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="Ej. 2000"
                                {...field}
                                onChange={(e) => {
                                  const value = parseInt(e.target.value, 10);
                                  if (!isNaN(value)) {
                                    field.onChange(value);
                                  } else {
                                    field.onChange(undefined);
                                  }
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={dietForm.control}
                        name="duracionDias"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Duración del Plan (días)</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value?.toString()}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona la duración" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="15">Quincenal (15 días, L-V)</SelectItem>
                                <SelectItem value="30">Mensual (30 días, L-D)</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={dietForm.control}
                        name="descripcion"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Descripción</FormLabel>
                            <FormControl>
                              <Textarea placeholder="Describe brevemente esta dieta" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex justify-end gap-2 mt-4">
                      <Button type="button" variant="secondary" onClick={() => {
                        if (isEditMode) {
                          setShowCreateDialog(false);
                          resetForm();
                        } else {
                          setShowCreateDialog(false);
                        }
                      }}>
                        Cancelar
                      </Button>
                      <Button type="button" onClick={() => setCurrentStep(2)}>
                        Siguiente <ChevronRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="plan">
                    <div className="grid grid-cols-1 gap-4">
                      <Card className="mb-4">
                        <CardHeader>
                          <CardTitle>Plan de Comidas Semanal</CardTitle>
                          <CardDescription>
                            Define las comidas para cada día de la semana.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          {/* Selector de día */}
                          <div className="flex items-center space-x-2 mb-4">
                            {diasSemana.map((dia) => (
                              <Button
                                key={dia.id}
                                variant={activeDay === dia.id ? "default" : "outline"}
                                onClick={() => setActiveDay(dia.id)}
                              >
                                {dia.nombre}
                              </Button>
                            ))}
                          </div>

                          {/* Selector de días múltiples */}
                          <div className="flex items-center space-x-2 mb-4">
                            {diasSemana.map((dia) => (
                              <Button
                                key={dia.id}
                                variant={selectedDays.includes(dia.id) ? "default" : "outline"}
                                onClick={() => toggleDaySelection(dia.id)}
                              >
                                {dia.nombre}
                              </Button>
                            ))}
                            <Button
                              variant="secondary"
                              onClick={assignToSelectedDays}
                            >
                              Asignar a Días Seleccionados
                            </Button>
                          </div>

                          {/* Tabs para el tipo de comida */}
                          <Tabs defaultValue="desayuno" className="mb-4">
                            <TabsList>
                              {tiposComida.map((tipo) => (
                                <TabsTrigger
                                  key={tipo}
                                  value={tipo}
                                  onClick={() => setActiveMealType(tipo)}
                                >
                                  {tipo.charAt(0).toUpperCase() + tipo.slice(1)}
                                </TabsTrigger>
                              ))}
                            </TabsList>

                            {tiposComida.map((tipo) => (
                              <TabsContent key={tipo} value={tipo}>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {/* Campos de comida específicos */}
                                  <div className="space-y-2">
                                    <Label htmlFor={`${tipo}_nombre`}>Nombre ({tipo})</Label>
                                    <Input
                                      type="text"
                                      id={`${tipo}_nombre`}
                                      value={currentComida[`${tipo}_nombre`] || ""}
                                      onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipo}_nombre`]: e.target.value }))}
                                      placeholder={`Ej. Ensalada ${tipo}`}
                                    />
                                  </div>

                                  <div className="space-y-2">
                                    <Label htmlFor={`${tipo}_calorias`}>Calorías ({tipo})</Label>
                                    <Input
                                      type="number"
                                      id={`${tipo}_calorias`}
                                      value={currentComida[`${tipo}_calorias`] || 0}
                                      onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipo}_calorias`]: Number(e.target.value) }))}
                                      placeholder="Ej. 350"
                                    />
                                  </div>

                                  <div className="space-y-2">
                                    <Label htmlFor={`${tipo}_proteinas`}>Proteínas ({tipo})</Label>
                                    <Input
                                      type="number"
                                      id={`${tipo}_proteinas`}
                                      value={currentComida[`${tipo}_proteinas`] || 0}
                                      onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipo}_proteinas`]: Number(e.target.value) }))}
                                      placeholder="Ej. 25"
                                    />
                                  </div>

                                  <div className="space-y-2">
                                    <Label htmlFor={`${tipo}_carbohidratos`}>Carbohidratos ({tipo})</Label>
                                    <Input
                                      type="number"
                                      id={`${tipo}_carbohidratos`}
                                      value={currentComida[`${tipo}_carbohidratos`] || 0}
                                      onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipo}_carbohidratos`]: Number(e.target.value) }))}
                                      placeholder="Ej. 40"
                                    />
                                  </div>

                                  <div className="space-y-2">
                                    <Label htmlFor={`${tipo}_grasas`}>Grasas ({tipo})</Label>
                                    <Input
                                      type="number"
                                      id={`${tipo}_grasas`}
                                      value={currentComida[`${tipo}_grasas`] || 0}
                                      onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipo}_grasas`]: Number(e.target.value) }))}
                                      placeholder="Ej. 15"
                                    />
                                  </div>

                                  <div className="space-y-2">
                                    <Label htmlFor={`${tipo}_ingredientes`}>Ingredientes ({tipo}) (separados por coma)</Label>
                                    <Input
                                      type="text"
                                      id={`${tipo}_ingredientes`}
                                      value={currentComida[`${tipo}_ingredientes`] || ""}
                                      onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipo}_ingredientes`]: e.target.value }))}
                                      placeholder="Ej. lechuga, tomate, pollo"
                                    />
                                  </div>

                                  <div className="space-y-2">
                                    <Label htmlFor={`${tipo}_instrucciones`}>Instrucciones ({tipo})</Label>
                                    <Textarea
                                      id={`${tipo}_instrucciones`}
                                      value={currentComida[`${tipo}_instrucciones`] || ""}
                                      onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipo}_instrucciones`]: e.target.value }))}
                                      placeholder="Ej. Mezclar todos los ingredientes"
                                    />
                                  </div>
                                </div>
                              </TabsContent>
                            ))}
                          </Tabs>

                          <div className="flex justify-end">
                            <Button type="button" onClick={assignToSelectedDays}>
                              Asignar Comida
                            </Button>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>Plan de Comidas para el Día {diasSemana.find(d => d.id === activeDay)?.nombre}</CardTitle>
                          <CardDescription>
                            Revisa y ajusta las comidas para este día.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {tiposComida.map((tipo) => {
                              const comida = getComidaFromPlan(activeDay, tipo);
                              return comida ? (
                                <div key={tipo} className="border rounded-md p-4">
                                  <h4 className="font-semibold">{tipo.charAt(0).toUpperCase() + tipo.slice(1)}</h4>
                                  <p>Nombre: {comida.nombre}</p>
                                  <p>Calorías: {comida.calorias}</p>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => removeComidaFromPlan(activeDay, tipo)}
                                  >
                                    Eliminar
                                  </Button>
                                </div>
                              ) : (
                                <div key={tipo} className="text-muted-foreground">
                                  No hay comida para {tipo}
                                </div>
                              );
                            })}
                          </div>
                          <div className="mt-4">
                            Total Calorías del Día: {getTotalCaloriasDia(activeDay)}
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="flex justify-between gap-2 mt-4">
                      <Button type="button" variant="secondary" onClick={() => setCurrentStep(1)}>
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Anterior
                      </Button>
                      <Button type="button" onClick={() => setCurrentStep(3)}>
                        Siguiente <ChevronRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="review">
                    <div className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>Resumen del Plan Semanal</CardTitle>
                          <CardDescription>
                            Revisa el plan completo antes de guardar.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {diasSemana.map((dia) => (
                              <div key={dia.id} className="border rounded-md p-4">
                                <h3 className="font-semibold">{dia.nombre}</h3>
                                <div className="space-y-2">
                                  {tiposComida.map((tipo) => {
                                    const comida = getComidaFromPlan(dia.id, tipo);
                                    return comida ? (
                                      <div key={tipo}>
                                        <h4 className="font-medium">{tipo.charAt(0).toUpperCase() + tipo.slice(1)}</h4>
                                        <p>Nombre: {comida.nombre}</p>
                                        <p>Calorías: {comida.calorias}</p>
                                      </div>
                                    ) : (
                                      <div key={tipo} className="text-muted-foreground">
                                        No hay comida para {tipo}
                                      </div>
                                    );
                                  })}
                                </div>
                                <div className="mt-2">
                                  Total Calorías: {getTotalCaloriasDia(dia.id)}
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="mt-4">
                            Total Calorías de la Semana: {getTotalCaloriasSemana()}
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="flex justify-between gap-2 mt-4">
                      <Button type="button" variant="secondary" onClick={() => setCurrentStep(2)}>
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Anterior
                      </Button>
                      <Button type="submit">
                        Guardar <Save className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Diálogo para asignar dieta a usuarios */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Asignar Dieta a Usuarios</DialogTitle>
              <DialogDescription>
                Selecciona los usuarios a los que asignarás esta dieta.
              </DialogDescription>
            </DialogHeader>

            <Form {...assignForm}>
              <form onSubmit={assignForm.handleSubmit(onSubmitAssign)} className="space-y-4">
                <FormField
                  control={assignForm.control}
                  name="dietaId"
                  render={() => (
                    <FormItem className="hidden">
                      <FormLabel>ID de la Dieta</FormLabel>
                      <FormControl>
                        <Input type="hidden" value={selectedDiet?.id} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-2">
                  <Label htmlFor="usuarios">Seleccionar Usuarios</Label>
                  {usuarios && usuarios.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {usuarios.map((usuario: any) => (
                        <Button
                          key={usuario.id}
                          variant={selectedUsers.includes(usuario.id) ? "default" : "outline"}
                          onClick={() => {
                            setSelectedUsers((prev) =>
                              prev.includes(usuario.id)
                                ? prev.filter((id) => id !== usuario.id)
                                : [...prev, usuario.id]
                            );
                          }}
                          className="justify-start text-left"
                        >
                          <div className="flex items-center">
                            {selectedUsers.includes(usuario.id) ? (
                              <Check className="w-4 h-4 mr-2" />
                            ) : (
                              <span className="w-4 h-4 mr-2"></span>
                            )}
                            {usuario.nombre}
                          </div>
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No hay usuarios disponibles.</p>
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => {
                    setShowAssignDialog(false);
                    setSelectedUsers([]);
                  }}>
                    Cancelar
                  </Button>
                  <Button type="submit">
                    Asignar Dieta
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Diálogo para mostrar detalles de la dieta */}
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Detalles de la Dieta</DialogTitle>
              <DialogDescription>
                Información completa de la dieta seleccionada.
              </DialogDescription>
            </DialogHeader>

            {selectedDiet && (
              <div className="space-y-4">
                <p><strong>Nombre:</strong> {selectedDiet.nombre}</p>
                <p><strong>Descripción:</strong> {selectedDiet.descripcion}</p>
                <p><strong>Objetivo Calórico Diario:</strong> {selectedDiet.objetivoCaloriasdiarias}</p>
                <p><strong>Duración:</strong> {selectedDiet.duracionDias} días</p>

                <div>
                  <strong>Plan de Comidas:</strong>
                  {selectedDiet.comidas && selectedDiet.comidas.length > 0 ? (
                    <ul className="list-disc pl-5">
                      {selectedDiet.comidas.map((comida: any, index: number) => (
                        <li key={index}>
                          {comida.nombre} ({comida.tipo}) - {comida.calorias} calorías (Día {comida.dia})
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">No hay comidas definidas para esta dieta.</p>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={() => setShowDetailsDialog(false)}>
                Cerrar
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Diálogo de confirmación para eliminar dieta */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Eliminar Dieta</DialogTitle>
              <DialogDescription>
                ¿Estás seguro de que quieres eliminar esta dieta? Esta acción no se puede deshacer.
              </DialogDescription>
            </DialogHeader>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowDeleteDialog(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  if (selectedDiet) {
                    deleteDietMutation.mutate(selectedDiet.id);
                  }
                }}
              >
                Eliminar
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de confirmación de edición */}
        <Dialog open={showEditConfirmDialog} onOpenChange={setShowEditConfirmDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Confirmar Edición</DialogTitle>
              <DialogDescription>
                Has editado un día que forma parte de un plan semanal. ¿Deseas aplicar los cambios a todos los días con comidas similares o solo a este día?
              </DialogDescription>
            </DialogHeader>

            {editConfirmData && (
              <div className="space-y-4">
                <p>
                  Has modificado el día <strong>{diasSemana.find(d => d.id === editConfirmData.diaEditado)?.nombre}</strong>.
                </p>
                {editConfirmData.otrosDiasConComidas.length > 0 && (
                  <p>
                    También hay comidas programadas para: <strong>{editConfirmData.otrosDiasConComidas.map(dia => diasSemana.find(d => d.id === dia)?.nombre).join(", ")}</strong>.
                  </p>
                )}

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => {
                    setShowEditConfirmDialog(false);
                    setEditConfirmData(null);
                  }}>
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      editConfirmData.onConfirm(false); // Solo este día
                      setShowEditConfirmDialog(false);
                      setEditConfirmData(null);
                    }}
                  >
                    Solo Este Día
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      editConfirmData.onConfirm(true); // Aplicar a todos
                      setShowEditConfirmDialog(false);
                      setEditConfirmData(null);
                    }}
                  >
                    Aplicar a Todos
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>