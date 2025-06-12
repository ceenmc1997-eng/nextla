import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Save, 
  X, 
  Info, 
  FileText, 
  Camera, 
  Video, 
  Image, 
  Play, 
  Pause, 
  Trash2,
  FileVideo,
  FileImage,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ExerciseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: any;
  onSubmit: (data: any) => void;
  editingExercise: any;
  isPending: boolean;
  onClose: () => void;
}

export function ExerciseModal({ 
  open, 
  onOpenChange, 
  form, 
  onSubmit, 
  editingExercise, 
  isPending,
  onClose 
}: ExerciseModalProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("basico");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const tabs = [
    { id: "basico", label: "Información\nBásica", icon: Info },
    { id: "detalles", label: "Instrucciones\ny Detalles", icon: FileText },
    { id: "multimedia", label: "Fotos y\nVideos", icon: Camera }
  ];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      toast({
        title: "Archivo no válido",
        description: "Solo se permiten imágenes y videos",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      toast({
        title: "Archivo muy grande",
        description: "El archivo debe ser menor a 50MB",
        variant: "destructive"
      });
      return;
    }

    // Validate video duration (max 45 seconds)
    if (isVideo) {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        setVideoDuration(video.duration);
        if (video.duration > 45) {
          toast({
            title: "Video muy largo",
            description: "El video debe durar máximo 45 segundos",
            variant: "destructive"
          });
          URL.revokeObjectURL(video.src);
          return;
        }
        processFile(file, 'video');
      };
      video.onerror = () => {
        toast({
          title: "Error de video",
          description: "No se pudo procesar el video",
          variant: "destructive"
        });
      };
      video.src = URL.createObjectURL(file);
    } else {
      processFile(file, 'image');
    }
  };

  const processFile = (file: File, type: 'image' | 'video') => {
    setMediaFile(file);
    setMediaType(type);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      setMediaPreview(e.target?.result as string);
    };
    reader.onerror = () => {
      toast({
        title: "Error al cargar archivo",
        description: "No se pudo procesar el archivo seleccionado",
        variant: "destructive"
      });
    };
    reader.readAsDataURL(file);

    toast({
      title: "Archivo cargado",
      description: `${type === 'image' ? 'Imagen' : 'Video'} cargado correctamente`,
    });
  };

  const handleCameraCapture = (type: 'photo' | 'video') => {
    if (fileInputRef.current) {
      fileInputRef.current.setAttribute('capture', 'environment');
      fileInputRef.current.setAttribute('accept', type === 'photo' ? 'image/*' : 'video/*');
      fileInputRef.current.click();
    }
  };

  const handleGallerySelect = (type: 'image' | 'video') => {
    if (fileInputRef.current) {
      fileInputRef.current.removeAttribute('capture');
      fileInputRef.current.setAttribute('accept', type === 'image' ? 'image/*' : 'video/*');
      fileInputRef.current.click();
    }
  };

  const removeMedia = () => {
    if (mediaPreview) {
      URL.revokeObjectURL(mediaPreview);
    }
    setMediaFile(null);
    setMediaPreview(null);
    setMediaType(null);
    setIsPlaying(false);
    setVideoDuration(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const toggleVideoPlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const getTabStatus = (tabId: string) => {
    const formValues = form.getValues();
    switch (tabId) {
      case "basico":
        return formValues.nombre?.trim() && formValues.categoria ? "complete" : "incomplete";
      case "detalles":
        return formValues.instrucciones?.length >= 10 ? "complete" : "incomplete";
      case "multimedia":
        return "optional"; // Media is always optional
      default:
        return "incomplete";
    }
  };

  const canSubmit = () => {
    const formValues = form.getValues();
    return formValues.nombre?.trim() && 
           formValues.categoria && 
           formValues.instrucciones?.length >= 10;
  };

  const handleFormSubmit = (data: any) => {
    // Include media file in submission
    const submitData = {
      ...data,
      mediaFile,
      mediaType,
      videoDuration: mediaType === 'video' ? videoDuration : null
    };
    onSubmit(submitData);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const resetModal = () => {
    setActiveTab("basico");
    removeMedia();
    form.reset();
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  const renderTabContent = (tabId: string) => {
    switch (tabId) {
      case "basico":
        return (
          <div className="space-y-6">
            <FormField
              control={form.control}
              name="nombre"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Nombre del ejercicio *</FormLabel>
                  <FormControl>
                    <input
                      {...field}
                      placeholder="Ej: Flexiones de pecho"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base"
                    />
                  </FormControl>
                  {fieldState.error && <FormMessage />}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="categoria"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Categoría muscular *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-12 rounded-xl">
                        <SelectValue placeholder="Selecciona la categoría" />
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
                      <SelectItem value="zona_lumbar">Zona lumbar</SelectItem>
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

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="tipoEjercicio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de ejercicio</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || "fuerza"}>
                      <FormControl>
                        <SelectTrigger className="h-12 rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="fuerza">Fuerza</SelectItem>
                        <SelectItem value="cardio">Cardio</SelectItem>
                        <SelectItem value="flexibilidad">Flexibilidad</SelectItem>
                        <SelectItem value="resistencia">Resistencia</SelectItem>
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
                    <FormLabel>Nivel de dificultad</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || "principiante"}>
                      <FormControl>
                        <SelectTrigger className="h-12 rounded-xl">
                          <SelectValue />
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
          </div>
        );

      case "detalles":
        return (
          <div className="space-y-6">
            <FormField
              control={form.control}
              name="instrucciones"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Instrucciones detalladas *</FormLabel>
                  <FormControl>
                    <textarea
                      {...field}
                      rows={6}
                      placeholder="Describe paso a paso cómo realizar el ejercicio correctamente. Incluye posición inicial, técnica de ejecución, respiración y errores comunes a evitar."
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-base"
                    />
                  </FormControl>
                  <div className="flex justify-between items-center mt-2">
                    <div className="text-xs text-gray-500">
                      Incluye posición inicial, técnica de ejecución y respiración
                    </div>
                    <div className={`text-sm font-medium ${field.value?.length >= 10 ? 'text-green-600' : 'text-red-500'}`}>
                      {field.value?.length || 0}/10 mín.
                    </div>
                  </div>
                  {fieldState.error && <FormMessage />}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="descripcion"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción adicional (opcional)</FormLabel>
                  <FormControl>
                    <textarea
                      {...field}
                      value={field.value || ''}
                      rows={3}
                      placeholder="Beneficios del ejercicio, músculos trabajados, consejos adicionales..."
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-base"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <h4 className="font-semibold text-blue-900 mb-2">Consejos para buenas instrucciones:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Describe la posición inicial del cuerpo</li>
                <li>• Explica el movimiento paso a paso</li>
                <li>• Menciona la respiración correcta</li>
                <li>• Incluye errores comunes a evitar</li>
                <li>• Indica las repeticiones y series recomendadas</li>
              </ul>
            </div>
          </div>
        );

      case "multimedia":
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">Agregar multimedia (opcional)</h3>
              <p className="text-sm text-gray-600 mb-6">
                Sube una imagen o video demostrativo del ejercicio para ayudar a tus clientes
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
            />

            {!mediaPreview ? (
              <div className="space-y-6">
                {/* Upload options */}
                <div className="grid grid-cols-2 gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleGallerySelect('image')}
                    className="h-20 flex-col space-y-2 border-dashed border-2 hover:border-blue-400 hover:bg-blue-50"
                  >
                    <FileImage className="w-8 h-8 text-gray-400" />
                    <span className="text-sm font-medium">Subir Imagen</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleGallerySelect('video')}
                    className="h-20 flex-col space-y-2 border-dashed border-2 hover:border-blue-400 hover:bg-blue-50"
                  >
                    <FileVideo className="w-8 h-8 text-gray-400" />
                    <span className="text-sm font-medium">Subir Video</span>
                  </Button>
                </div>

                {/* Camera options */}
                <div className="grid grid-cols-2 gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleCameraCapture('photo')}
                    className="h-20 flex-col space-y-2 border-dashed border-2 hover:border-green-400 hover:bg-green-50"
                  >
                    <Camera className="w-8 h-8 text-gray-400" />
                    <span className="text-sm font-medium">Tomar Foto</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleCameraCapture('video')}
                    className="h-20 flex-col space-y-2 border-dashed border-2 hover:border-green-400 hover:bg-green-50"
                  >
                    <Video className="w-8 h-8 text-gray-400" />
                    <span className="text-sm font-medium">Grabar Video</span>
                  </Button>
                </div>

                <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                  <h4 className="font-semibold text-amber-900 mb-2">Requisitos de archivos:</h4>
                  <ul className="text-sm text-amber-800 space-y-1">
                    <li>• Videos: máximo 45 segundos de duración</li>
                    <li>• Tamaño máximo: 50MB por archivo</li>
                    <li>• Formatos soportados: JPG, PNG, MP4, MOV, AVI</li>
                    <li>• Recomendación: muestra la técnica correcta del ejercicio</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative bg-gray-100 rounded-xl overflow-hidden">
                  {mediaType === 'image' ? (
                    <img
                      src={mediaPreview}
                      alt="Vista previa"
                      className="w-full h-64 object-cover"
                    />
                  ) : (
                    <div className="relative">
                      <video
                        ref={videoRef}
                        src={mediaPreview}
                        className="w-full h-64 object-cover"
                        onEnded={() => setIsPlaying(false)}
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="lg"
                        onClick={toggleVideoPlay}
                        className="absolute inset-0 bg-black/20 hover:bg-black/30 text-white"
                      >
                        {isPlaying ? (
                          <Pause className="w-12 h-12" />
                        ) : (
                          <Play className="w-12 h-12" />
                        )}
                      </Button>
                      {videoDuration > 0 && (
                        <div className="absolute bottom-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                          {formatDuration(videoDuration)}
                        </div>
                      )}
                    </div>
                  )}
                  
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={removeMedia}
                    className="absolute top-3 right-3"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                <div className="text-center space-y-2">
                  <p className="text-sm text-green-600 font-medium">
                    {mediaType === 'image' ? 'Imagen' : 'Video'} cargado correctamente
                  </p>
                  <p className="text-xs text-gray-500">
                    {mediaFile?.name} ({(mediaFile?.size || 0 / 1024 / 1024).toFixed(1)} MB)
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={removeMedia}
                  >
                    Cambiar archivo
                  </Button>
                </div>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) handleClose();
      onOpenChange(isOpen);
    }}>
      <DialogContent className="max-w-3xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold">
              {editingExercise ? "Editar Ejercicio" : "Nuevo Ejercicio"}
            </DialogTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="px-6 pb-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                {/* Professional Tab Navigation */}
                <div className="diet-modal-tabs">
                  <TabsList className="diet-modal-tabs-list">
                    {tabs.map((tab) => {
                      const status = getTabStatus(tab.id);
                      const IconComponent = tab.icon;
                      
                      return (
                        <TabsTrigger
                          key={tab.id}
                          value={tab.id}
                          className="diet-modal-tab-trigger"
                          data-status={status}
                        >
                          <div className="diet-modal-tab-icon">
                            <IconComponent className="w-5 h-5" />
                            {status === "complete" && (
                              <CheckCircle className="w-3 h-3 absolute -top-1 -right-1 text-green-500 bg-white rounded-full" />
                            )}
                            {status === "incomplete" && activeTab !== tab.id && (
                              <AlertCircle className="w-3 h-3 absolute -top-1 -right-1 text-amber-500 bg-white rounded-full" />
                            )}
                          </div>
                          <span className="diet-modal-tab-text">
                            {tab.label}
                          </span>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                </div>

                {/* Tab Content */}
                <TabsContent value="basico" className="space-y-6 mt-6">
                  {renderTabContent("basico")}
                </TabsContent>

                <TabsContent value="detalles" className="space-y-6 mt-6">
                  {renderTabContent("detalles")}
                </TabsContent>

                <TabsContent value="multimedia" className="space-y-6 mt-6">
                  {renderTabContent("multimedia")}
                </TabsContent>
              </Tabs>

              {/* Submit Button */}
              <div className="flex justify-end pt-6 border-t">
                <Button
                  type="submit"
                  disabled={isPending || !canSubmit()}
                  className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-8 py-3 rounded-xl shadow-lg"
                >
                  {isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      {editingExercise ? "Actualizar Ejercicio" : "Crear Ejercicio"}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}