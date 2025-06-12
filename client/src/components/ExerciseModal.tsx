import { useState, useRef, useEffect } from "react";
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

  // Load existing media when editing an exercise
  useEffect(() => {
    if (editingExercise && open) {
      // Load existing image
      if (editingExercise.imagenUrl) {
        setMediaPreview(editingExercise.imagenUrl);
        setMediaType('image');
        setMediaFile(null); // No file object for existing media
      }
      // Load existing video
      else if (editingExercise.videoUrl) {
        setMediaPreview(editingExercise.videoUrl);
        setMediaType('video');
        setMediaFile(null); // No file object for existing media
      }
      // No existing media
      else {
        setMediaPreview(null);
        setMediaType(null);
        setMediaFile(null);
      }
    } else if (!editingExercise) {
      // Reset media state for new exercise
      setMediaPreview(null);
      setMediaType(null);
      setMediaFile(null);
    }
  }, [editingExercise, open]);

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
    console.log("ExerciseModal - Enviando datos:", submitData);
    console.log("ExerciseModal - mediaFile:", mediaFile);
    console.log("ExerciseModal - mediaType:", mediaType);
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
          <div className="space-y-5">
            <FormField
              control={form.control}
              name="nombre"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold text-gray-700">Nombre del ejercicio *</FormLabel>
                  <FormControl>
                    <input
                      {...field}
                      placeholder="Ej: Flexiones de pecho"
                      className="w-full px-4 py-4 md:py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base bg-white shadow-sm"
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
                  <FormLabel className="text-sm font-semibold text-gray-700">Categoría muscular *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-14 md:h-12 rounded-xl bg-white shadow-sm border-gray-300">
                        <SelectValue placeholder="Selecciona la categoría" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="max-h-60">
                      <SelectItem value="pecho">🫸 Pecho</SelectItem>
                      <SelectItem value="espalda">🔙 Espalda</SelectItem>
                      <SelectItem value="hombros">💪 Hombros</SelectItem>
                      <SelectItem value="biceps">💪 Bíceps</SelectItem>
                      <SelectItem value="triceps">💪 Tríceps</SelectItem>
                      <SelectItem value="antebrazos">🦾 Antebrazos</SelectItem>
                      <SelectItem value="abdomen">🏋️ Abdomen</SelectItem>
                      <SelectItem value="oblicuos">📐 Oblicuos</SelectItem>
                      <SelectItem value="zona_lumbar">🔙 Zona lumbar</SelectItem>
                      <SelectItem value="gluteos">🍑 Glúteos</SelectItem>
                      <SelectItem value="cuadriceps">🦵 Cuádriceps</SelectItem>
                      <SelectItem value="isquiotibiales">🦵 Isquiotibiales</SelectItem>
                      <SelectItem value="pantorrillas">🦵 Pantorrillas</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="tipoEjercicio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-semibold text-gray-700">Tipo de ejercicio</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || "fuerza"}>
                      <FormControl>
                        <SelectTrigger className="h-14 md:h-12 rounded-xl bg-white shadow-sm border-gray-300">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="fuerza">💪 Fuerza</SelectItem>
                        <SelectItem value="cardio">❤️ Cardio</SelectItem>
                        <SelectItem value="flexibilidad">🤸 Flexibilidad</SelectItem>
                        <SelectItem value="resistencia">⚡ Resistencia</SelectItem>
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
                    <FormLabel className="text-sm font-semibold text-gray-700">Nivel de dificultad</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || "principiante"}>
                      <FormControl>
                        <SelectTrigger className="h-14 md:h-12 rounded-xl bg-white shadow-sm border-gray-300">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="principiante">🌱 Principiante</SelectItem>
                        <SelectItem value="intermedio">🔥 Intermedio</SelectItem>
                        <SelectItem value="avanzado">⚡ Avanzado</SelectItem>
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
          <div className="space-y-5">
            <FormField
              control={form.control}
              name="instrucciones"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold text-gray-700">Instrucciones detalladas *</FormLabel>
                  <FormControl>
                    <textarea
                      {...field}
                      rows={8}
                      placeholder="Describe paso a paso cómo realizar el ejercicio correctamente..."
                      className="w-full px-4 py-4 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-base bg-white shadow-sm"
                    />
                  </FormControl>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                    <div className="text-xs text-gray-500">
                      Incluye posición inicial, técnica y respiración
                    </div>
                    <div className={`text-sm font-medium ${field.value?.length >= 10 ? 'text-green-600' : 'text-red-500'}`}>
                      {field.value?.length || 0}/10 caracteres mínimo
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
                  <FormLabel className="text-sm font-semibold text-gray-700">Información adicional (opcional)</FormLabel>
                  <FormControl>
                    <textarea
                      {...field}
                      value={field.value || ''}
                      rows={4}
                      placeholder="Beneficios, músculos trabajados, consejos..."
                      className="w-full px-4 py-4 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-base bg-white shadow-sm"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
              <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Consejos para instrucciones efectivas:
              </h4>
              <ul className="text-sm text-blue-800 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>Describe la posición inicial del cuerpo</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>Explica el movimiento paso a paso</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>Menciona la respiración correcta</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>Incluye errores comunes a evitar</span>
                </li>
              </ul>
            </div>
          </div>
        );

      case "multimedia":
        return (
          <div className="space-y-5">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2 text-gray-900">Multimedia (opcional)</h3>
              <p className="text-sm text-gray-600">
                Agrega fotos o videos para demostrar la técnica correcta
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
            />

            {!mediaPreview ? (
              <div className="space-y-5">
                {/* Upload options - Mobile optimized */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleGallerySelect('image')}
                    className="h-24 md:h-20 flex-col space-y-2 border-dashed border-2 hover:border-blue-400 hover:bg-blue-50 bg-white shadow-sm"
                  >
                    <FileImage className="w-8 h-8 text-blue-500" />
                    <span className="text-sm font-medium text-gray-700">Subir Imagen</span>
                    <span className="text-xs text-gray-500">Desde galería</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleGallerySelect('video')}
                    className="h-24 md:h-20 flex-col space-y-2 border-dashed border-2 hover:border-blue-400 hover:bg-blue-50 bg-white shadow-sm"
                  >
                    <FileVideo className="w-8 h-8 text-blue-500" />
                    <span className="text-sm font-medium text-gray-700">Subir Video</span>
                    <span className="text-xs text-gray-500">Desde galería</span>
                  </Button>
                </div>

                {/* Camera options - Mobile optimized */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleCameraCapture('photo')}
                    className="h-24 md:h-20 flex-col space-y-2 border-dashed border-2 hover:border-emerald-400 hover:bg-emerald-50 bg-white shadow-sm"
                  >
                    <Camera className="w-8 h-8 text-emerald-500" />
                    <span className="text-sm font-medium text-gray-700">Tomar Foto</span>
                    <span className="text-xs text-gray-500">Con cámara</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleCameraCapture('video')}
                    className="h-24 md:h-20 flex-col space-y-2 border-dashed border-2 hover:border-emerald-400 hover:bg-emerald-50 bg-white shadow-sm"
                  >
                    <Video className="w-8 h-8 text-emerald-500" />
                    <span className="text-sm font-medium text-gray-700">Grabar Video</span>
                    <span className="text-xs text-gray-500">Con cámara</span>
                  </Button>
                </div>

                <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-4 border border-amber-200">
                  <h4 className="font-semibold text-amber-900 mb-3 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Requisitos y recomendaciones:
                  </h4>
                  <ul className="text-sm text-amber-800 space-y-2">
                    <li className="flex items-start gap-2">
                      <span className="text-amber-600 font-bold">•</span>
                      <span>Videos: máximo 45 segundos</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-amber-600 font-bold">•</span>
                      <span>Tamaño máximo: 50MB</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-amber-600 font-bold">•</span>
                      <span>Muestra la técnica correcta y posición</span>
                    </li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative bg-gray-100 rounded-xl overflow-hidden shadow-sm">
                  {mediaType === 'image' ? (
                    <img
                      src={mediaPreview}
                      alt="Vista previa"
                      className="w-full h-48 md:h-64 object-cover"
                    />
                  ) : (
                    <div className="relative">
                      <video
                        ref={videoRef}
                        src={mediaPreview}
                        className="w-full h-48 md:h-64 object-cover"
                        onEnded={() => setIsPlaying(false)}
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="lg"
                        onClick={toggleVideoPlay}
                        className="absolute inset-0 bg-black/20 hover:bg-black/30 text-white transition-all"
                      >
                        {isPlaying ? (
                          <Pause className="w-12 h-12" />
                        ) : (
                          <Play className="w-12 h-12" />
                        )}
                      </Button>
                      {videoDuration > 0 && (
                        <div className="absolute bottom-3 right-3 bg-black/80 text-white px-3 py-1 rounded-full text-sm">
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
                    className="absolute top-3 right-3 rounded-full"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                <div className="text-center space-y-3 bg-green-50 rounded-xl p-4 border border-green-200">
                  <div className="flex items-center justify-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <p className="text-sm text-green-700 font-medium">
                      {mediaType === 'image' ? 'Imagen' : 'Video'} {mediaFile ? 'cargado correctamente' : 'existente'}
                    </p>
                  </div>
                  <p className="text-xs text-green-600">
                    {mediaFile ? (
                      `${mediaFile.name} • ${(mediaFile.size / 1024 / 1024).toFixed(1)} MB`
                    ) : (
                      `Archivo ${mediaType === 'image' ? 'de imagen' : 'de video'} existente`
                    )}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={removeMedia}
                    className="text-green-700 border-green-300 hover:bg-green-100"
                  >
                    {mediaFile ? 'Cambiar archivo' : 'Cambiar multimedia'}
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
      <DialogContent className="w-full max-w-4xl h-[95vh] md:h-auto md:max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0 border-b bg-gradient-to-r from-blue-50 to-purple-50 p-4 md:p-6">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl md:text-2xl font-bold text-gray-900">
                {editingExercise ? "Editar Ejercicio" : "Nuevo Ejercicio"}
              </DialogTitle>
              <p className="text-sm text-gray-600 mt-1">
                Completa la información para crear un ejercicio profesional
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="h-10 w-10 rounded-full bg-white/80 hover:bg-white shadow-sm"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  {/* Mobile-Optimized Tab Navigation */}
                  <div className="diet-modal-tabs mb-6">
                    <TabsList className="diet-modal-tabs-list grid-cols-3 gap-2 p-2">
                      {tabs.map((tab) => {
                        const status = getTabStatus(tab.id);
                        const IconComponent = tab.icon;
                        
                        return (
                          <TabsTrigger
                            key={tab.id}
                            value={tab.id}
                            className="diet-modal-tab-trigger relative min-h-[70px] md:min-h-[80px]"
                            data-status={status}
                          >
                            <div className="flex flex-col items-center gap-2">
                              <div className="relative">
                                <IconComponent className="w-5 h-5 md:w-6 md:h-6" />
                                {status === "complete" && (
                                  <CheckCircle className="w-3 h-3 absolute -top-1 -right-1 text-green-500 bg-white rounded-full" />
                                )}
                                {status === "incomplete" && activeTab !== tab.id && (
                                  <AlertCircle className="w-3 h-3 absolute -top-1 -right-1 text-amber-500 bg-white rounded-full" />
                                )}
                              </div>
                              <span className="text-xs md:text-sm font-medium text-center leading-tight whitespace-pre-line">
                                {tab.label}
                              </span>
                            </div>
                          </TabsTrigger>
                        );
                      })}
                    </TabsList>
                  </div>

                  {/* Tab Content with Mobile Optimization */}
                  <div className="min-h-[400px] md:min-h-[500px]">
                    <TabsContent value="basico" className="space-y-4 md:space-y-6 mt-0">
                      <div className="space-y-4 md:space-y-6">
                        {renderTabContent("basico")}
                      </div>
                    </TabsContent>

                    <TabsContent value="detalles" className="space-y-4 md:space-y-6 mt-0">
                      <div className="space-y-4 md:space-y-6">
                        {renderTabContent("detalles")}
                      </div>
                    </TabsContent>

                    <TabsContent value="multimedia" className="space-y-4 md:space-y-6 mt-0">
                      <div className="space-y-4 md:space-y-6">
                        {renderTabContent("multimedia")}
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              </form>
            </Form>
          </div>
        </div>

        {/* Fixed Submit Button for Mobile */}
        <div className="flex-shrink-0 border-t bg-gray-50 p-4 md:p-6">
          <Button
            type="submit"
            onClick={form.handleSubmit(handleFormSubmit)}
            disabled={isPending || !canSubmit()}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-4 md:py-3 rounded-xl shadow-lg font-semibold text-base md:text-lg"
          >
            {isPending ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-3" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="w-5 h-5 mr-3" />
                {editingExercise ? "Actualizar Ejercicio" : "Crear Ejercicio"}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}