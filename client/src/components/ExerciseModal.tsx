
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Upload,
  Eye,
  Zap,
  Target,
  BookOpen,
  Sparkles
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
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const tabs = [
    { 
      id: "basico", 
      label: "Básico", 
      shortLabel: "Info",
      icon: Info, 
      description: "Información esencial",
      color: "blue"
    },
    { 
      id: "detalles", 
      label: "Detalles", 
      shortLabel: "Guía",
      icon: BookOpen, 
      description: "Instrucciones y técnica",
      color: "purple"
    },
    { 
      id: "multimedia", 
      label: "Multimedia", 
      shortLabel: "Media",
      icon: Camera, 
      description: "Fotos y videos",
      color: "green"
    }
  ];

  // Load existing media when editing an exercise
  useEffect(() => {
    if (editingExercise && open) {
      if (editingExercise.imagenUrl) {
        setMediaPreview(editingExercise.imagenUrl);
        setMediaType('image');
        setMediaFile(null);
      } else if (editingExercise.videoUrl) {
        setMediaPreview(editingExercise.videoUrl);
        setMediaType('video');
        setMediaFile(null);
      } else {
        setMediaPreview(null);
        setMediaType(null);
        setMediaFile(null);
      }
    } else if (!editingExercise) {
      setMediaPreview(null);
      setMediaType(null);
      setMediaFile(null);
    }
  }, [editingExercise, open]);

  // Prevent body scroll when modal is open on mobile
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.height = '100%';
    } else {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.height = '';
    }

    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.height = '';
    };
  }, [open]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      toast({
        title: "❌ Archivo no válido",
        description: "Solo se permiten imágenes y videos",
        variant: "destructive"
      });
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      toast({
        title: "❌ Archivo muy grande",
        description: "El archivo debe ser menor a 50MB",
        variant: "destructive"
      });
      return;
    }

    if (isVideo) {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        setVideoDuration(video.duration);
        if (video.duration > 45) {
          toast({
            title: "⏱️ Video muy largo",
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
          title: "❌ Error de video",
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
        title: "❌ Error al cargar archivo",
        description: "No se pudo procesar el archivo seleccionado",
        variant: "destructive"
      });
    };
    reader.readAsDataURL(file);

    toast({
      title: "✅ Archivo cargado",
      description: `${type === 'image' ? 'Imagen' : 'Video'} listo para guardar`,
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
    if (mediaPreview && mediaFile) {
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
        return "optional";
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

  const getCategoryEmoji = (category: string) => {
    const emojis: Record<string, string> = {
      pecho: "💪", espalda: "🔄", hombros: "🤲", biceps: "💪", triceps: "🤜",
      antebrazos: "🦾", abdomen: "⚡", oblicuos: "↗️", zona_lumbar: "🔙",
      gluteos: "🍑", cuadriceps: "🦵", isquiotibiales: "🔗", pantorrillas: "🦵",
      cardio: "❤️", core: "⚡", flexibilidad: "🤸"
    };
    return emojis[category] || "💪";
  };

  const renderBasicTab = () => (
    <div className="space-y-6">
      {/* Header inspiracional */}
      <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 rounded-2xl p-4 border border-blue-100">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-lg">Información Esencial</h3>
            <p className="text-sm text-gray-600">Define las características principales del ejercicio</p>
          </div>
        </div>
      </div>

      {/* Nombre del ejercicio */}
      <FormField
        control={form.control}
        name="nombre"
        render={({ field, fieldState }) => (
          <FormItem className="space-y-3">
            <FormLabel className="text-base font-bold text-gray-800 flex items-center gap-2">
              <Target className="w-4 h-4 text-blue-600" />
              Nombre del ejercicio *
            </FormLabel>
            <FormControl>
              <div className="relative">
                <Input
                  {...field}
                  placeholder="Ej: Flexiones de pecho, Sentadillas con peso..."
                  className="h-14 text-base px-4 rounded-2xl border-2 border-gray-200 focus:border-blue-500 bg-white shadow-sm transition-all duration-200"
                />
                {field.value && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  </div>
                )}
              </div>
            </FormControl>
            {fieldState.error && <FormMessage className="text-red-500" />}
          </FormItem>
        )}
      />

      {/* Categoría muscular */}
      <FormField
        control={form.control}
        name="categoria"
        render={({ field }) => (
          <FormItem className="space-y-3">
            <FormLabel className="text-base font-bold text-gray-800 flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-600" />
              Categoría muscular *
            </FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl>
                <SelectTrigger className="h-14 rounded-2xl border-2 border-gray-200 focus:border-purple-500 bg-white shadow-sm text-base">
                  <SelectValue placeholder="Selecciona el grupo muscular principal" />
                </SelectTrigger>
              </FormControl>
              <SelectContent className="max-h-72 rounded-2xl border-2 shadow-xl">
                <div className="p-2 space-y-1">
                  {[
                    { value: "pecho", label: "Pecho", emoji: "💪" },
                    { value: "espalda", label: "Espalda", emoji: "🔄" },
                    { value: "hombros", label: "Hombros", emoji: "🤲" },
                    { value: "biceps", label: "Bíceps", emoji: "💪" },
                    { value: "triceps", label: "Tríceps", emoji: "🤜" },
                    { value: "antebrazos", label: "Antebrazos", emoji: "🦾" },
                    { value: "abdomen", label: "Abdomen", emoji: "⚡" },
                    { value: "oblicuos", label: "Oblicuos", emoji: "↗️" },
                    { value: "zona_lumbar", label: "Zona lumbar", emoji: "🔙" },
                    { value: "gluteos", label: "Glúteos", emoji: "🍑" },
                    { value: "cuadriceps", label: "Cuádriceps", emoji: "🦵" },
                    { value: "isquiotibiales", label: "Isquiotibiales", emoji: "🔗" },
                    { value: "pantorrillas", label: "Pantorrillas", emoji: "🦵" },
                    { value: "cardio", label: "Cardio", emoji: "❤️" },
                    { value: "core", label: "Core", emoji: "⚡" }
                  ].map((category) => (
                    <SelectItem 
                      key={category.value} 
                      value={category.value}
                      className="h-12 rounded-xl hover:bg-gradient-to-r hover:from-purple-50 hover:to-blue-50 cursor-pointer transition-all duration-200"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{category.emoji}</span>
                        <span className="font-medium">{category.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </div>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Tipo y Dificultad */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          control={form.control}
          name="tipoEjercicio"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel className="text-base font-bold text-gray-800">Tipo de ejercicio</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value || "fuerza"}>
                <FormControl>
                  <SelectTrigger className="h-14 rounded-2xl border-2 border-gray-200 focus:border-blue-500 bg-white shadow-sm">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="rounded-2xl shadow-xl">
                  <SelectItem value="fuerza" className="h-12 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">💪</span>
                      <span className="font-medium">Fuerza</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="cardio" className="h-12 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">❤️</span>
                      <span className="font-medium">Cardio</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="flexibilidad" className="h-12 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">🤸</span>
                      <span className="font-medium">Flexibilidad</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="resistencia" className="h-12 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">⚡</span>
                      <span className="font-medium">Resistencia</span>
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
          name="nivelDificultad"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel className="text-base font-bold text-gray-800">Nivel de dificultad</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value || "principiante"}>
                <FormControl>
                  <SelectTrigger className="h-14 rounded-2xl border-2 border-gray-200 focus:border-green-500 bg-white shadow-sm">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="rounded-2xl shadow-xl">
                  <SelectItem value="principiante" className="h-12 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">🌱</span>
                      <span className="font-medium">Principiante</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="intermedio" className="h-12 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">🔥</span>
                      <span className="font-medium">Intermedio</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="avanzado" className="h-12 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">⚡</span>
                      <span className="font-medium">Avanzado</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );

  const renderDetailsTab = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-50 via-pink-50 to-red-50 rounded-2xl p-4 border border-purple-100">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-lg">Guía de Ejecución</h3>
            <p className="text-sm text-gray-600">Instrucciones detalladas para una técnica perfecta</p>
          </div>
        </div>
      </div>

      {/* Instrucciones */}
      <FormField
        control={form.control}
        name="instrucciones"
        render={({ field, fieldState }) => (
          <FormItem className="space-y-3">
            <FormLabel className="text-base font-bold text-gray-800 flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-600" />
              Instrucciones paso a paso *
            </FormLabel>
            <FormControl>
              <div className="relative">
                <Textarea
                  {...field}
                  rows={8}
                  placeholder="Describe paso a paso cómo realizar el ejercicio:
1. Posición inicial...
2. Movimiento de bajada...
3. Movimiento de subida...
4. Respiración...
5. Errores comunes a evitar..."
                  className="text-base px-4 py-4 rounded-2xl border-2 border-gray-200 focus:border-purple-500 bg-white shadow-sm resize-none transition-all duration-200"
                />
                <div className="absolute bottom-3 right-3 text-xs font-medium px-2 py-1 rounded-lg bg-gray-100">
                  <span className={field.value?.length >= 10 ? 'text-green-600' : 'text-red-500'}>
                    {field.value?.length || 0}/10 mín
                  </span>
                </div>
              </div>
            </FormControl>
            {fieldState.error && <FormMessage className="text-red-500" />}
          </FormItem>
        )}
      />

      {/* Descripción adicional */}
      <FormField
        control={form.control}
        name="descripcion"
        render={({ field }) => (
          <FormItem className="space-y-3">
            <FormLabel className="text-base font-bold text-gray-800">Información adicional (opcional)</FormLabel>
            <FormControl>
              <Textarea
                {...field}
                value={field.value || ''}
                rows={4}
                placeholder="Beneficios del ejercicio, músculos trabajados, variaciones, consejos adicionales..."
                className="text-base px-4 py-4 rounded-2xl border-2 border-gray-200 focus:border-blue-500 bg-white shadow-sm resize-none transition-all duration-200"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Consejos */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-6 border border-amber-200">
        <h4 className="font-bold text-amber-900 mb-4 flex items-center gap-2 text-lg">
          <Eye className="w-5 h-5" />
          Consejos para instrucciones efectivas
        </h4>
        <div className="space-y-3">
          {[
            "Describe la posición inicial del cuerpo con detalle",
            "Explica el movimiento paso a paso y la velocidad",
            "Menciona la respiración correcta en cada fase",
            "Incluye los errores más comunes a evitar",
            "Especifica la activación muscular principal"
          ].map((tip, index) => (
            <div key={index} className="flex items-start gap-3">
              <div className="w-6 h-6 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-amber-700 font-bold text-sm">{index + 1}</span>
              </div>
              <span className="text-amber-800 text-sm leading-relaxed">{tip}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderMultimediaTab = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-50 via-emerald-50 to-teal-50 rounded-2xl p-4 border border-green-100">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
            <Camera className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-lg">Material Visual</h3>
            <p className="text-sm text-gray-600">Agrega fotos o videos demostrativos (opcional)</p>
          </div>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileSelect}
        className="hidden"
      />

      {!mediaPreview ? (
        <div className="space-y-6">
          {/* Opciones de subida */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleGallerySelect('image')}
              className="h-24 flex-col space-y-3 border-2 border-dashed border-blue-300 hover:border-blue-500 hover:bg-blue-50 bg-white shadow-lg rounded-2xl transition-all duration-300 hover:scale-105"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                <FileImage className="w-6 h-6 text-white" />
              </div>
              <div className="text-center">
                <span className="font-bold text-gray-900">Subir Imagen</span>
                <p className="text-xs text-gray-500 mt-1">Desde galería</p>
              </div>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => handleGallerySelect('video')}
              className="h-24 flex-col space-y-3 border-2 border-dashed border-purple-300 hover:border-purple-500 hover:bg-purple-50 bg-white shadow-lg rounded-2xl transition-all duration-300 hover:scale-105"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                <FileVideo className="w-6 h-6 text-white" />
              </div>
              <div className="text-center">
                <span className="font-bold text-gray-900">Subir Video</span>
                <p className="text-xs text-gray-500 mt-1">Hasta 45 segundos</p>
              </div>
            </Button>
          </div>

          {/* Opciones de cámara */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleCameraCapture('photo')}
              className="h-24 flex-col space-y-3 border-2 border-dashed border-emerald-300 hover:border-emerald-500 hover:bg-emerald-50 bg-white shadow-lg rounded-2xl transition-all duration-300 hover:scale-105"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <div className="text-center">
                <span className="font-bold text-gray-900">Tomar Foto</span>
                <p className="text-xs text-gray-500 mt-1">Con cámara</p>
              </div>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => handleCameraCapture('video')}
              className="h-24 flex-col space-y-3 border-2 border-dashed border-red-300 hover:border-red-500 hover:bg-red-50 bg-white shadow-lg rounded-2xl transition-all duration-300 hover:scale-105"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-600 rounded-xl flex items-center justify-center">
                <Video className="w-6 h-6 text-white" />
              </div>
              <div className="text-center">
                <span className="font-bold text-gray-900">Grabar Video</span>
                <p className="text-xs text-gray-500 mt-1">Con cámara</p>
              </div>
            </Button>
          </div>

          {/* Información y requisitos */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200">
            <h4 className="font-bold text-blue-900 mb-4 flex items-center gap-2 text-lg">
              <Info className="w-5 h-5" />
              Requisitos y recomendaciones
            </h4>
            <div className="space-y-3">
              {[
                { icon: "⏱️", text: "Videos: máximo 45 segundos de duración" },
                { icon: "📦", text: "Tamaño máximo: 50MB por archivo" },
                { icon: "🎯", text: "Muestra la técnica correcta y postura" },
                { icon: "📱", text: "Formatos: JPG, PNG, MP4, MOV, WebM" },
                { icon: "💡", text: "Buena iluminación y ángulo claro" }
              ].map((req, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="text-lg">{req.icon}</span>
                  <span className="text-blue-800 text-sm font-medium">{req.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Vista previa del archivo */}
          <div className="relative bg-gray-900 rounded-2xl overflow-hidden shadow-2xl">
            {mediaType === 'image' ? (
              <img
                src={mediaPreview}
                alt="Vista previa"
                className="w-full h-64 md:h-80 object-cover"
              />
            ) : (
              <div className="relative">
                <video
                  ref={videoRef}
                  src={mediaPreview}
                  className="w-full h-64 md:h-80 object-cover"
                  onEnded={() => setIsPlaying(false)}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={toggleVideoPlay}
                  className="absolute inset-0 bg-black/20 hover:bg-black/30 text-white transition-all duration-300"
                >
                  {isPlaying ? (
                    <Pause className="w-16 h-16" />
                  ) : (
                    <Play className="w-16 h-16" />
                  )}
                </Button>
                {videoDuration > 0 && (
                  <div className="absolute bottom-4 right-4 bg-black/80 text-white px-3 py-1.5 rounded-full text-sm font-medium">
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
              className="absolute top-4 right-4 rounded-full shadow-lg hover:scale-110 transition-transform duration-200"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>

          {/* Información del archivo */}
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h4 className="font-bold text-green-900 text-lg">
                  {mediaType === 'image' ? 'Imagen' : 'Video'} {mediaFile ? 'cargado' : 'existente'}
                </h4>
                <p className="text-green-700 text-sm">
                  {mediaFile ? 'Listo para guardar con el ejercicio' : 'Archivo actual del ejercicio'}
                </p>
              </div>
            </div>
            
            {mediaFile && (
              <div className="bg-white rounded-xl p-4 border border-green-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 truncate">{mediaFile.name}</p>
                    <p className="text-sm text-gray-500">
                      {(mediaFile.size / 1024 / 1024).toFixed(1)} MB
                      {videoDuration > 0 && ` • ${formatDuration(videoDuration)}`}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={removeMedia}
                    className="text-green-700 border-green-300 hover:bg-green-100 rounded-xl"
                  >
                    Cambiar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) handleClose();
      onOpenChange(isOpen);
    }}>
      <DialogContent className="w-full max-w-4xl h-[95vh] md:h-auto md:max-h-[90vh] overflow-hidden flex flex-col rounded-3xl border-0 shadow-2xl exercise-modal-content">
        {/* Header */}
        <DialogHeader className="flex-shrink-0 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/30">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-bold">
                    {editingExercise ? "Editar Ejercicio" : "Nuevo Ejercicio"}
                  </DialogTitle>
                  <p className="text-white/90 text-sm mt-1">
                    {editingExercise ? "Modifica la información del ejercicio" : "Crea un ejercicio profesional paso a paso"}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClose}
                className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Fixed Tab Navigation */}
          <div className="flex-shrink-0 bg-white border-b border-gray-100 p-6 pb-4">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              {/* Mobile-Optimized Tab Navigation */}
              <TabsList className="grid grid-cols-3 gap-2 p-2 h-auto bg-gray-100 rounded-2xl mb-4">
                {tabs.map((tab) => {
                  const status = getTabStatus(tab.id);
                  const IconComponent = tab.icon;
                  const isActive = activeTab === tab.id;
                  
                  return (
                    <TabsTrigger
                      key={tab.id}
                      value={tab.id}
                      className={`relative min-h-[80px] md:min-h-[90px] rounded-xl transition-all duration-300 ${
                        isActive 
                          ? 'bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-lg scale-105' 
                          : 'bg-white hover:bg-gray-50 text-gray-700 shadow-sm'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-2 p-2">
                        <div className="relative">
                          <div className={`w-8 h-8 md:w-10 md:h-10 rounded-xl flex items-center justify-center ${
                            isActive ? 'bg-white/20' : 'bg-gray-100'
                          }`}>
                            <IconComponent className={`w-4 h-4 md:w-5 md:h-5 ${
                              isActive ? 'text-white' : 'text-gray-600'
                            }`} />
                          </div>
                          {status === "complete" && (
                            <CheckCircle className="w-4 h-4 absolute -top-1 -right-1 text-green-500 bg-white rounded-full" />
                          )}
                          {status === "incomplete" && !isActive && (
                            <AlertCircle className="w-4 h-4 absolute -top-1 -right-1 text-amber-500 bg-white rounded-full" />
                          )}
                        </div>
                        <div className="text-center">
                          <span className="text-sm md:text-base font-bold block">
                            {window.innerWidth < 640 ? tab.shortLabel : tab.label}
                          </span>
                          <span className={`text-xs mt-1 hidden md:block ${
                            isActive ? 'text-white/80' : 'text-gray-500'
                          }`}>
                            {tab.description}
                          </span>
                        </div>
                      </div>
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>
          </div>

          {/* Scrollable Content Area */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 pt-2">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-8">
                  <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">

                  {/* Tab Content */}
                    <div className="min-h-[500px]">
                      <TabsContent value="basico" className="mt-0 space-y-6">
                        {renderBasicTab()}
                      </TabsContent>

                      <TabsContent value="detalles" className="mt-0 space-y-6">
                        {renderDetailsTab()}
                      </TabsContent>

                      <TabsContent value="multimedia" className="mt-0 space-y-6">
                        {renderMultimediaTab()}
                      </TabsContent>
                    </div>
                  </Tabs>
                </form>
              </Form>
            </div>
          </div>
        </div>

        {/* Fixed Submit Button */}
        <div className="flex-shrink-0 bg-gradient-to-r from-gray-50 to-white border-t border-gray-200 p-6">
          <div className="flex gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1 h-14 rounded-2xl border-2 font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              onClick={form.handleSubmit(handleFormSubmit)}
              disabled={isPending || !canSubmit()}
              className="flex-1 h-14 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 text-white rounded-2xl shadow-lg font-bold text-lg transition-all duration-300 hover:scale-105 disabled:hover:scale-100"
            >
              {isPending ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-3" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5 mr-3" />
                  {editingExercise ? "Actualizar" : "Crear"} Ejercicio
                </>
              )}
            </Button>
          </div>
          
          {/* Progress indicator */}
          <div className="mt-4 flex items-center justify-center gap-2">
            {tabs.map((tab, index) => {
              const status = getTabStatus(tab.id);
              return (
                <div
                  key={tab.id}
                  className={`h-2 w-8 rounded-full transition-all duration-300 ${
                    status === "complete" 
                      ? "bg-green-500" 
                      : status === "incomplete" 
                        ? "bg-amber-400" 
                        : "bg-gray-300"
                  }`}
                />
              );
            })}
          </div>
          <p className="text-center text-xs text-gray-500 mt-2">
            {tabs.filter(tab => getTabStatus(tab.id) === "complete").length} de {tabs.filter(tab => getTabStatus(tab.id) !== "optional").length} secciones completadas
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
