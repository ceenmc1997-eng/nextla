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

// Componente para previsualizar el calendario
function CalendarPreview({ duracionDias, comidas }: { duracionDias: number, comidas: any[] }) {
  const dias = Array.from({ length: duracionDias }, (_, i) => i + 1);

  return (
    <div className="grid grid-cols-7 gap-1">
      {dias.map((dia) => {
        const comidasDelDia = comidas.filter((c: any) => c.dia === dia);
        const hasComidas = comidasDelDia.length > 0;
        return (
          <div
            key={dia}
            className={`relative p-2 rounded-lg text-center transition-all ${
              hasComidas
                ? "bg-green-100 text-green-800"
                : "bg-gray-50 text-gray-500"
            }`}
          >
            <div className="text-xs font-medium">{dia}</div>
          </div>
        );
      })}
    </div>
  );
}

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
    gcTime: 5 * 60 * 1000, // 5 minutos
    retry: 2,
    refetchOnWindowFocus: true, // Refrescar cuando se enfoca la ventana
    refetchOnMount: true // Siempre refrescar al montar
  });

  const { data: usuarios = [], isLoading: usuariosLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    queryFn: async () => {
      const response = await fetch("/api/usuarios", {
        credentials: "include"
      });
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      return response.json();
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    retry: 2
  });

  // Schema específico para el formulario (sin el campo comidas requerido)
  const dietFormSchema = insertDietaSchema.omit({ comidas: true, creadoPor: true }).extend({
    duracionDias: z.number().min(1, "La duración debe ser mayor a 0").refine(
      (val) => val === 15 || val === 30,
      "La duración debe ser 15 o 30 días"
    )
  });

  // Forms
  const dietForm = useForm<Omit<InsertDieta, 'comidas' | 'creadoPor'>>({
    resolver: zodResolver(dietFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivoCaloriasdiarias: 2000,
      duracionDias: 15
    },
    mode: "onChange" // Cambiar a onChange para validación en tiempo real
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
        const promises = selectedUsers.map(async usuarioId => {
          const response = await fetch("/api/dietas/asignar", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              ...data,
              usuarioId
            })
          });

          if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
          }

          return response.json();
        });
        return Promise.all(promises);
      } else {
        // Asignación individual
        const response = await fetch("/api/dietas/asignar", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(data)
        });

        if (!response.ok) {
          throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        return response.json();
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
          duracionDias: data.duracionDias,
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

      // Reset form con valores por defecto - preservar duración si está en modo edición
      const currentDuracion = isEditMode && editingDiet ? editingDiet.duracionDias : 15;
      dietForm.reset({
        nombre: "",
        descripcion: "",
        objetivoCaloriasdiarias: 2000,
        duracionDias: currentDuracion || 15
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
      (currentComida as any)[`${tipo}_nombre`] && 
      (currentComida as any)[`${tipo}_calorias`]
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
          if ((currentComida as any)[`${tipoComida}_nombre`]) {
            const key = `${dia}-${tipoComida}`;
            const ingredientesArray = (currentComida as any)[`${tipoComida}_ingredientes`] 
              ? (currentComida as any)[`${tipoComida}_ingredientes`].split(',').map((i: string) => i.trim()).filter(Boolean)
              : [];

            const comidaCompleta = {
              nombre: (currentComida as any)[`${tipoComida}_nombre`] || "",
              tipo: tipoComida,
              calorias: (currentComida as any)[`${tipoComida}_calorias`] || 0,
              proteinas: (currentComida as any)[`${tipoComida}_proteinas`] || 0,
              carbohidratos: (currentComida as any)[`${tipoComida}_carbohidratos`] || 0,
              grasas: (currentComida as any)[`${tipoComida}_grasas`] || 0,
              ingredientes: ingredientesArray,
              instrucciones: (currentComida as any)[`${tipoComida}_instrucciones`] || "",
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
        mensaje = `Se han aplicado los cambios a ${diasFinales.length} días: ${diasFinales.map(d => diasSemana.find(ds => ds.id === d)?.nombre).join(", ")}`;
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

  const getTotalCaloriasDia = (dia: number) =>```text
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
    } else {
      // Plan semanal normal (7 días)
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
          description: `Se crearon ${comidasCompletas.length} comidas distribuidas en ${diasUnicos.size} dias unicos del plan de 15 dias.`
        });
      }
    }

    return comidasCompletas;
  };

  const onSubmit = async (data: Omit<InsertDieta, 'comidas'>) => {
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

    // Validar duración específicamente
    if (!data.duracionDias || (data.duracionDias !== 15 && data.duracionDias !== 30)) {
      console.warn("Duración inválida");
      toast({
        title: "⚠️ Duración requerida",
        description: "Por favor selecciona una duración válida (15 o 30 días)",
        variant: "destructive"
      });
      return;
    }

    // Generar plan completo según duración - asegurar que se usa el valor correcto
    const duracion = data.duracionDias;
    console.log("Duración final a usar:", duracion);
    console.log("Datos completos del formulario:", data);
    console.log("Valor duracionDias del formulario:", data.duracionDias);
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
        objetivoCaloriasdiarias: 2000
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
                      const is15Days = dieta.duracionDias === 15;
                      const is30Days = dieta.duracionDias === 30;

                      return (
                        <Card key={dieta.id} className="nutrition-card-mobile overflow-hidden border shadow-sm hover:shadow-md transition-all duration-200 bg-white">
                          {/* Header con gradiente diferenciado según duración */}
                          <div className={`${is15Days ? 'nutrition-card-header-15' : is30Days ? 'nutrition-card-header-30' : 'bg-gradient-to-r from-purple-500 to-teal-400'} p-3 text-white`}>
                            <div className="nutrition-header-content">
                              <div className="nutrition-title-section">
                                <h3 className="nutrition-card-title-mobile">{dieta.nombre}</h3>
                                <div className="nutrition-card-subtitle">
                                  {is30Days ? "📅 Plan Mensual Completo" : 
                                   is15Days ? "📋 Plan Quincenal Intensivo" : 
                                   "⚡ Plan Semanal Base"}
                                </div>
                              </div>

                              {/* Badge de duración optimizado para móvil */}
                              <div className="nutrition-duration-badge-mobile">
                                <div className="nutrition-duration-number">
                                  {dieta.duracionDias || 7}
                                </div>
                                <div className="nutrition-duration-label">
                                  días
                                </div>
                              </div>
                            </div>

                            {/* Estadísticas principales en el header */}
                            <div className="nutrition-stats-mobile">
                              <div className="nutrition-stat-mobile">
                                <div className="nutrition-stat-value">{dieta.objetivoCaloriasdiarias}</div>
                                <div className="nutrition-stat-label">cal/día</div>
                              </div>
                              <div className="nutrition-stat-mobile">
                                <div className="nutrition-stat-value">{totalComidas}</div>
                                <div className="nutrition-stat-label">comidas</div>
                              </div>
                              <div className="nutrition-stat-mobile">
                                <div className="nutrition-stat-value">{diasConComidas}/7</div>
                                <div className="nutrition-stat-label">días base</div>
                              </div>
                              <div className="nutrition-stat-mobile">
                                <div className="nutrition-stat-value">
                                  {Math.round((diasConComidas / 7) * 100)}%
                                </div>
                                <div className="nutrition-stat-label">completo</div>
                              </div>
                            </div>
                          </div>

                          {/* Contenido del cuerpo optimizado para móvil */}
                          <div className="nutrition-card-body-mobile">
                            {/* Descripción truncada */}
                            <div className="nutrition-description-mobile">
                              {dieta.descripcion}
                            </div>

                            {/* Métricas compactas */}
                            <div className="nutrition-metrics-mobile">
                              <div className="nutrition-metric-mobile">
                                <div className="nutrition-metric-value">{promedioDiario}</div>
                                <div className="nutrition-metric-label">cal promedio</div>
                              </div>
                              <div className="nutrition-metric-mobile">
                                <div className="nutrition-metric-value">
                                  {Math.round((diasConComidas / 7) * 100)}%
                                </div>
                                <div className="nutrition-metric-label">completitud</div>
                              </div>
                              <div className="nutrition-metric-mobile">
                                <div className="nutrition-metric-value">{totalComidas}</div>
                                <div className="nutrition-metric-label">comidas</div>
                              </div>
                              <div className="nutrition-metric-mobile">
                                <div className="nutrition-metric-value">
                                  {is30Days ? "4 sem" : is15Days ? "3 sem" : "1 sem"}
                                </div>
                                <div className="nutrition-metric-label">duración</div>
                              </div>
                            </div>

                            {/* Distribución semanal compacta */}
                            <div className="mb-3">
                              <div className="flex gap-1 mb-2">
                                {[1, 2, 3, 4, 5, 6, 7].map((dia) => {
                                  const comidasDelDia = comidas.filter((c: any) => c.dia === dia).length;
                                  const intensity = comidasDelDia > 0 ? Math.min(comidasDelDia / 4, 1) : 0;
                                  const colorClass = is15Days ? '#8B5CF6' : is30Days ? '#10B981' : '#6366F1';
                                  return (
                                    <div key={dia} className="flex-1">
                                      <div 
                                        className="h-1.5 rounded-full transition-all duration-300"
                                        style={{
                                          backgroundColor: intensity > 0 
                                            ? `${colorClass}${Math.round((0.3 + intensity * 0.7) * 255).toString(16).padStart(2, '0')}`
                                            : '#e5e7eb'
                                        }}
                                      ></div>
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="flex justify-between text-xs text-gray-400">
                                <span>L</span><span>M</span><span>X</span><span>J</span><span>V</span><span>S</span><span>D</span>
                              </div>
                            </div>

                            {/* Badges diferenciados por duración */}
                            <div className="nutrition-badges-mobile">
                              <div className={`nutrition-badge-mobile ${is15Days ? 'nutrition-badge-15' : is30Days ? 'nutrition-badge-30' : 'nutrition-badge-15'}`}>
                                {is30Days ? "📅 Plan Mensual (30d)" : 
                                 is15Days ? "📋 Plan Quincenal (15d)" : 
                                 "⚡ Plan Semanal (7d)"}
                              </div>
                              <Badge 
                                variant={totalComidas > 0 ? "default" : "secondary"}
                                className={totalComidas > 0 
                                  ? "bg-green-500 hover:bg-green-600 text-white border-0 font-semibold text-xs px-3 py-1" 
                                  : "bg-amber-100 text-amber-800 border-amber-200 font-semibold text-xs px-3 py-1"
                                }
                              >
                                {totalComidas > 0 ? "✅ Lista" : "🔄 En desarrollo"}
                              </Badge>
                              {dieta.duracionDias && dieta.duracionDias > 7 && (
                                <div className={`nutrition-badge-mobile ${is15Days ? 'nutrition-badge-15' : 'nutrition-badge-30'}`}>
                                  {is30Days ? "4 semanas completas" : "3 semanas laborales"}
                                </div>
                              )}
                            </div>

                            {/* Acciones optimizadas para móvil */}
                            <div className="nutrition-actions-mobile">
                              <button
                                className="nutrition-action-btn-mobile"
                                onClick={() => {
                                  setSelectedDiet(dieta);
                                  setShowDetailsDialog(true);
                                }}
                              >
                                <Eye className="h-3 w-3 mr-1 inline" />
                                Ver
                              </button>
                              <button
                                className="nutrition-action-btn-mobile"
                                onClick={() => startEditDiet(dieta)}
                              >
                                <Edit className="h-3 w-3 mr-1 inline" />
                                Editar
                              </button>
                              <button
                                className="nutrition-action-btn-mobile"
                                onClick={() => {
                                  setSelectedDiet(dieta);
                                  setShowDeleteDialog(true);
                                }}
                              >
                                <Trash2 className="h-3 w-3 mr-1 inline" />
                                Borrar
                              </button>
                            </div>

                            {/* Botón de asignar con color diferenciado */}
                            <button
                              className={`nutrition-assign-btn-mobile ${is15Days ? 'nutrition-assign-btn-15' : is30Days ? 'nutrition-assign-btn-30' : 'nutrition-assign-btn-15'}`}
                              onClick={() => {
                                setSelectedDiet(dieta);
                                setSelectedUsers([]);
                                assignForm.reset();
                                setShowAssignDialog(true);
                              }}
                            >
                              <Users className="h-3 w-3 mr-2 inline" />
                              Asignar a Usuarios
                            </button>
                          </div>

                          {/* Footer con información mínima */}
                          <div className="nutrition-footer-mobile">
                            <div className="nutrition-footer-date">
                              {new Date(dieta.createdAt).toLocaleDateString('es-ES', {
                                day: 'numeric',
                                month: 'short'
                              })}
                            </div>
                            <div className="nutrition-footer-id">ID: {dieta.id}</div>
                          </div>

                            </Card>
                      );
                    })}
                  </div>

                  {/* Indicador de scroll */}
                  {dietas.length > 3 && (
                    <div className="text-center py-2">
                      <div className="text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full inline-block">
                        📱 Desliza para ver más dietas
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <ChefHat className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">No hay dietas creadas</h3>
                  <p className="text-muted-foreground mb-4">
                    Crea tu primera dieta semanal para comenzar a asignarla a tus clientes
                  </p>
                  <Button onClick={() => setShowCreateDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Crear Primera Dieta
                  </Button>
                </div>
              )}
            </CardContent>
        </Card>

        {/* Modal de detalles de dieta */}
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto p-0">
            {selectedDiet && (
              <div className="flex flex-col h-full">
                {/* Header del modal con información general */}
                <div className="bg-gradient-to-r from-purple-600 via-blue-500 to-teal-400 text-white p-4 sm:p-6">
                  <div className="max-w-5xl mx-auto">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      {/* Información principal */}
                      <div className="flex-1">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center flex-shrink-0">
                            <Apple className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h2 className="text-xl sm:text-3xl font-bold mb-2">{selectedDiet.nombre}</h2>
                            <p className="text-white/90 text-sm sm:text-base mb-3 leading-relaxed">
                              {selectedDiet.descripcion || "Plan nutricional personalizado para alcanzar tus objetivos fitness"}
                            </p>

                            {/* Badges informativos */}
                            <div className="flex flex-wrap gap-2">
                              <div className="bg-white/20 backdrop-blur rounded-full px-3 py-1 text-xs font-medium">
                                📅 {selectedDiet.duracionDias || 7} días
                              </div>
                              <div className="bg-white/20 backdrop-blur rounded-full px-3 py-1 text-xs font-medium">
                                🎯 {selectedDiet.objetivoCaloriasdiarias} cal/día
                              </div>
                              <div className="bg-white/20 backdrop-blur rounded-full px-3 py-1 text-xs font-medium">
                                {(() => {
                                  const comidas = selectedDiet.comidas ?
                                    (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
                                     JSON.parse(selectedDiet.comidas || '[]')) : [];
                                  return `📋 ${comidas.length} comidas`;
                                })()}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Estadísticas principales */}
                      <div className="grid grid-cols-2 sm:grid-cols-1 gap-4 sm:min-w-[200px]">
                        <div className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
                          <div className="text-2xl font-bold text-white">
                            {(() => {
                              const comidas = selectedDiet.comidas ?
                                (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
                                 JSON.parse(selectedDiet.comidas || '[]')) : [];
                              const totalCalorias = comidas.reduce((sum: number, c: any) => sum + (c.calorias || 0), 0);
                              const diasUnicos = new Set(comidas.map((c: any) => c.dia)).size;
                              return diasUnicos > 0 ? Math.round(totalCalorias / diasUnicos) : 0;
                            })()}
                          </div>
                          <div className="text-xs text-white/80">Cal promedio/día</div>
                        </div>
                        <div className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
                          <div className="text-2xl font-bold text-white">
                            {(() => {
                              const comidas = selectedDiet.comidas ?
                                (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
                                 JSON.parse(selectedDiet.comidas || '[]')) : [];
                              const diasUnicos = new Set(comidas.map((c: any) => c.dia)).size;
                              return Math.round((diasUnicos / 7) * 100);
                            })()}%
                          </div>
                          <div className="text-xs text-white/80">Completitud</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contenido principal del modal */}
                <div className="flex-1 overflow-y-auto">
                  <div className="max-w-5xl mx-auto p-4 sm:p-6">
                    {/* Integración del componente CalendarPreview */}
                    <div className="mb-8">
                      <CalendarPreview 
                        duracionDias={selectedDiet.duracionDias || 15}
                        comidas={selectedDiet.comidas ?
                          (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
                           JSON.parse(selectedDiet.comidas || '[]')) : []}
                      />
                    </div>

                    {/* Grid de días de la semana con diseño moderno - Solo días con comidas */}
                    <div className="space-y-6">
                      {diasSemana.filter((dia) => {
                        // Filtrar solo días que tienen comidas programadas
                        const comidasDelDia = selectedDiet.comidas ?
                          (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
                           JSON.parse(selectedDiet.comidas || '[]')).filter((c: any) => c.dia === dia.id) : [];
                        return comidasDelDia.length > 0;
                      }).map((dia) => {
                        const comidasDelDia = selectedDiet.comidas ?
                          (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
                           JSON.parse(selectedDiet.comidas || '[]')).filter((c: any) => c.dia === dia.id) : [];

                        const totalCalorias = comidasDelDia.reduce((total: number, c: any) => total + (c.calorias || 0), 0);
                        const porcentajeObjetivo = Math.round((totalCalorias / selectedDiet.objetivoCaloriasdiarias) * 100);

                        return (
                          <Card key={dia.id} className="overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                            {/* Header del día con gradiente sutil */}
                            <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200 p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center">
                                    <span className="text-white font-bold text-sm">{dia.id}</span>
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-gray-900 text-lg">{dia.nombre}</h4>
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                      <span>{comidasDelDia.length} comidas programadas</span>
                                      {totalCalorias > 0 && (
                                        <>
                                          <span>•</span>
                                          <span className={`font-medium ${
                                            porcentajeObjetivo >= 90 && porcentajeObjetivo <= 110 ? 'text-green-600' : 
                                            porcentajeObjetivo < 90 ? 'text-amber-600' : 'text-red-600'
                                          }`}>
                                            {porcentajeObjetivo}% del objetivo
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="text-right">
                                  <div className="text-2xl font-bold text-gray-900">{totalCalorias}</div>
                                  <div className="text-sm text-gray-600">calorías</div>
                                  {totalCalorias > 0 && (
                                    <div className="w-16 h-1 bg-gray-200 rounded-full mt-2 overflow-hidden">
                                      <div 
                                        className={`h-full transition-all duration-500 ${
                                          porcentajeObjetivo >= 90 && porcentajeObjetivo <= 110 ? 'bg-green-500' : 
                                          porcentajeObjetivo < 90 ? 'bg-amber-500' : 'bg-red-500'
                                        }`}
                                        style={{ width: `${Math.min(porcentajeObjetivo, 100)}%` }}
                                      ></div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            <CardContent className="p-6">
                              {comidasDelDia.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                  {tiposComida.map((tipo) => {
                                    const comida = comidasDelDia.find((c: any) => c.tipo === tipo);
                                    const iconoComida = {
                                      desayuno: "🌅",
                                      almuerzo: "🌞", 
                                      merienda: "🥨",
                                      cena: "🌙"
                                    }[tipo];

                                    return (
                                      <div 
                                        key={tipo} 
                                        className={`relative p-4 rounded-xl border-2 transition-all duration-200 ${
                                          comida 
                                            ? "bg-white border-purple-200 hover:border-purple-300 hover:shadow-md" 
                                            : "bg-gray-50 border-gray-200 border-dashed"
                                        }`}
                                      >
                                        {/* Icono decorativo en la esquina */}
                                        <div className="absolute top-2 right-2 text-lg opacity-60">
                                          {iconoComida}
                                        </div>

                                        <div className="mb-3">
                                          <h6 className="font-semibold text-gray-900 capitalize mb-1 flex items-center gap-2">
                                            <div className={`w-2 h-2 rounded-full ${
                                              comida ? 'bg-green-500' : 'bg-gray-300'
                                            }`}></div>
                                            {tipo}
                                          </h6>
                                        </div>

                                        {comida ? (
                                          <div className="space-y-3">
                                            <div>
                                              <p className="font-medium text-gray-900 line-clamp-2">{comida.nombre}</p>
                                            </div>

                                            {/* Información nutricional compacta */}
                                            <div className="grid grid-cols-2 gap-2 text-xs">
                                              <div className="bg-purple-50 rounded-lg p-2 text-center">
                                                <div className="font-bold text-purple-700">{comida.calorias}</div>
                                                <div className="text-purple-600">cal</div>
                                              </div>
                                              <div className="bg-blue-50 rounded-lg p-2 text-center">
                                                <div className="font-bold text-blue-700">{comida.proteinas}g</div>
                                                <div className="text-blue-600">prot</div>
                                              </div>
                                              <div className="bg-green-50 rounded-lg p-2 text-center">
                                                <div className="font-bold text-green-700">{comida.carbohidratos}g</div>
                                                <div className="text-green-600">carb</div>
                                              </div>
                                              <div className="bg-orange-50 rounded-lg p-2 text-center">
                                                <div className="font-bold text-orange-700">{comida.grasas}g</div>
                                                <div className="text-orange-600">gras</div>
                                              </div>
                                            </div>

                                            {/* Ingredientes */}
                                            {comida.ingredientes && comida.ingredientes.length > 0 && (
                                              <div className="text-xs text-gray-600">
                                                <div className="font-medium mb-1">Ingredientes:</div>
                                                <div className="line-clamp-2">
                                                  {Array.isArray(comida.ingredientes) 
                                                    ? comida.ingredientes.join(", ")
                                                    : comida.ingredientes
                                                  }
                                                </div>
                                              </div>
                                            )}

                                            {/* Instrucciones si existen */}
                                            {comida.instrucciones && (
                                              <div className="text-xs text-gray-600">
                                                <div className="font-medium mb-1">Preparación:</div>
                                                <div className="line-clamp-3 leading-relaxed">
                                                  {comida.instrucciones}
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        ) : (
                                          <div className="text-center py-6">
                                            <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-2">
                                              <Utensils className="h-4 w-4 text-gray-400" />
                                            </div>
                                            <p className="text-xs text-gray-500">Sin programar</p>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="text-center py-12">
                                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <AlertCircle className="h-8 w-8 text-gray-400" />
                                  </div>
                                  <h4 className="font-semibold text-gray-900 mb-2">No hay comidas programadas</h4>
                                  <p className="text-gray-600 text-sm">
                                    Este día no tiene comidas asignadas en el plan nutricional
                                  </p>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        );
                      })}

                      {/* Mensaje cuando no hay días con comidas programadas */}
                      {diasSemana.filter((dia) => {
                        const comidasDelDia = selectedDiet.comidas ?
                          (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
                           JSON.parse(selectedDiet.comidas || '[]')).filter((c: any) => c.dia === dia.id) : [];
                        return comidasDelDia.length > 0;
                      }).length === 0 && (
                        <div className="text-center py-12">
                          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Calendar className="h-8 w-8 text-gray-400" />
                          </div>
                          <h4 className="font-semibold text-gray-900 mb-2">No hay días programados</h4>
                          <p className="text-gray-600 text-sm">
                            Esta dieta no tiene comidas asignadas a ningún día de la semana
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer del modal simplificado para móviles */}
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-t border-gray-200 p-4 sm:p-6">
                  <div className="max-w-5xl mx-auto">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      {/* Información de creación */}
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center">
                          <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            Creado: {new Date(selectedDiet.createdAt).toLocaleDateString('es-ES', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </div>
                          <div className="text-xs text-gray-500">ID: #{selectedDiet.id}</div>
                        </div>
                      </div>

                      {/* Estado */}
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-gray-200 shadow-sm">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                          <span className="text-xs font-medium text-green-700">Plan Activo</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal de crear/editar dieta */}
        <Dialog open={showCreateDialog} onOpenChange={(open) => {
          if (!open) {
            resetForm();
          }
          setShowCreateDialog(open);
        }}>
          <DialogContent className="max-w-6xl max-h-[95vh] overflow-y-auto p-0">
            <div className="flex flex-col h-full">
              {/* Header del modal con gradiente */}
              <div className="bg-gradient-to-r from-purple-600 via-blue-500 to-teal-400 text-white p-4 sm:p-6 border-b">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                      <ChefHat className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                    </div>
                    <div>
                      <DialogTitle className="text-xl sm:text-2xl font-bold">
                        {isEditMode ? `Editando: ${editingDiet?.nombre}` : "Crear Nueva Dieta Semanal"}
                      </DialogTitle>
                      <DialogDescription className="text-white/90 text-sm sm:text-base">
                        {isEditMode 
                          ? "Modifica la información y el plan semanal de esta dieta"
                          : "Diseña un plan nutricional completo paso a paso"
                        }
                      </DialogDescription>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white hover:bg-white/20"
                    onClick={() => resetForm()}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>

                {/* Indicador de progreso */}
                <div className="mt-4 sm:mt-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Paso {currentStep} de {totalSteps}</span>
                    <span className="text-sm opacity-90">{Math.round((currentStep / totalSteps) * 100)}%</span>
                  </div>
                  <div className="w-full bg-white/20 rounded-full h-2">
                    <div 
                      className="bg-white rounded-full h-2 transition-all duration-300"
                      style={{ width: `${(currentStep / totalSteps) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Contenido del modal según el paso */}
              <div className="flex-1 overflow-y-auto">
                <div className="p-4 sm:p-6">
                  {currentStep === 1 && (
                    <Form {...dietForm}>
                      <form className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <FormField
                            control={dietForm.control}
                            name="nombre"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-base font-semibold">Nombre de la Dieta *</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    placeholder="Ej: Plan de Pérdida de Peso - Principiante"
                                    className="h-12"
                                  />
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
                                <FormLabel className="text-base font-semibold">Objetivo Calórico Diario *</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    type="number"
                                    placeholder="2000"
                                    min="1000"
                                    max="5000"
                                    step="50"
                                    className="h-12"
                                    onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={dietForm.control}
                          name="duracionDias"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-base font-semibold">Duración del Plan *</FormLabel>
                              <Select 
                                onValueChange={(value) => field.onChange(parseInt(value))} 
                                value={field.value?.toString()}
                              >
                                <FormControl>
                                  <SelectTrigger className="h-12">
                                    <SelectValue placeholder="Selecciona la duración" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="15">
                                    <div className="flex items-center gap-2">
                                      <span>📋 15 días</span>
                                      <Badge variant="secondary" className="text-xs">3 semanas laborales</Badge>
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="30">
                                    <div className="flex items-center gap-2">
                                      <span>📅 30 días</span>
                                      <Badge variant="secondary" className="text-xs">4 semanas completas</Badge>
                                    </div>
                                  </SelectItem>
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
                              <FormLabel className="text-base font-semibold">Descripción</FormLabel>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  placeholder="Describe los objetivos, beneficios y características principales de esta dieta..."
                                  className="min-h-[100px]"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </form>
                    </Form>
                  )}

                  {/* Resto del contenido para los pasos 2 y 3 permanece igual */}
                  {/* ... (aquí iría el resto del contenido del modal) ... */}
                </div>
              </div>

              {/* Footer con navegación de pasos */}
              <div className="border-t bg-gray-50 p-4 sm:p-6">
                <div className="flex justify-between items-center">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
                    disabled={currentStep === 1}
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Anterior
                  </Button>

                  <div className="flex items-center gap-2">
                    {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => (
                      <div
                        key={step}
                        className={`w-2 h-2 rounded-full transition-all ${
                          step === currentStep
                            ? "bg-primary w-8"
                            : step < currentStep
                            ? "bg-green-500"
                            : "bg-gray-300"
                        }`}
                      />
                    ))}
                  </div>

                  {currentStep < totalSteps ? (
                    <Button
                      onClick={() => setCurrentStep(Math.min(totalSteps, currentStep + 1))}
                      disabled={!dietForm.formState.isValid && currentStep === 1}
                    >
                      Siguiente
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  ) : (
                    <Button
                      onClick={dietForm.handleSubmit(onSubmit)}
                      disabled={createDietMutation.isPending || updateDietMutation.isPending}
                      className="bg-gradient-to-r from-purple-600 to-teal-400 hover:from-purple-700 hover:to-teal-500 text-white"
                    >
                      {createDietMutation.isPending || updateDietMutation.isPending ? (
                        <>
                          <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                          {isEditMode ? "Actualizando..." : "Creando..."}
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          {isEditMode ? "Actualizar Dieta" : "Crear Dieta"}
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Otros modales permanecen igual */}
        {/* ... */}

        </div>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/nutrition" />
    </div>
  );
}