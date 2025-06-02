import { useState, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { insertCategoriaSchema, type Categoria } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  ArrowLeft, 
  Plus, 
  Edit, 
  Trash2, 
  Upload, 
  Image,
  Tag,
  Search,
  Grid3X3
} from "lucide-react";

const categoriaFormSchema = insertCategoriaSchema.extend({
  imagenFile: z.any().optional()
});

const colorOptions = [
  { value: "bg-red-100 text-red-800", label: "Rojo", preview: "bg-red-100" },
  { value: "bg-blue-100 text-blue-800", label: "Azul", preview: "bg-blue-100" },
  { value: "bg-green-100 text-green-800", label: "Verde", preview: "bg-green-100" },
  { value: "bg-yellow-100 text-yellow-800", label: "Amarillo", preview: "bg-yellow-100" },
  { value: "bg-purple-100 text-purple-800", label: "Morado", preview: "bg-purple-100" },
  { value: "bg-pink-100 text-pink-800", label: "Rosa", preview: "bg-pink-100" },
  { value: "bg-indigo-100 text-indigo-800", label: "Índigo", preview: "bg-indigo-100" },
  { value: "bg-orange-100 text-orange-800", label: "Naranja", preview: "bg-orange-100" },
  { value: "bg-gray-100 text-gray-800", label: "Gris", preview: "bg-gray-100" }
];

const iconOptions = [
  "💪", "🏃‍♂️", "🏋️‍♀️", "🤸‍♂️", "🧘‍♀️", "🚴‍♂️", "🏊‍♀️", "⚽", "🏀", "🎾", 
  "🥊", "🤾‍♂️", "🏐", "🏓", "🎯", "🏹", "⛳", "🎿", "🏂", "🪂"
];

export default function TrainerCategories() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Categoria | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: categorias = [], isLoading: loadingCategorias } = useQuery<Categoria[]>({
    queryKey: ["/api/categorias"],
    enabled: !!user
  });

  // Mutations
  const createCategoriaMutation = useMutation({
    mutationFn: async (data: FormData) => {
      return await apiRequest("/api/categorias", {
        method: "POST",
        body: data
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categorias"] });
      setShowCreateDialog(false);
      resetForm();
      toast({
        title: "Categoría creada",
        description: "La categoría se ha creado exitosamente"
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Error al crear categoría",
        variant: "destructive"
      });
    }
  });

  const updateCategoriaMutation = useMutation({
    mutationFn: async (data: { id: number; formData: FormData }) => {
      return await apiRequest(`/api/categorias/${data.id}`, {
        method: "PUT",
        body: data.formData
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categorias"] });
      setEditingCategory(null);
      resetForm();
      toast({
        title: "Categoría actualizada",
        description: "La categoría se ha actualizado exitosamente"
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Error al actualizar categoría",
        variant: "destructive"
      });
    }
  });

  const deleteCategoriaMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/categorias/${id}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categorias"] });
      toast({
        title: "Categoría eliminada",
        description: "La categoría se ha eliminado exitosamente"
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Error al eliminar categoría",
        variant: "destructive"
      });
    }
  });

  // Form
  const form = useForm<z.infer<typeof categoriaFormSchema>>({
    resolver: zodResolver(categoriaFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      icono: "💪",
      color: "bg-gray-100 text-gray-800",
      activa: true
    }
  });

  const resetForm = () => {
    form.reset();
    setSelectedImage(null);
    setImagePreview(null);
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: z.infer<typeof categoriaFormSchema>) => {
    const formData = new FormData();
    
    // Agregar todos los campos de la categoría
    Object.entries(data).forEach(([key, value]) => {
      if (key !== 'imagenFile' && value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });

    // Agregar imagen si existe
    if (selectedImage) {
      formData.append('imagen', selectedImage);
    }

    if (editingCategory) {
      updateCategoriaMutation.mutate({ id: editingCategory.id, formData });
    } else {
      createCategoriaMutation.mutate(formData);
    }
  };

  const handleEdit = (categoria: Categoria) => {
    setEditingCategory(categoria);
    form.reset({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion || "",
      icono: categoria.icono,
      color: categoria.color,
      activa: categoria.activa || true
    });
    if (categoria.imagenUrl) {
      setImagePreview(categoria.imagenUrl);
    }
    setShowCreateDialog(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("¿Estás seguro de que quieres eliminar esta categoría?")) {
      deleteCategoriaMutation.mutate(id);
    }
  };

  // Filtrar categorías
  const filteredCategorias = categorias.filter(categoria =>
    categoria.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
    categoria.descripcion?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            onClick={() => setLocation("/trainer/dashboard")}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Dashboard</span>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Gestión de Categorías</h1>
            <p className="text-gray-600">Organiza tus ejercicios en categorías</p>
          </div>
        </div>

        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-2" />
              Nueva Categoría
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingCategory ? "Editar Categoría" : "Crear Nueva Categoría"}
              </DialogTitle>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="nombre"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre de la Categoría</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Fuerza, Cardio, Flexibilidad" {...field} />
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
                      <FormLabel>Descripción</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Descripción de la categoría"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="icono"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Icono</FormLabel>
                      <FormControl>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <span className="text-2xl">{field.value}</span>
                            <span className="text-sm text-gray-600">Icono seleccionado</span>
                          </div>
                          <div className="grid grid-cols-10 gap-2">
                            {iconOptions.map((icon) => (
                              <button
                                key={icon}
                                type="button"
                                onClick={() => field.onChange(icon)}
                                className={`p-2 text-xl rounded border hover:bg-gray-50 ${
                                  field.value === icon ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                                }`}
                              >
                                {icon}
                              </button>
                            ))}
                          </div>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color</FormLabel>
                      <FormControl>
                        <div className="grid grid-cols-3 gap-2">
                          {colorOptions.map((color) => (
                            <button
                              key={color.value}
                              type="button"
                              onClick={() => field.onChange(color.value)}
                              className={`p-3 rounded-lg border-2 flex items-center space-x-2 ${
                                field.value === color.value ? 'border-blue-500' : 'border-gray-200'
                              }`}
                            >
                              <div className={`w-4 h-4 rounded ${color.preview}`}></div>
                              <span className="text-sm">{color.label}</span>
                            </button>
                          ))}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-4">
                  <Label>Imagen de la Categoría (Opcional)</Label>
                  
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                    <div className="text-center">
                      {imagePreview ? (
                        <div className="space-y-4">
                          <img 
                            src={imagePreview} 
                            alt="Preview" 
                            className="mx-auto max-w-full h-32 object-cover rounded-lg"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Upload className="w-4 h-4 mr-2" />
                            Cambiar Imagen
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <Image className="w-8 h-8 mx-auto text-gray-400" />
                          <div>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => fileInputRef.current?.click()}
                            >
                              <Upload className="w-4 h-4 mr-2" />
                              Subir Imagen
                            </Button>
                            <p className="text-xs text-gray-500 mt-2">
                              PNG, JPG, GIF hasta 5MB
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowCreateDialog(false);
                      setEditingCategory(null);
                      resetForm();
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createCategoriaMutation.isPending || updateCategoriaMutation.isPending}
                  >
                    {editingCategory ? "Actualizar" : "Crear"} Categoría
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Buscar categorías..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Categories Grid */}
      {loadingCategorias ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded flex-1"></div>
                </div>
                <div className="h-3 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-gray-600">
              {filteredCategorias.length} categoría{filteredCategorias.length !== 1 ? 's' : ''} encontrada{filteredCategorias.length !== 1 ? 's' : ''}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredCategorias.map((categoria) => (
              <Card key={categoria.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                {categoria.imagenUrl && (
                  <div className="h-32 overflow-hidden">
                    <img 
                      src={categoria.imagenUrl} 
                      alt={categoria.nombre}
                      className="w-full h-full object-cover hover:scale-105 transition-transform"
                    />
                  </div>
                )}
                
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3 flex-1">
                      <span className="text-2xl">{categoria.icono}</span>
                      <div>
                        <h3 className="font-semibold">{categoria.nombre}</h3>
                        <Badge className={categoria.color} variant="secondary">
                          {categoria.nombre}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="flex space-x-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEdit(categoria)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(categoria.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {categoria.descripcion && (
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {categoria.descripcion}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredCategorias.length === 0 && (
            <Card className="p-12 text-center">
              <Tag className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No se encontraron categorías
              </h3>
              <p className="text-gray-500 mb-4">
                {searchQuery 
                  ? "Intenta ajustar tu búsqueda"
                  : "Comienza creando tu primera categoría"
                }
              </p>
              {!searchQuery && (
                <Button
                  onClick={() => setShowCreateDialog(true)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Crear Primera Categoría
                </Button>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}