import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dumbbell, Save, X } from "lucide-react";

const ejercicioSchema = z.object({
  nombre: z.string()
    .min(3, "El nombre debe tener al menos 3 caracteres")
    .max(100, "El nombre no puede exceder 100 caracteres"),
  descripcion: z.string().optional(),
  categoria: z.enum([
    "pecho", "espalda", "hombros", "biceps", "triceps", 
    "antebrazos", "abdomen", "oblicuos", "zona_lumbar", 
    "gluteos", "cuadriceps", "isquiotibiales", "pantorrillas"
  ]),
  tipoEjercicio: z.literal("fuerza"),
  instrucciones: z.string()
    .min(10, "Las instrucciones deben tener al menos 10 caracteres")
    .max(2000, "Las instrucciones no pueden exceder 2000 caracteres"),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  videoUrl: z.string().optional(),
  imagenUrl: z.string().optional()
});

type EjercicioForm = z.infer<typeof ejercicioSchema>;

interface ExerciseCreationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingExercise?: any;
}

export function ExerciseCreationModal({ open, onOpenChange, editingExercise }: ExerciseCreationModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<EjercicioForm>({
    resolver: zodResolver(ejercicioSchema),
    defaultValues: {
      nombre: editingExercise?.nombre || "",
      descripcion: editingExercise?.descripcion || "",
      categoria: editingExercise?.categoria || "pecho",
      tipoEjercicio: "fuerza",
      instrucciones: editingExercise?.instrucciones || "",
      nivelDificultad: editingExercise?.nivelDificultad || "principiante",
      videoUrl: editingExercise?.videoUrl || "",
      imagenUrl: editingExercise?.imagenUrl || ""
    }
  });

  const createEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm) => {
      console.log("Creando nuevo ejercicio");
      const response = await apiRequest("POST", "/api/ejercicios", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      onOpenChange(false);
      form.reset();
      toast({ title: "✅ Ejercicio creado exitosamente" });
    },
    onError: (error: any) => {
      console.error("Error creando ejercicio:", error);
      toast({ 
        title: "❌ Error al crear ejercicio", 
        description: error.message || "No se pudo crear el ejercicio",
        variant: "destructive" 
      });
    }
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm) => {
      console.log("Actualizando ejercicio");
      const response = await apiRequest("PUT", `/api/ejercicios/${editingExercise.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      onOpenChange(false);
      form.reset();
      toast({ title: "✅ Ejercicio actualizado exitosamente" });
    },
    onError: (error: any) => {
      console.error("Error actualizando ejercicio:", error);
      toast({ 
        title: "❌ Error al actualizar ejercicio", 
        description: error.message || "No se pudo actualizar el ejercicio",
        variant: "destructive" 
      });
    }
  });

  const onSubmit = (data: EjercicioForm) => {
    console.log("Enviando datos del ejercicio:", data);
    if (editingExercise) {
      updateEjercicioMutation.mutate(data);
    } else {
      createEjercicioMutation.mutate(data);
    }
  };

  const isLoading = createEjercicioMutation.isPending || updateEjercicioMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Dumbbell className="w-5 h-5" />
            {editingExercise ? "Editar Ejercicio" : "Crear Nuevo Ejercicio"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="nombre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre del Ejercicio</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Ejemplo: Press de banca con mancuernas"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="descripcion"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción (Opcional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Descripción breve del ejercicio..."
                      rows={2}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="categoria"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoría</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona una categoría" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pecho">Pecho</SelectItem>
                        <SelectItem value="espalda">Espalda</SelectItem>
                        <SelectItem value="hombros">Hombros</SelectItem>
                        <SelectItem value="biceps">Bíceps</SelectItem>
                        <SelectItem value="triceps">Tríceps</SelectItem>
                        <SelectItem value="antebrazos">Antebrazos</SelectItem>
                        <SelectItem value="abdomen">Abdomen</SelectItem>
                        <SelectItem value="oblicuos">Oblicuos</SelectItem>
                        <SelectItem value="zona_lumbar">Zona Lumbar</SelectItem>
                        <SelectItem value="gluteos">Glúteos</SelectItem>
                        <SelectItem value="cuadriceps">Cuádriceps</SelectItem>
                        <SelectItem value="isquiotibiales">Isquiotibiales</SelectItem>
                        <SelectItem value="pantorrillas">Pantorrillas</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="nivelDificultad"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nivel de Dificultad</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona nivel" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="principiante">Principiante</SelectItem>
                        <SelectItem value="intermedio">Intermedio</SelectItem>
                        <SelectItem value="avanzado">Avanzado</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="instrucciones"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Instrucciones de Ejecución</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe paso a paso cómo realizar el ejercicio..."
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="videoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL del Video (Opcional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="https://ejemplo.com/video"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="imagenUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL de la Imagen (Opcional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="https://ejemplo.com/imagen"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                <X className="w-4 h-4 mr-2" />
                Cancelar
              </Button>
              <Button 
                type="submit" 
                disabled={isLoading}
                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    {editingExercise ? "Actualizar" : "Crear"} Ejercicio
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}