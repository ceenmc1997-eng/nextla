import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
  Sparkles,
  ArrowLeft,
  Plus,
  Clock,
  Activity,
  TrendingUp,
  Award,
  Flame,
  Dumbbell,
  ChefHat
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
  const [activeTab, setActiveTab] = useState("informacion");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const tabs = [
    { 
      id: "informacion", 
      label: "Información", 
      description: "Datos básicos del ejercicio",
      icon: Target,
      color: "from-purple-500 to-blue-500"
    },
    { 
      id: "tecnica", 
      label: "Técnica", 
      description: "Instrucciones detalladas",
      icon: BookOpen,
      color: "from-blue-500 to-cyan-500"
    },
    { 
      id: "multimedia", 
      label: "Multimedia", 
      description: "Imágenes y videos",
      icon: Camera,
      color: "from-cyan-500 to-green-500"
    },
    { 
      id: "resumen", 
      label: "Resumen", 
      description: "Revisar antes de crear",
      icon: CheckCircle,
      color: "from-green-500 to-emerald-500"
    }
  ];

  // Efecto para resetear el modal cuando se abre/cierra
  useEffect(() => {
    if (open) {
      // Si estamos editando, cargar datos existentes
      if (editingExercise) {
        if (editingExercise.imagenUrl) {
          setMediaPreview(editingExercise.imagenUrl);
          setMediaType('image');
          setUploadedFileUrl(editingExercise.imagenUrl);
          setMediaFile(null);
        } else if (editingExercise.videoUrl) {
          setMediaPreview(editingExercise.videoUrl);
          setMediaType('video');
          setUploadedFileUrl(editingExercise.videoUrl);
          setMediaFile(null);
        }
      }
    } else {
      // Resetear completamente cuando se cierra el modal
      resetModalState();
    }
  }, [open, editingExercise]);

  // Función centralizada para resetear el estado del modal
  const resetModalState = () => {
    setActiveTab("informacion");
    setMediaFile(null);
    setMediaPreview(null);
    setMediaType(null);
    setUploadedFileUrl(null);
    setIsPlaying(false);
    setVideoDuration(0);
    setUploadProgress(0);
    setIsUploading(false);

    // Limpiar input de archivos
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const uploadFileToServer = async (file: File): Promise<string> => {
    try {
      const formData = new FormData();
      formData.append('media', file);

      console.log("Subiendo archivo al servidor:", file.name, file.type, file.size);

      const response = await fetch('/api/ejercicios/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Error en respuesta del servidor:", errorText);
        throw new Error(`Error al subir archivo: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log("Archivo subido exitosamente:", result);

      if (!result.fileUrl) {
        throw new Error("No se recibió URL del archivo subido");
      }

      return result.fileUrl;
    } catch (error) {
      console.error("Error subiendo archivo:", error);
      throw error;
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Tipos de archivo permitidos
    const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    const allowedVideoTypes = ['video/mp4', 'video/mov', 'video/webm', 'video/quicktime', 'video/avi', 'video/x-msvideo'];
    
    const isImage = allowedImageTypes.includes(file.type);
    const isVideo = allowedVideoTypes.includes(file.type);

    if (!isImage && !isVideo) {
      toast({
        title: "❌ Archivo no válido",
        description: "Solo se permiten imágenes (JPG, PNG, WebP, GIF) y videos (MP4, MOV, WebM, AVI)",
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
      video.onloadedmetadata = async () => {
        setVideoDuration(video.duration);
        if (video.duration > 40) {
          toast({
            title: "⏱️ Video muy largo",
            description: `El video dura ${Math.round(video.duration)}s. Máximo permitido: 40 segundos`,
            variant: "destructive"
          });
          URL.revokeObjectURL(video.src);
          return;
        }
        await processFile(file, 'video');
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
      await processFile(file, 'image');
    }
  };

  const processFile = async (file: File, type: 'image' | 'video') => {
    setIsUploading(true);
    setUploadProgress(10);

    try {
      // Mostrar preview local inmediatamente
      const reader = new FileReader();
      reader.onload = (e) => {
        setMediaPreview(e.target?.result as string);
        setUploadProgress(30);
      };
      reader.readAsDataURL(file);

      // Subir archivo al servidor
      setUploadProgress(50);
      const fileUrl = await uploadFileToServer(file);

      // Guardar referencia al archivo y URL
      setMediaFile(file);
      setMediaType(type);
      setUploadedFileUrl(fileUrl);
      setUploadProgress(100);
      setIsUploading(false);

      toast({
        title: "✅ Archivo cargado",
        description: `${type === 'image' ? 'Imagen' : 'Video'} subido correctamente`,
      });

      console.log("Archivo procesado exitosamente:", {
        file: file.name,
        type,
        url: fileUrl
      });

    } catch (error) {
      console.error("Error procesando archivo:", error);
      setIsUploading(false);
      setUploadProgress(0);
      setMediaFile(null);
      setMediaPreview(null);
      setMediaType(null);
      setUploadedFileUrl(null);

      toast({
        title: "❌ Error al subir archivo",
        description: error instanceof Error ? error.message : "No se pudo procesar el archivo",
        variant: "destructive"
      });
    }
  };

  const handleGallerySelect = (type?: 'image' | 'video') => {
    if (fileInputRef.current) {
      fileInputRef.current.removeAttribute('capture');
      // Configurar accept según el tipo solicitado
      if (type === 'image') {
        fileInputRef.current.setAttribute('accept', 'image/*');
      } else if (type === 'video') {
        fileInputRef.current.setAttribute('accept', 'video/*');
      } else {
        fileInputRef.current.setAttribute('accept', 'image/*,video/*');
      }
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
    setUploadedFileUrl(null);
    setIsPlaying(false);
    setVideoDuration(0);
    setUploadProgress(0);
    setIsUploading(false);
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
      case "informacion":
        return formValues.nombre?.trim() && formValues.categoria ? "complete" : "incomplete";
      case "tecnica":
        return formValues.instrucciones?.length >= 10 ? "complete" : "incomplete";
      case "multimedia":
        return "optional";
      case "resumen":
        return "optional";
      default:
        return "incomplete";
    }
  };

  const getCompletionPercentage = () => {
    const required = tabs.filter(tab => getTabStatus(tab.id) !== "optional").length;
    const completed = tabs.filter(tab => getTabStatus(tab.id) === "complete").length;
    return Math.round((completed / required) * 100);
  };

  const canSubmit = () => {
    const formValues = form.getValues();
    return formValues.nombre?.trim() && 
           formValues.categoria && 
           formValues.instrucciones?.length >= 10;
  };

  const handleFormSubmit = async (data: any) => {
    try {
      console.log("🚀 SUBMITTING EXERCISE DATA:", {
        formData: data,
        mediaFile: mediaFile?.name,
        mediaType,
        uploadedFileUrl,
        editingExercise: editingExercise?.id
      });

      // Preparar datos para enviar
      const submitData = {
        ...data,
        // Usar la URL subida o las URLs existentes
        videoUrl: mediaType === 'video' ? uploadedFileUrl : (editingExercise?.videoUrl || null),
        imagenUrl: mediaType === 'image' ? uploadedFileUrl : (editingExercise?.imagenUrl || null),
        // Limpiar URLs si se cambió el tipo de media
        ...(mediaType === 'video' && { imagenUrl: null }),
        ...(mediaType === 'image' && { videoUrl: null })
      };

      console.log("📤 FINAL SUBMIT DATA:", submitData);

      await onSubmit(submitData);

    } catch (error) {
      console.error("Error en handleFormSubmit:", error);
      toast({
        title: "❌ Error",
        description: "Error al guardar el ejercicio",
        variant: "destructive"
      });
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleClose = () => {
    resetModalState();
    onClose();
  };

  const getCurrentStep = () => {
    return tabs.findIndex(tab => tab.id === activeTab) + 1;
  };

  const getTotalSteps = () => {
    return tabs.length;
  };

  const renderInformacionTab = () => (
    <div className="space-y-8 p-1">
      {/* Header Section */}
      <div className="text-center space-y-4">
        <div className="relative inline-flex">
          <div className="w-20 h-20 bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-500 rounded-full flex items-center justify-center shadow-lg animate-pulse">
            <Target className="w-10 h-10 text-white drop-shadow-lg" />
          </div>
          <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-gradient-to-br from-orange-400 to-pink-500 rounded-full flex items-center justify-center shadow-lg">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">
            Información Básica del Ejercicio
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed max-w-md mx-auto">
            Define los parámetros principales de tu ejercicio
          </p>
        </div>
      </div>

      {/* Nombre del ejercicio */}
      <FormField
        control={form.control}
        name="nombre"
        render={({ field, fieldState }) => (
          <FormItem className="space-y-3">
            <FormLabel className="flex items-center gap-3 text-gray-900 font-medium">
              <div className="w-6 h-6 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                <Dumbbell className="w-3 h-3 text-white" />
              </div>
              Nombre del Ejercicio
            </FormLabel>
            <FormControl>
              <Input
                {...field}
                placeholder="Ej: Press de Banca con Mancuernas"
                className="h-14 text-base px-4 rounded-xl border-2 border-gray-200 focus:border-purple-500 bg-white shadow-sm transition-all duration-300"
              />
            </FormControl>
            {fieldState.error && <FormMessage className="text-red-500 text-sm" />}
          </FormItem>
        )}
      />

      {/* Categoría muscular */}
      <FormField
        control={form.control}
        name="categoria"
        render={({ field }) => (
          <FormItem className="space-y-3">
            <FormLabel className="flex items-center gap-3 text-gray-900 font-medium">
              <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                <Zap className="w-3 h-3 text-white" />
              </div>
              Grupo Muscular Principal
            </FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl>
                <SelectTrigger className="h-14 rounded-xl border-2 border-gray-200 focus:border-blue-500 bg-white shadow-sm text-base">
                  <SelectValue placeholder="Selecciona el grupo muscular" />
                </SelectTrigger>
              </FormControl>
              <SelectContent className="max-h-80 rounded-xl">
                {[
                  { value: "pecho", label: "Pecho" },
                  { value: "espalda", label: "Espalda" },
                  { value: "hombros", label: "Hombros" },
                  { value: "biceps", label: "Bíceps" },
                  { value: "triceps", label: "Tríceps" },
                  { value: "antebrazos", label: "Antebrazos" },
                  { value: "abdomen", label: "Abdomen" },
                  { value: "oblicuos", label: "Oblicuos" },
                  { value: "zona_lumbar", label: "Zona Lumbar" },
                  { value: "gluteos", label: "Glúteos" },
                  { value: "cuadriceps", label: "Cuádriceps" },
                  { value: "isquiotibiales", label: "Isquiotibiales" },
                  { value: "pantorrillas", label: "Pantorrillas" },
                  { value: "cardio", label: "Cardio" },
                  { value: "core", label: "Core" }
                ].map((category) => (
                  <SelectItem key={category.value} value={category.value} className="h-12">
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{category.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Tipo y Dificultad en grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          control={form.control}
          name="tipoEjercicio"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel className="flex items-center gap-3 text-gray-900 font-medium">
                <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                  <Activity className="w-3 h-3 text-white" />
                </div>
                Tipo de Ejercicio
              </FormLabel>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: "fuerza", label: "Fuerza", emoji: "💪" },
                  { value: "cardio", label: "Cardio", emoji: "❤️" },
                  { value: "flexibilidad", label: "Flexibilidad", emoji: "🤸" },
                  { value: "resistencia", label: "Resistencia", emoji: "⚡" }
                ].map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => field.onChange(type.value)}
                    className={`p-4 rounded-xl border-2 transition-all duration-300 ${
                      field.value === type.value
                        ? "bg-gradient-to-br from-green-500 to-emerald-500 text-white border-transparent shadow-lg scale-105"
                        : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:shadow-md"
                    }`}
                  >
                    <div className="text-center space-y-2">
                      <div className="text-2xl">{type.emoji}</div>
                      <div className="font-bold text-sm">{type.label}</div>
                    </div>
                  </button>
                ))}
              </div>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="nivelDificultad"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel className="flex items-center gap-3 text-gray-900 font-medium">
                <div className="w-6 h-6 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-3 h-3 text-white" />
                </div>
                Nivel de Dificultad
              </FormLabel>
              <div className="space-y-3">
                {[
                  { value: "principiante", label: "Principiante", emoji: "🌱", color: "from-green-500 to-emerald-500" },
                  { value: "intermedio", label: "Intermedio", emoji: "🔥", color: "from-orange-500 to-yellow-500" },
                  { value: "avanzado", label: "Avanzado", emoji: "⚡", color: "from-red-500 to-pink-500" }
                ].map((level) => (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() => field.onChange(level.value)}
                    className={`w-full p-3 rounded-xl border-2 transition-all duration-300 ${
                      field.value === level.value
                        ? `bg-gradient-to-r ${level.color} text-white border-transparent shadow-lg`
                        : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{level.emoji}</span>
                      <span className="font-bold">{level.label}</span>
                    </div>
                  </button>
                ))}
              </div>
            </FormItem>
          )}
        />
      </div>

      {/* Descripción opcional */}
      <FormField
        control={form.control}
        name="descripcion"
        render={({ field }) => (
          <FormItem className="space-y-3">
            <FormLabel className="flex items-center gap-3 text-gray-900 font-medium">
              <div className="w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
                <Info className="w-3 h-3 text-white" />
              </div>
              Descripción Breve
              <Badge variant="outline" className="text-xs">Opcional</Badge>
            </FormLabel>
            <FormControl>
              <Textarea
                {...field}
                value={field.value || ''}
                rows={4}
                placeholder="Descripción corta del ejercicio y sus beneficios principales..."
                className="text-base px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 bg-white shadow-sm resize-none"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  const renderTecnicaTab = () => (
    <div className="space-y-8 p-1">
      {/* Header Section */}
      <div className="text-center space-y-4">
        <div className="relative inline-flex">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500 via-cyan-500 to-teal-500 rounded-full flex items-center justify-center shadow-lg">
            <BookOpen className="w-10 h-10 text-white drop-shadow-lg" />
          </div>
          <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg">
            <FileText className="w-4 h-4 text-white" />
          </div>
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">
            Técnica de Ejecución
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed max-w-md mx-auto">
            Describe paso a paso cómo realizar el ejercicio correctamente
          </p>
        </div>
      </div>

      {/* Instrucciones detalladas */}
      <FormField
        control={form.control}
        name="instrucciones"
        render={({ field, fieldState }) => (
          <FormItem className="space-y-4">
            <FormLabel className="flex items-center gap-3 text-gray-900 font-medium">
              <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                <FileText className="w-3 h-3 text-white" />
              </div>
              Instrucciones Paso a Paso
              <Badge variant="destructive" className="text-xs">Requerido</Badge>
            </FormLabel>
            <FormControl>
              <div className="relative">
                <Textarea
                  {...field}
                  rows={12}
                  placeholder="Ejemplo de instrucciones profesionales:

1. POSICIÓN INICIAL:
   • Acuéstate en el banco con los pies firmes en el suelo
   • Agarra las mancuernas con un agarre firme
   • Mantén la espalda naturalmente arqueada

2. EJECUCIÓN:
   • Baja las mancuernas controladamente hacia el pecho
   • Mantén los codos a 45° del torso
   • Exhala al empujar hacia arriba

3. RESPIRACIÓN:
   • Inhala en la bajada
   • Exhala en la subida

4. ERRORES COMUNES:
   • No arquear excesivamente la espalda
   • Evitar rebotes en el pecho
   • No usar peso excesivo"
                  className="text-base px-6 py-4 rounded-xl border-2 border-gray-200 focus:border-blue-500 bg-white shadow-sm resize-none transition-all duration-300"
                />
                <div className="absolute bottom-4 right-4">
                  <div className={`text-xs font-bold px-3 py-2 rounded-lg shadow-md ${
                    (field.value?.length || 0) >= 10 
                      ? 'bg-green-500 text-white' 
                      : 'bg-red-500 text-white'
                  }`}>
                    {field.value?.length || 0}/10 mínimo
                  </div>
                </div>
              </div>
            </FormControl>
            {fieldState.error && <FormMessage className="text-red-500 text-sm" />}
          </FormItem>
        )}
      />

      {/* Tips de buenas prácticas */}
      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6 border border-blue-200">
        <h4 className="font-bold text-blue-900 mb-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
            <Award className="w-4 h-4 text-white" />
          </div>
          Consejos para Instrucciones Profesionales
        </h4>
        <div className="space-y-3">
          {[
            "📝 Utiliza numeración para los pasos principales",
            "🎯 Sé específico sobre posiciones y movimientos", 
            "⚠️ Incluye errores comunes y cómo evitarlos",
            "💨 Menciona el patrón de respiración correcto",
            "🔄 Describe tanto la fase concéntrica como excéntrica",
            "✅ Incluye consejos de seguridad importantes"
          ].map((tip, index) => (
            <div key={index} className="flex items-start gap-3">
              <span className="text-sm">{tip}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderMultimediaTab = () => (
    <div className="space-y-8 p-1">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Header Section */}
      <div className="text-center space-y-4">
        <div className="relative inline-flex">
          <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 via-green-500 to-emerald-500 rounded-full flex items-center justify-center shadow-lg">
            <Camera className="w-10 h-10 text-white drop-shadow-lg" />
          </div>
          <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-gradient-to-br from-pink-400 to-rose-500 rounded-full flex items-center justify-center shadow-lg">
            <Plus className="w-4 h-4 text-white" />
          </div>
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">
            Contenido Visual
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed max-w-md mx-auto">
            Agrega imágenes o videos para mostrar la técnica correcta
          </p>
        </div>
      </div>

      {!mediaPreview ? (
            <div className="space-y-8">
              {/* Área de visualización vacía */}
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center bg-gray-50">
                <div className="space-y-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-gray-400 to-gray-500 rounded-xl flex items-center justify-center mx-auto shadow-lg">
                    <Camera className="w-8 h-8 text-white" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-gray-900">Sin contenido multimedia</h3>
                    <p className="text-gray-600 text-sm">Usa los botones de abajo para agregar una imagen o video</p>
                  </div>
                </div>
              </div>

              {/* Botones separados para imagen y video */}
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.setAttribute('accept', 'image/*');
                      fileInputRef.current.click();
                    }
                  }}
                  className="p-6 rounded-xl border-2 border-blue-300 bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 transition-all duration-300 group hover:shadow-lg"
                >
                  <div className="space-y-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mx-auto shadow-md group-hover:scale-110 transition-transform">
                      <FileImage className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="font-bold text-blue-900 text-lg">Subir Imagen</h4>
                      <p className="text-blue-700 text-sm">JPG, PNG, WebP, GIF</p>
                      <p className="text-blue-600 text-xs">Hasta 50MB</p>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.setAttribute('accept', 'video/*');
                      fileInputRef.current.click();
                    }
                  }}
                  className="p-6 rounded-xl border-2 border-purple-300 bg-gradient-to-br from-purple-50 to-purple-100 hover:from-purple-100 hover:to-purple-200 transition-all duration-300 group hover:shadow-lg"
                >
                  <div className="space-y-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mx-auto shadow-md group-hover:scale-110 transition-transform">
                      <FileVideo className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="font-bold text-purple-900 text-lg">Subir Video</h4>
                      <p className="text-purple-700 text-sm">MP4, MOV, WebM, AVI</p>
                      <p className="text-purple-600 text-xs">Hasta 40 segundos</p>
                    </div>
                  </div>
                </button>
              </div>

          {/* Alerta importante sobre duración de videos */}
          <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-6 border-2 border-orange-300 shadow-lg">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                <AlertCircle className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-orange-900 text-lg mb-2">
                  ⚠️ IMPORTANTE: Duración de Videos
                </h4>
                <div className="bg-white/70 rounded-lg p-4 border border-orange-200">
                  <p className="text-orange-800 font-semibold text-base mb-2">
                    Los videos deben tener una duración máxima de 40 segundos
                  </p>
                  <p className="text-orange-700 text-sm">
                    Esta limitación garantiza una carga rápida y una mejor experiencia para los usuarios. 
                    Videos más largos serán rechazados automáticamente.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Progress bar durante subida */}
          {isUploading && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Subiendo archivo...</span>
                <span className="text-sm font-bold text-blue-600">{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="h-3 rounded-full" />
            </div>
          )}

          {/* Información adicional */}
          <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl p-6 border border-emerald-200">
            <h4 className="font-bold text-emerald-900 mb-4 flex items-center gap-3">
              <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                <Info className="w-4 h-4 text-white" />
              </div>
              Recomendaciones Adicionales
            </h4>
            <div className="space-y-3">
              {[
                { icon: "📦", text: "Tamaño máximo: 50MB por archivo" },
                { icon: "🎯", text: "Muestra claramente la técnica correcta" },
                { icon: "💡", text: "Buena iluminación y ángulo frontal" },
                { icon: "🔄", text: "Incluye posición inicial y final" },
                { icon: "📱", text: "Formato recomendado: MP4 para mejor compatibilidad" }
              ].map((tip, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="text-xl">{tip.icon}</span>
                  <span className="text-emerald-800 text-sm font-medium">{tip.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Vista previa del archivo */}
          <div className="relative bg-gradient-to-br from-gray-900 to-black rounded-xl overflow-hidden shadow-lg">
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
                  <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                    {isPlaying ? (
                      <Pause className="w-8 h-8" />
                    ) : (
                      <Play className="w-8 h-8 ml-1" />
                    )}
                  </div>
                </Button>
                {videoDuration > 0 && (
                  <div className="absolute bottom-4 right-4 bg-black/80 text-white px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-2">
                    <Clock className="w-4 h-4" />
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
              className="absolute top-4 right-4 rounded-full shadow-lg"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>

          {/* Información del archivo */}
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center shadow-md">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-green-900 text-lg">
                  {mediaType === 'image' ? 'Imagen' : 'Video'} cargado correctamente
                </h4>
                <p className="text-green-700 text-sm mt-1">
                  {mediaFile ? `${mediaFile.name} (${(mediaFile.size / 1024 / 1024).toFixed(1)} MB)` : 'Archivo existente'}
                </p>
                {uploadedFileUrl && (
                  <p className="text-green-600 text-xs mt-1">URL: {uploadedFileUrl}</p>
                )}
              </div>
            </div>
          </div>

          {/* Botones para cambiar archivo */}
          <div className="grid grid-cols-2 gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.setAttribute('accept', 'image/*');
                  fileInputRef.current.click();
                }
              }}
              disabled={isUploading}
              className="h-12 rounded-xl px-6 border-blue-300 text-blue-700 hover:bg-blue-50"
            >
              <FileImage className="w-4 h-4 mr-2" />
              Cambiar a Imagen
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.setAttribute('accept', 'video/*');
                  fileInputRef.current.click();
                }
              }}
              disabled={isUploading}
              className="h-12 rounded-xl px-6 border-purple-300 text-purple-700 hover:bg-purple-50"
            >
              <FileVideo className="w-4 h-4 mr-2" />
              Cambiar a Video
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  const renderResumenTab = () => {
    const formValues = form.getValues();

    return (
      <div className="space-y-8 p-1">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <div className="relative inline-flex">
            <div className="w-20 h-20 bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 rounded-full flex items-center justify-center shadow-lg">
              <CheckCircle className="w-10 h-10 text-white drop-shadow-lg" />
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center shadow-lg">
              <Eye className="w-4 h-4 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">
              Resumen del Ejercicio
            </h3>
            <p className="text-gray-600 text-sm leading-relaxed max-w-md mx-auto">
              Revisa todos los detalles antes de {editingExercise ? 'actualizar' : 'crear'} el ejercicio
            </p>
          </div>
        </div>

        {/* Resumen completo */}
        <div className="space-y-6">
          {/* Información básica */}
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                <Target className="w-4 h-4 text-white" />
              </div>
              Información Básica
            </h4>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Nombre:</span>
                <span className="font-medium">{formValues.nombre || 'Sin definir'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Categoría:</span>
                <Badge className="capitalize">{formValues.categoria || 'Sin definir'}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Tipo:</span>
                <Badge variant="outline" className="capitalize">{formValues.tipoEjercicio || 'Sin definir'}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Dificultad:</span>
                <Badge variant="secondary" className="capitalize">{formValues.nivelDificultad || 'Sin definir'}</Badge>
              </div>
              {formValues.descripcion && (
                <div className="pt-2 border-t border-gray-100">
                  <span className="text-gray-600 text-sm">Descripción:</span>
                  <p className="text-sm text-gray-800 mt-1">{formValues.descripcion}</p>
                </div>
              )}
            </div>
          </div>

          {/* Técnica */}
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-white" />
              </div>
              Técnica de Ejecución
            </h4>
            {formValues.instrucciones ? (
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-800 whitespace-pre-line leading-relaxed">
                  {formValues.instrucciones}
                </p>
              </div>
            ) : (
              <div className="text-center py-4 text-gray-500">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-orange-500" />
                <p className="text-sm">Instrucciones no definidas</p>
              </div>
            )}
          </div>

          {/* Multimedia */}
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                <Camera className="w-4 h-4 text-white" />
              </div>
              Contenido Visual
            </h4>
            {mediaPreview || uploadedFileUrl ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    mediaType === 'image' 
                      ? 'bg-blue-100 text-blue-600' 
                      : 'bg-purple-100 text-purple-600'
                  }`}>
                    {mediaType === 'image' ? <FileImage className="w-5 h-5" /> : <FileVideo className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="font-medium">
                      {mediaType === 'image' ? 'Imagen' : 'Video'} de demostración
                    </p>
                    <p className="text-sm text-gray-600">
                      {mediaFile ? `${mediaFile.name} (${(mediaFile.size / 1024 / 1024).toFixed(1)} MB)` : 'Archivo existente'}
                    </p>
                    {uploadedFileUrl && (
                      <p className="text-xs text-gray-500">Subido correctamente</p>
                    )}
                  </div>
                </div>
                <div className="w-full h-32 bg-gray-100 rounded-lg overflow-hidden">
                  {mediaType === 'image' ? (
                    <img src={mediaPreview} alt="Vista previa" className="w-full h-full object-cover" />
                  ) : (
                    <video src={mediaPreview} className="w-full h-full object-cover" />
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-gray-500">
                <Camera className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm">Sin contenido multimedia</p>
              </div>
            )}
          </div>

          {/* Estado del ejercicio */}
          <div className={`rounded-xl p-6 border-2 ${
            canSubmit() 
              ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200' 
              : 'bg-gradient-to-br from-orange-50 to-yellow-50 border-orange-200'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                canSubmit() ? 'bg-green-500' : 'bg-orange-500'
              }`}>
                {canSubmit() ? (
                  <CheckCircle className="w-6 h-6 text-white" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-white" />
                )}
              </div>
              <div className="flex-1">
                <h4 className={`font-bold text-lg ${
                  canSubmit() ? 'text-green-900' : 'text-orange-900'
                }`}>
                  {canSubmit() ? 'Ejercicio listo para crear' : 'Información incompleta'}
                </h4>
                <p className={`text-sm ${
                  canSubmit() ? 'text-green-700' : 'text-orange-700'
                }`}>
                  {canSubmit() 
                    ? 'Todos los campos requeridos están completos'
                    : 'Completa los campos requeridos en las pestañas anteriores'
                  }
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) handleClose();
      onOpenChange(isOpen);
    }}>
      <DialogContent className="w-screen h-screen max-w-none max-h-none m-0 p-0 rounded-none border-0 bg-gradient-to-br from-slate-50 to-blue-50 overflow-hidden flex flex-col">
        {/* Header profesional */}
        <DialogHeader className="flex-shrink-0 bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-600 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-white/10 to-transparent rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-cyan-300/20 to-transparent rounded-full blur-2xl"></div>

          <div className="relative z-10 px-4 py-6">
            {/* Header principal */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <button
                  onClick={handleClose}
                  className="w-10 h-10 bg-white/15 hover:bg-white/25 rounded-xl flex items-center justify-center transition-all duration-300 hover:scale-110 backdrop-blur-sm"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
                <div className="flex-1 min-w-0">
                  <DialogTitle className="text-xl font-bold text-white truncate">
                    {editingExercise ? "Actualizar Ejercicio" : "Crear Nuevo Ejercicio"}
                  </DialogTitle>
                  <p className="text-white/80 text-sm mt-1 truncate">
                    Paso {getCurrentStep()} de {getTotalSteps()} - {tabs.find(tab => tab.id === activeTab)?.description}
                  </p>
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-white/90 text-sm font-medium">
                  Progreso
                </span>
                <span className="text-white font-bold text-sm">
                  {Math.round((getCurrentStep() / getTotalSteps()) * 100)}%
                </span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-2 backdrop-blur-sm">
                <div 
                  className="bg-gradient-to-r from-green-400 to-emerald-500 h-2 rounded-full transition-all duration-700 ease-out shadow-lg"
                  style={{ width: `${(getCurrentStep() / getTotalSteps()) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  {/* Tab Navigation */}
                  <TabsList className="grid grid-cols-4 gap-2 p-1 h-auto bg-white/90 backdrop-blur-sm rounded-xl mb-6 shadow-lg border border-white/50">
                    {tabs.map((tab, index) => {
                      const status = getTabStatus(tab.id);
                      const IconComponent = tab.icon;
                      const isActive = activeTab === tab.id;
                      const isCompleted = getCurrentStep() > index + 1;

                      return (
                        <TabsTrigger
                          key={tab.id}
                          value={tab.id}
                          className={`relative min-h-[60px] rounded-lg transition-all duration-300 shadow-sm border-0 ${
                            isActive 
                              ? `bg-gradient-to-br ${tab.color} text-white shadow-lg scale-105` 
                              : isCompleted
                                ? 'bg-green-100 hover:bg-green-200 text-green-800 shadow-sm'
                                : 'bg-white hover:bg-gray-50 text-gray-700 shadow-sm hover:shadow-md'
                          }`}
                        >
                          <div className="flex flex-col items-center gap-1.5 p-2">
                            <div className="relative">
                              <div className={`w-6 h-6 rounded-lg flex items-center justify-center shadow-md ${
                                isActive ? 'bg-white/20' : 
                                isCompleted ? 'bg-green-500' :
                                `bg-gradient-to-br ${tab.color}`
                              }`}>
                                {isCompleted ? (
                                  <CheckCircle className="w-4 h-4 text-white" />
                                ) : (
                                  <IconComponent className={`w-3.5 h-3.5 ${
                                    isActive ? 'text-white' : 'text-white'
                                  }`} />
                                )}
                              </div>
                              {status === "complete" && !isActive && !isCompleted && (
                                <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-green-500 rounded-full flex items-center justify-center shadow-md">
                                  <CheckCircle className="w-2 h-2 text-white" />
                                </div>
                              )}
                            </div>
                            <div className="text-center">
                              <div className="text-xs font-bold leading-tight">
                                {tab.label}
                              </div>
                            </div>
                          </div>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>

                  {/* Tab Content */}
                  <div className="min-h-[500px]">
                    <TabsContent value="informacion" className="mt-0">
                      {renderInformacionTab()}
                    </TabsContent>

                    <TabsContent value="tecnica" className="mt-0">
                      {renderTecnicaTab()}
                    </TabsContent>

                    <TabsContent value="multimedia" className="mt-0">
                      {renderMultimediaTab()}
                    </TabsContent>

                    <TabsContent value="resumen" className="mt-0">
                      {renderResumenTab()}
                    </TabsContent>
                  </div>
                </Tabs>
              </form>
            </Form>
          </div>
        </div>

        {/* Footer con navegación */}
        <div className="flex-shrink-0 bg-white/90 backdrop-blur-sm border-t border-gray-200/50 p-4">
          <div className="flex justify-between items-center gap-4">
            {/* Botón Anterior */}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const currentIndex = tabs.findIndex(tab => tab.id === activeTab);
                if (currentIndex > 0) {
                  setActiveTab(tabs[currentIndex - 1].id);
                }
              }}
              disabled={getCurrentStep() === 1}
              className="flex-1 h-12 rounded-xl"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Anterior
            </Button>

            {/* Botón Siguiente/Crear */}
            {getCurrentStep() < getTotalSteps() ? (
              <Button
                type="button"
                onClick={() => {
                  const currentIndex = tabs.findIndex(tab => tab.id === activeTab);
                  if (currentIndex < tabs.length - 1) {
                    setActiveTab(tabs[currentIndex + 1].id);
                  }
                }}
                className="flex-1 h-12 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 rounded-xl"
              >
                Siguiente
                <ArrowLeft className="w-4 h-4 ml-2 rotate-180" />
              </Button>
            ) : (
              <Button
                type="submit"
                onClick={form.handleSubmit(handleFormSubmit)}
                disabled={isPending || !canSubmit() || isUploading}
                className="flex-1 h-12 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-xl disabled:opacity-50"
              >
                {isPending || isUploading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    {isUploading ? 'Subiendo...' : (editingExercise ? 'Actualizando...' : 'Creando...')}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    {editingExercise ? 'Actualizar Ejercicio' : 'Crear Ejercicio'}
                  </div>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}