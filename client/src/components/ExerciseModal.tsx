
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
  AlertCircle,
  Sparkles,
  Zap,
  Target,
  ArrowLeft,
  Plus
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
  const [isTabChanging, setIsTabChanging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const tabs = [
    { 
      id: "basico", 
      label: "Básico", 
      icon: Info,
      gradient: "from-blue-500 to-indigo-600",
      bgGradient: "from-blue-50 to-indigo-50"
    },
    { 
      id: "detalles", 
      label: "Detalles", 
      icon: FileText,
      gradient: "from-purple-500 to-pink-600",
      bgGradient: "from-purple-50 to-pink-50"
    },
    { 
      id: "multimedia", 
      label: "Media", 
      icon: Camera,
      gradient: "from-emerald-500 to-teal-600",
      bgGradient: "from-emerald-50 to-teal-50"
    }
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

  const handleTabChange = (newTab: string) => {
    setIsTabChanging(true);
    setTimeout(() => {
      setActiveTab(newTab);
      setIsTabChanging(false);
    }, 150);
  };

  const renderTabContent = (tabId: string) => {
    const currentTab = tabs.find(tab => tab.id === tabId);

    switch (tabId) {
      case "basico":
        return (
          <div className={`space-y-8 transition-all duration-500 ${isTabChanging ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'}`}>
            <div className="space-y-6">
              <FormField
                control={form.control}
                name="nombre"
                render={({ field, fieldState }) => (
                  <FormItem className="group">
                    <FormLabel className="text-base font-semibold text-gray-800 flex items-center gap-2 mb-3">
                      <Sparkles className="w-5 h-5 text-blue-600" />
                      Nombre del ejercicio *
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <input
                          {...field}
                          placeholder="Ej: Flexiones de pecho"
                          className="w-full px-6 py-5 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 text-lg bg-white shadow-sm hover:shadow-md transition-all duration-300 group-hover:border-blue-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                      </div>
                    </FormControl>
                    {fieldState.error && <FormMessage className="text-red-500 text-sm mt-2" />}
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="categoria"
                render={({ field }) => (
                  <FormItem className="group">
                    <FormLabel className="text-base font-semibold text-gray-800 flex items-center gap-2 mb-3">
                      <Target className="w-5 h-5 text-purple-600" />
                      Categoría muscular *
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-16 rounded-2xl bg-white shadow-sm border-2 border-gray-200 hover:border-purple-400 hover:shadow-md transition-all duration-300 group-hover:bg-gradient-to-r group-hover:from-purple-50/50 group-hover:to-blue-50/50 text-lg">
                          <SelectValue placeholder="Selecciona la categoría" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="max-h-60 rounded-2xl shadow-2xl border-gray-200">
                        <SelectItem value="pecho" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Pecho</SelectItem>
                        <SelectItem value="espalda" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Espalda</SelectItem>
                        <SelectItem value="hombros" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Hombros</SelectItem>
                        <SelectItem value="biceps" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Bíceps</SelectItem>
                        <SelectItem value="triceps" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Tríceps</SelectItem>
                        <SelectItem value="antebrazos" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Antebrazos</SelectItem>
                        <SelectItem value="abdomen" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Abdomen</SelectItem>
                        <SelectItem value="oblicuos" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Oblicuos</SelectItem>
                        <SelectItem value="zona_lumbar" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Zona lumbar</SelectItem>
                        <SelectItem value="gluteos" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Glúteos</SelectItem>
                        <SelectItem value="cuadriceps" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Cuádriceps</SelectItem>
                        <SelectItem value="isquiotibiales" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Isquiotibiales</SelectItem>
                        <SelectItem value="pantorrillas" className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 py-3">Pantorrillas</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="tipoEjercicio"
                  render={({ field }) => (
                    <FormItem className="group">
                      <FormLabel className="text-base font-semibold text-gray-800 flex items-center gap-2 mb-3">
                        <Zap className="w-5 h-5 text-amber-600" />
                        Tipo de ejercicio
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value || "fuerza"}>
                        <FormControl>
                          <SelectTrigger className="h-16 rounded-2xl bg-white shadow-sm border-2 border-gray-200 hover:border-amber-400 hover:shadow-md transition-all duration-300 text-lg">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-2xl shadow-2xl">
                          <SelectItem value="fuerza" className="hover:bg-gradient-to-r hover:from-amber-50 hover:to-orange-50 py-3">Fuerza</SelectItem>
                          <SelectItem value="cardio" className="hover:bg-gradient-to-r hover:from-amber-50 hover:to-orange-50 py-3">Cardio</SelectItem>
                          <SelectItem value="flexibilidad" className="hover:bg-gradient-to-r hover:from-amber-50 hover:to-orange-50 py-3">Flexibilidad</SelectItem>
                          <SelectItem value="resistencia" className="hover:bg-gradient-to-r hover:from-amber-50 hover:to-orange-50 py-3">Resistencia</SelectItem>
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
                    <FormItem className="group">
                      <FormLabel className="text-base font-semibold text-gray-800 flex items-center gap-2 mb-3">
                        <Target className="w-5 h-5 text-emerald-600" />
                        Nivel de dificultad
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value || "principiante"}>
                        <FormControl>
                          <SelectTrigger className="h-16 rounded-2xl bg-white shadow-sm border-2 border-gray-200 hover:border-emerald-400 hover:shadow-md transition-all duration-300 text-lg">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-2xl shadow-2xl">
                          <SelectItem value="principiante" className="hover:bg-gradient-to-r hover:from-emerald-50 hover:to-green-50 py-3">Principiante</SelectItem>
                          <SelectItem value="intermedio" className="hover:bg-gradient-to-r hover:from-emerald-50 hover:to-green-50 py-3">Intermedio</SelectItem>
                          <SelectItem value="avanzado" className="hover:bg-gradient-to-r hover:from-emerald-50 hover:to-green-50 py-3">Avanzado</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </div>
        );

      case "detalles":
        return (
          <div className={`space-y-8 transition-all duration-500 ${isTabChanging ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'}`}>
            <div className="space-y-6">
              <FormField
                control={form.control}
                name="instrucciones"
                render={({ field, fieldState }) => (
                  <FormItem className="group">
                    <FormLabel className="text-base font-semibold text-gray-800 flex items-center gap-2 mb-3">
                      <FileText className="w-5 h-5 text-purple-600" />
                      Instrucciones detalladas *
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <textarea
                          {...field}
                          rows={8}
                          placeholder="Describe paso a paso cómo realizar el ejercicio correctamente..."
                          className="w-full px-6 py-5 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-purple-500/20 focus:border-purple-500 resize-none text-lg bg-white shadow-sm hover:shadow-md transition-all duration-300 group-hover:border-purple-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-pink-500/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                      </div>
                    </FormControl>
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-3">
                      <div className="text-sm text-gray-600 flex items-center gap-2">
                        <Info className="w-4 h-4" />
                        Incluye posición inicial, técnica y respiración
                      </div>
                      <div className={`text-sm font-medium flex items-center gap-2 ${field.value?.length >= 10 ? 'text-green-600' : 'text-red-500'}`}>
                        {field.value?.length >= 10 ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : (
                          <AlertCircle className="w-4 h-4" />
                        )}
                        {field.value?.length || 0}/10 caracteres mínimo
                      </div>
                    </div>
                    {fieldState.error && <FormMessage className="text-red-500 text-sm mt-2" />}
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="descripcion"
                render={({ field }) => (
                  <FormItem className="group">
                    <FormLabel className="text-base font-semibold text-gray-800 flex items-center gap-2 mb-3">
                      <Sparkles className="w-5 h-5 text-pink-600" />
                      Información adicional (opcional)
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <textarea
                          {...field}
                          value={field.value || ''}
                          rows={5}
                          placeholder="Beneficios, músculos trabajados, consejos..."
                          className="w-full px-6 py-5 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-pink-500/20 focus:border-pink-500 resize-none text-lg bg-white shadow-sm hover:shadow-md transition-all duration-300 group-hover:border-pink-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-pink-500/5 to-purple-500/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border-2 border-blue-200/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300">
                <h4 className="font-bold text-blue-900 mb-4 flex items-center gap-3 text-lg">
                  <FileText className="w-5 h-5" />
                  Consejos para instrucciones efectivas:
                </h4>
                <ul className="text-blue-800 space-y-3">
                  <li className="flex items-start gap-3 hover:translate-x-1 transition-transform duration-200">
                    <span className="text-blue-600 font-bold text-lg">•</span>
                    <span className="text-base">Describe la posición inicial del cuerpo</span>
                  </li>
                  <li className="flex items-start gap-3 hover:translate-x-1 transition-transform duration-200">
                    <span className="text-blue-600 font-bold text-lg">•</span>
                    <span className="text-base">Explica el movimiento paso a paso</span>
                  </li>
                  <li className="flex items-start gap-3 hover:translate-x-1 transition-transform duration-200">
                    <span className="text-blue-600 font-bold text-lg">•</span>
                    <span className="text-base">Menciona la respiración correcta</span>
                  </li>
                  <li className="flex items-start gap-3 hover:translate-x-1 transition-transform duration-200">
                    <span className="text-blue-600 font-bold text-lg">•</span>
                    <span className="text-base">Incluye errores comunes a evitar</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        );

      case "multimedia":
        return (
          <div className={`space-y-8 transition-all duration-500 ${isTabChanging ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'}`}>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
            />

            {!mediaPreview ? (
              <div className="space-y-6">
                {/* Upload options - Mobile optimized with enhanced animations */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleGallerySelect('image')}
                    className="h-28 md:h-24 flex-col space-y-3 border-dashed border-3 hover:border-blue-500 hover:bg-blue-50 bg-white shadow-lg rounded-2xl group transition-all duration-300 hover:shadow-2xl hover:scale-105 transform"
                  >
                    <FileImage className="w-10 h-10 text-blue-600 group-hover:scale-110 transition-transform duration-200" />
                    <span className="text-base font-semibold text-gray-700 group-hover:text-blue-700 transition-colors duration-200">Subir Imagen</span>
                    <span className="text-sm text-gray-500 group-hover:text-blue-600 transition-colors duration-200">Desde galería</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleGallerySelect('video')}
                    className="h-28 md:h-24 flex-col space-y-3 border-dashed border-3 hover:border-purple-500 hover:bg-purple-50 bg-white shadow-lg rounded-2xl group transition-all duration-300 hover:shadow-2xl hover:scale-105 transform"
                  >
                    <FileVideo className="w-10 h-10 text-purple-600 group-hover:scale-110 transition-transform duration-200" />
                    <span className="text-base font-semibold text-gray-700 group-hover:text-purple-700 transition-colors duration-200">Subir Video</span>
                    <span className="text-sm text-gray-500 group-hover:text-purple-600 transition-colors duration-200">Desde galería</span>
                  </Button>
                </div>

                {/* Camera options - Mobile optimized with enhanced animations */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleCameraCapture('photo')}
                    className="h-28 md:h-24 flex-col space-y-3 border-dashed border-3 hover:border-emerald-500 hover:bg-emerald-50 bg-white shadow-lg rounded-2xl group transition-all duration-300 hover:shadow-2xl hover:scale-105 transform"
                  >
                    <Camera className="w-10 h-10 text-emerald-600 group-hover:scale-110 transition-transform duration-200" />
                    <span className="text-base font-semibold text-gray-700 group-hover:text-emerald-700 transition-colors duration-200">Tomar Foto</span>
                    <span className="text-sm text-gray-500 group-hover:text-emerald-600 transition-colors duration-200">Con cámara</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleCameraCapture('video')}
                    className="h-28 md:h-24 flex-col space-y-3 border-dashed border-3 hover:border-teal-500 hover:bg-teal-50 bg-white shadow-lg rounded-2xl group transition-all duration-300 hover:shadow-2xl hover:scale-105 transform"
                  >
                    <Video className="w-10 h-10 text-teal-600 group-hover:scale-110 transition-transform duration-200" />
                    <span className="text-base font-semibold text-gray-700 group-hover:text-teal-700 transition-colors duration-200">Grabar Video</span>
                    <span className="text-sm text-gray-500 group-hover:text-teal-600 transition-colors duration-200">Con cámara</span>
                  </Button>
                </div>

                <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-6 border-2 border-amber-200/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300">
                  <h4 className="font-bold text-amber-900 mb-4 flex items-center gap-3 text-lg">
                    <AlertCircle className="w-5 h-5" />
                    Requisitos y recomendaciones:
                  </h4>
                  <ul className="text-amber-800 space-y-3">
                    <li className="flex items-start gap-3 hover:translate-x-1 transition-transform duration-200">
                      <span className="text-amber-600 font-bold text-lg">•</span>
                      <span className="text-base">Videos: máximo 45 segundos</span>
                    </li>
                    <li className="flex items-start gap-3 hover:translate-x-1 transition-transform duration-200">
                      <span className="text-amber-600 font-bold text-lg">•</span>
                      <span className="text-base">Tamaño máximo: 50MB</span>
                    </li>
                    <li className="flex items-start gap-3 hover:translate-x-1 transition-transform duration-200">
                      <span className="text-amber-600 font-bold text-lg">•</span>
                      <span className="text-base">Muestra la técnica y posición correcta</span>
                    </li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="relative bg-gray-100 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 group">
                  {mediaType === 'image' ? (
                    <img
                      src={mediaPreview}
                      alt="Vista previa"
                      className="w-full h-64 md:h-80 object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="relative">
                      <video
                        ref={videoRef}
                        src={mediaPreview}
                        className="w-full h-64 md:h-80 object-cover transition-transform duration-300 group-hover:scale-105"
                        onEnded={() => setIsPlaying(false)}
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="lg"
                        onClick={toggleVideoPlay}
                        className="absolute inset-0 bg-black/20 hover:bg-black/30 text-white transition-all group-hover:bg-black/40"
                      >
                        {isPlaying ? (
                          <Pause className="w-16 h-16 drop-shadow-lg" />
                        ) : (
                          <Play className="w-16 h-16 drop-shadow-lg" />
                        )}
                      </Button>
                      {videoDuration > 0 && (
                        <div className="absolute bottom-4 right-4 bg-black/80 text-white px-4 py-2 rounded-full text-sm backdrop-blur-sm">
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
                    className="absolute top-4 right-4 rounded-full hover:scale-110 transition-transform duration-200 shadow-lg w-12 h-12"
                  >
                    <Trash2 className="w-5 h-5" />
                  </Button>
                </div>

                <div className="text-center space-y-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 border-2 border-green-200/50 backdrop-blur-sm">
                  <div className="flex items-center justify-center gap-3">
                    <CheckCircle className="w-6 h-6 text-green-600 animate-pulse" />
                    <p className="text-base text-green-700 font-semibold">
                      {mediaType === 'image' ? 'Imagen' : 'Video'} {mediaFile ? 'cargado correctamente' : 'existente'}
                    </p>
                  </div>
                  <p className="text-sm text-green-600">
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
                    className="text-green-700 border-green-300 hover:bg-green-100 hover:scale-105 transition-all duration-200 px-6 py-2"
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
      <DialogContent className="w-full h-full max-w-none max-h-none m-0 p-0 border-0 rounded-none md:w-[95vw] md:h-[95vh] md:max-w-6xl md:max-h-[90vh] md:m-auto md:border md:rounded-3xl overflow-hidden flex flex-col bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
        {/* Enhanced Header with nutrition-style design */}
        <div className="flex-shrink-0 relative bg-gradient-to-br from-purple-600 via-blue-600 to-teal-500 px-4 py-6 md:px-8 md:py-8 safe-area-top">
          {/* Animated background overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 via-blue-500/20 to-teal-500/20 animate-pulse"></div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full blur-2xl animate-pulse delay-500"></div>

          <div className="relative z-10">
            {/* Top row with icon and close button */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/30 shadow-lg">
                  <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-white drop-shadow-sm" />
                </div>
                <div className="w-6 h-6 bg-white/30 rounded-full flex items-center justify-center">
                  <X 
                    className="w-4 h-4 text-white cursor-pointer hover:scale-110 transition-transform duration-200" 
                    onClick={handleClose}
                  />
                </div>
              </div>
            </div>

            {/* Main title */}
            <div className="mb-4">
              <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-white mb-2 tracking-tight">
                {editingExercise ? "Editar Ejercicio" : "Crear Nuevo Ejercicio"}
              </h1>
              <p className="text-white/80 text-sm md:text-base font-medium">
                Paso {activeTab === "basico" ? "1" : activeTab === "detalles" ? "2" : "3"} de 3 - Completa la información para crear un ejercicio profesional
              </p>
            </div>

            {/* Progress indicator */}
            <div className="w-full bg-white/20 rounded-full h-2 md:h-3 overflow-hidden backdrop-blur-sm">
              <div 
                className="h-full bg-gradient-to-r from-white/60 to-white/80 rounded-full transition-all duration-500 shadow-sm"
                style={{
                  width: `${((tabs.findIndex(tab => tab.id === activeTab) + 1) / tabs.length) * 100}%`
                }}
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse rounded-full"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="flex-1 overflow-y-auto px-4 py-4 md:px-8 md:py-6 touch-scroll">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleFormSubmit)} className="h-full">
                <Tabs value={activeTab} onValueChange={handleTabChange} className="h-full flex flex-col">
                  {/* Enhanced Professional Tab Navigation with gym app styling */}
                  <div className="flex-shrink-0 mb-6 md:mb-8">
                    <div className="relative">
                      {/* Background glow effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 via-purple-600/20 to-indigo-600/20 rounded-3xl blur-xl opacity-60"></div>
                      
                      <TabsList className="relative w-full h-auto p-3 md:p-4 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 backdrop-blur-2xl rounded-2xl md:rounded-3xl shadow-2xl border border-gray-700/30 grid grid-cols-3 gap-3 md:gap-4">
                        {tabs.map((tab, index) => {
                          const status = getTabStatus(tab.id);
                          const IconComponent = tab.icon;
                          const isActive = activeTab === tab.id;
                          const isCompleted = status === "complete";

                          return (
                            <TabsTrigger
                              key={tab.id}
                              value={tab.id}
                              className={`
                                relative flex flex-col items-center gap-3 md:gap-4 p-4 md:p-6 rounded-xl md:rounded-2xl transition-all duration-500 touch-manipulation min-h-[100px] md:min-h-[120px] border-2 overflow-hidden group
                                ${isActive 
                                  ? 'bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 text-white border-transparent shadow-2xl scale-[1.03] z-20 transform' 
                                  : isCompleted
                                    ? 'bg-gradient-to-br from-emerald-500/10 to-green-500/10 text-gray-100 border-emerald-500/30 hover:border-emerald-400/50 hover:bg-emerald-500/20 hover:scale-[1.02]'
                                    : 'bg-gradient-to-br from-gray-800/50 to-gray-700/50 text-gray-300 border-gray-600/40 hover:border-blue-400/50 hover:bg-blue-500/10 hover:text-white hover:scale-[1.02]'
                                }
                              `}
                            >
                              {/* Animated background gradient for active state */}
                              {isActive && (
                                <>
                                  <div className="absolute inset-0 bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-500 opacity-90 animate-pulse"></div>
                                  <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent animate-[shimmer_2s_infinite]"></div>
                                </>
                              )}

                              {/* Content container */}
                              <div className="relative z-10 flex flex-col items-center gap-2 md:gap-3">
                                {/* Icon container with enhanced styling */}
                                <div className={`
                                  relative w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-lg
                                  ${isActive 
                                    ? 'bg-white/20 text-white backdrop-blur-sm border border-white/30' 
                                    : isCompleted
                                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                      : 'bg-gray-700/50 text-gray-400 border border-gray-600/30 group-hover:bg-blue-500/20 group-hover:text-blue-400 group-hover:border-blue-500/30'
                                  }
                                `}>
                                  <IconComponent className="w-6 h-6 md:w-7 md:h-7 transition-transform duration-300 group-hover:scale-110" />
                                  
                                  {/* Active state inner glow */}
                                  {isActive && (
                                    <div className="absolute inset-0 bg-white/10 rounded-2xl animate-pulse"></div>
                                  )}
                                </div>

                                {/* Step number badge */}
                                <div className={`
                                  absolute -top-2 -left-2 w-6 h-6 md:w-7 md:h-7 rounded-full flex items-center justify-center text-xs md:text-sm font-bold transition-all duration-300
                                  ${isActive 
                                    ? 'bg-white text-blue-600 shadow-lg scale-110' 
                                    : isCompleted
                                      ? 'bg-emerald-500 text-white shadow-lg'
                                      : 'bg-gray-600 text-gray-300 group-hover:bg-blue-500 group-hover:text-white'
                                  }
                                `}>
                                  {isCompleted && !isActive ? (
                                    <CheckCircle className="w-3 h-3 md:w-4 md:h-4" />
                                  ) : (
                                    <span>{index + 1}</span>
                                  )}
                                </div>

                                {/* Label */}
                                <span className={`
                                  text-xs md:text-sm font-bold text-center leading-tight transition-all duration-300 tracking-wide
                                  ${isActive 
                                    ? 'text-white drop-shadow-sm' 
                                    : isCompleted
                                      ? 'text-emerald-400'
                                      : 'text-gray-300 group-hover:text-white'
                                  }
                                `}>
                                  {tab.label}
                                </span>

                                {/* Progress indicator line */}
                                {index < tabs.length - 1 && (
                                  <div className="absolute -right-4 md:-right-6 top-1/2 transform -translate-y-1/2 w-3 md:w-5 h-0.5 bg-gradient-to-r from-current to-transparent opacity-30"></div>
                                )}
                              </div>

                              {/* Status indicators with enhanced styling */}
                              {status === "complete" && !isActive && (
                                <div className="absolute top-2 right-2 w-5 h-5 md:w-6 md:h-6 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center shadow-lg animate-bounce">
                                  <CheckCircle className="w-3 h-3 md:w-4 md:h-4 text-white" />
                                </div>
                              )}
                              
                              {status === "incomplete" && !isActive && (
                                <div className="absolute top-2 right-2 w-5 h-5 md:w-6 md:h-6 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                                  <AlertCircle className="w-3 h-3 md:w-4 md:h-4 text-white" />
                                </div>
                              )}

                              {/* Hover glow effect */}
                              <div className="absolute inset-0 rounded-xl md:rounded-2xl bg-gradient-to-br from-blue-500/0 to-purple-500/0 group-hover:from-blue-500/10 group-hover:to-purple-500/10 transition-all duration-300 pointer-events-none"></div>
                            </TabsTrigger>
                          );
                        })}
                      </TabsList>

                      {/* Progress bar at bottom */}
                      <div className="absolute -bottom-2 left-3 right-3 h-1 bg-gray-700/50 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 rounded-full transition-all duration-500 shadow-lg"
                          style={{
                            width: `${((tabs.findIndex(tab => tab.id === activeTab) + 1) / tabs.length) * 100}%`
                          }}
                        >
                          <div className="absolute inset-0 bg-white/20 animate-pulse rounded-full"></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Tab Content */}
                  <div className="flex-1 min-h-0">
                    <TabsContent value="basico" className="mt-0 h-full">
                      <div className="h-full overflow-y-auto touch-scroll">
                        {renderTabContent("basico")}
                      </div>
                    </TabsContent>

                    <TabsContent value="detalles" className="mt-0 h-full">
                      <div className="h-full overflow-y-auto touch-scroll">
                        {renderTabContent("detalles")}
                      </div>
                    </TabsContent>

                    <TabsContent value="multimedia" className="mt-0 h-full">
                      <div className="h-full overflow-y-auto touch-scroll">
                        {renderTabContent("multimedia")}
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              </form>
            </Form>
          </div>
        </div>

        {/* Enhanced Submit Button */}
        <div className="flex-shrink-0 bg-white/95 backdrop-blur-xl border-t border-gray-200/50 px-4 py-4 md:px-8 md:py-6 safe-area-bottom">
          <Button
            type="submit"
            onClick={form.handleSubmit(handleFormSubmit)}
            disabled={isPending || !canSubmit()}
            className="w-full h-12 md:h-14 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 hover:from-blue-600 hover:via-indigo-600 hover:to-purple-700 text-white rounded-2xl md:rounded-3xl font-semibold text-sm md:text-base transition-all duration-300 hover:scale-[1.02] hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 touch-manipulation shadow-lg"
          >
            {isPending ? (
              <div className="flex items-center justify-center gap-3">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span className="animate-pulse">Guardando...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-3">
                <Save className="w-5 h-5 md:w-6 md:h-6" />
                <span>{editingExercise ? "Actualizar Ejercicio" : "Crear Ejercicio"}</span>
              </div>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
