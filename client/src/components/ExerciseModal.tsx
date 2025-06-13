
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
  Dumbbell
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
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const tabs = [
    { 
      id: "basico", 
      label: "Información Básica", 
      shortLabel: "Básico",
      icon: Target, 
      description: "Datos esenciales del ejercicio",
      color: "from-blue-500 to-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200"
    },
    { 
      id: "detalles", 
      label: "Instrucciones", 
      shortLabel: "Técnica",
      icon: BookOpen, 
      description: "Guía paso a paso",
      color: "from-purple-500 to-purple-600",
      bgColor: "bg-purple-50",
      borderColor: "border-purple-200"
    },
    { 
      id: "multimedia", 
      label: "Multimedia", 
      shortLabel: "Media",
      icon: Camera, 
      description: "Imágenes y videos",
      color: "from-green-500 to-green-600",
      bgColor: "bg-green-50",
      borderColor: "border-green-200"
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
    setIsUploading(true);
    setUploadProgress(0);
    
    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 100);

    setMediaFile(file);
    setMediaType(type);

    const reader = new FileReader();
    reader.onload = (e) => {
      setMediaPreview(e.target?.result as string);
      setUploadProgress(100);
      setIsUploading(false);
      clearInterval(progressInterval);
      
      toast({
        title: "✅ Archivo cargado",
        description: `${type === 'image' ? 'Imagen' : 'Video'} listo para guardar`,
      });
    };
    reader.onerror = () => {
      setIsUploading(false);
      setUploadProgress(0);
      clearInterval(progressInterval);
      toast({
        title: "❌ Error al cargar archivo",
        description: "No se pudo procesar el archivo seleccionado",
        variant: "destructive"
      });
    };
    reader.readAsDataURL(file);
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
    <div className="space-y-4 sm:space-y-8 px-1">
      {/* Hero Section optimizado para móvil */}
      <div className="text-center space-y-3 sm:space-y-4 py-4 sm:py-6">
        <div className="relative inline-flex">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-2xl sm:rounded-3xl flex items-center justify-center shadow-2xl">
            <Dumbbell className="w-8 h-8 sm:w-10 sm:h-10 text-white drop-shadow-lg" />
          </div>
          <div className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
            <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
          </div>
        </div>
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
            {editingExercise ? "Actualizar Ejercicio" : "Nuevo Ejercicio"}
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed max-w-sm mx-auto px-4 sm:px-0">
            Completa la información básica para crear un ejercicio profesional
          </p>
        </div>
      </div>

      {/* Nombre del ejercicio optimizado para móvil */}
      <FormField
        control={form.control}
        name="nombre"
        render={({ field, fieldState }) => (
          <FormItem className="space-y-3 sm:space-y-4">
            <FormLabel className="text-base sm:text-lg font-bold text-gray-800 flex items-center gap-2 sm:gap-3 flex-wrap">
              <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg sm:rounded-xl flex items-center justify-center shadow-lg">
                <Target className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
              </div>
              <span>Nombre del ejercicio</span>
              <Badge variant="destructive" className="text-xs">Requerido</Badge>
            </FormLabel>
            <FormControl>
              <div className="relative group">
                <Input
                  {...field}
                  placeholder="Ej: Press de Banca con Mancuernas"
                  className="h-12 sm:h-16 text-base sm:text-lg px-4 sm:px-6 rounded-xl sm:rounded-2xl border-2 sm:border-3 border-gray-200 focus:border-blue-500 bg-white shadow-lg transition-all duration-300 group-hover:shadow-xl touch-manipulation"
                />
                {field.value?.trim() && (
                  <div className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
                      <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 rounded-xl sm:rounded-2xl bg-gradient-to-r from-blue-500/5 to-purple-500/5 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
              </div>
            </FormControl>
            {fieldState.error && <FormMessage className="text-red-500 text-sm ml-2" />}
          </FormItem>
        )}
      />

      {/* Categoría muscular */}
      <FormField
        control={form.control}
        name="categoria"
        render={({ field }) => (
          <FormItem className="space-y-4">
            <FormLabel className="text-lg font-bold text-gray-800 flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Zap className="w-4 h-4 text-white" />
              </div>
              Grupo muscular
              <Badge variant="destructive" className="text-xs">Requerido</Badge>
            </FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl>
                <SelectTrigger className="h-16 rounded-2xl border-3 border-gray-200 focus:border-purple-500 bg-white shadow-lg text-lg hover:shadow-xl transition-all duration-300">
                  <SelectValue placeholder="Selecciona el grupo muscular principal" />
                </SelectTrigger>
              </FormControl>
              <SelectContent className="max-h-80 rounded-2xl border-3 shadow-2xl bg-white">
                <div className="p-3 space-y-2">
                  {[
                    { value: "pecho", label: "Pecho", emoji: "💪", desc: "Pectorales mayor y menor" },
                    { value: "espalda", label: "Espalda", emoji: "🔄", desc: "Dorsales, romboides, trapecio" },
                    { value: "hombros", label: "Hombros", emoji: "🤲", desc: "Deltoides anterior, medio, posterior" },
                    { value: "biceps", label: "Bíceps", emoji: "💪", desc: "Bíceps braquial" },
                    { value: "triceps", label: "Tríceps", emoji: "🤜", desc: "Tríceps braquial" },
                    { value: "antebrazos", label: "Antebrazos", emoji: "🦾", desc: "Flexores y extensores" },
                    { value: "abdomen", label: "Abdomen", emoji: "⚡", desc: "Recto abdominal" },
                    { value: "oblicuos", label: "Oblicuos", emoji: "↗️", desc: "Oblicuos internos y externos" },
                    { value: "zona_lumbar", label: "Zona lumbar", emoji: "🔙", desc: "Erectores espinales" },
                    { value: "gluteos", label: "Glúteos", emoji: "🍑", desc: "Glúteo mayor, medio, menor" },
                    { value: "cuadriceps", label: "Cuádriceps", emoji: "🦵", desc: "Vasto lateral, medial, intermedio" },
                    { value: "isquiotibiales", label: "Isquiotibiales", emoji: "🔗", desc: "Bíceps femoral, semitendinoso" },
                    { value: "pantorrillas", label: "Pantorrillas", emoji: "🦵", desc: "Gastrocnemio y sóleo" },
                    { value: "cardio", label: "Cardio", emoji: "❤️", desc: "Ejercicio cardiovascular" },
                    { value: "core", label: "Core", emoji: "⚡", desc: "Músculos estabilizadores" }
                  ].map((category) => (
                    <SelectItem 
                      key={category.value} 
                      value={category.value}
                      className="h-16 rounded-xl hover:bg-gradient-to-r hover:from-purple-50 hover:to-blue-50 cursor-pointer transition-all duration-300 border border-transparent hover:border-purple-200"
                    >
                      <div className="flex items-center gap-4 p-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-purple-100 to-blue-100 rounded-xl flex items-center justify-center">
                          <span className="text-xl">{category.emoji}</span>
                        </div>
                        <div className="flex-1">
                          <div className="font-bold text-gray-900">{category.label}</div>
                          <div className="text-xs text-gray-500 leading-tight">{category.desc}</div>
                        </div>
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

      {/* Tipo y Dificultad en grid */}
      <div className="grid grid-cols-1 gap-6">
        <FormField
          control={form.control}
          name="tipoEjercicio"
          render={({ field }) => (
            <FormItem className="space-y-4">
              <FormLabel className="text-lg font-bold text-gray-800 flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Activity className="w-4 h-4 text-white" />
                </div>
                Tipo de ejercicio
              </FormLabel>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: "fuerza", label: "Fuerza", emoji: "💪", desc: "Desarrollo muscular", color: "from-red-500 to-pink-600" },
                  { value: "cardio", label: "Cardio", emoji: "❤️", desc: "Resistencia cardiovascular", color: "from-orange-500 to-red-600" },
                  { value: "flexibilidad", label: "Flexibilidad", emoji: "🤸", desc: "Movilidad y estiramiento", color: "from-green-500 to-emerald-600" },
                  { value: "resistencia", label: "Resistencia", emoji: "⚡", desc: "Resistencia muscular", color: "from-blue-500 to-cyan-600" }
                ].map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => field.onChange(type.value)}
                    className={`p-4 rounded-2xl border-3 transition-all duration-300 ${
                      field.value === type.value
                        ? `bg-gradient-to-br ${type.color} text-white border-transparent shadow-xl scale-105`
                        : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:shadow-lg"
                    }`}
                  >
                    <div className="text-center space-y-2">
                      <div className={`text-2xl ${field.value === type.value ? 'filter drop-shadow-lg' : ''}`}>
                        {type.emoji}
                      </div>
                      <div className="font-bold text-sm">{type.label}</div>
                      <div className={`text-xs ${field.value === type.value ? 'text-white/80' : 'text-gray-500'}`}>
                        {type.desc}
                      </div>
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
            <FormItem className="space-y-4">
              <FormLabel className="text-lg font-bold text-gray-800 flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
                  <TrendingUp className="w-4 h-4 text-white" />
                </div>
                Nivel de dificultad
              </FormLabel>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: "principiante", label: "Principiante", emoji: "🌱", desc: "Fácil", color: "from-green-500 to-emerald-600" },
                  { value: "intermedio", label: "Intermedio", emoji: "🔥", desc: "Moderado", color: "from-amber-500 to-orange-600" },
                  { value: "avanzado", label: "Avanzado", emoji: "⚡", desc: "Difícil", color: "from-red-500 to-rose-600" }
                ].map((level) => (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() => field.onChange(level.value)}
                    className={`p-4 rounded-2xl border-3 transition-all duration-300 ${
                      field.value === level.value
                        ? `bg-gradient-to-br ${level.color} text-white border-transparent shadow-xl scale-105`
                        : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:shadow-lg"
                    }`}
                  >
                    <div className="text-center space-y-2">
                      <div className={`text-xl ${field.value === level.value ? 'filter drop-shadow-lg' : ''}`}>
                        {level.emoji}
                      </div>
                      <div className="font-bold text-xs">{level.label}</div>
                      <div className={`text-xs ${field.value === level.value ? 'text-white/80' : 'text-gray-500'}`}>
                        {level.desc}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </FormItem>
          )}
        />
      </div>
    </div>
  );

  const renderDetailsTab = () => (
    <div className="space-y-8 px-1">
      {/* Hero Section */}
      <div className="text-center space-y-4 py-6">
        <div className="relative inline-flex">
          <div className="w-20 h-20 bg-gradient-to-br from-purple-500 via-indigo-500 to-blue-500 rounded-3xl flex items-center justify-center shadow-2xl">
            <BookOpen className="w-10 h-10 text-white drop-shadow-lg" />
          </div>
          <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg">
            <FileText className="w-4 h-4 text-white" />
          </div>
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Técnica de Ejecución</h3>
          <p className="text-gray-600 text-sm leading-relaxed max-w-sm mx-auto">
            Describe paso a paso cómo realizar el ejercicio correctamente
          </p>
        </div>
      </div>

      {/* Instrucciones */}
      <FormField
        control={form.control}
        name="instrucciones"
        render={({ field, fieldState }) => (
          <FormItem className="space-y-4">
            <FormLabel className="text-lg font-bold text-gray-800 flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <FileText className="w-4 h-4 text-white" />
              </div>
              Instrucciones paso a paso
              <Badge variant="destructive" className="text-xs">Requerido</Badge>
            </FormLabel>
            <FormControl>
              <div className="relative group">
                <Textarea
                  {...field}
                  rows={10}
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
                  className="text-base px-6 py-6 rounded-2xl border-3 border-gray-200 focus:border-purple-500 bg-white shadow-lg resize-none transition-all duration-300 group-hover:shadow-xl"
                />
                <div className="absolute bottom-4 right-4">
                  <div className={`text-xs font-bold px-3 py-2 rounded-xl shadow-lg ${
                    (field.value?.length || 0) >= 10 
                      ? 'bg-green-500 text-white' 
                      : 'bg-red-500 text-white'
                  }`}>
                    {field.value?.length || 0}/10 mínimo
                  </div>
                </div>
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-500/5 to-blue-500/5 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
              </div>
            </FormControl>
            {fieldState.error && <FormMessage className="text-red-500 text-sm ml-2" />}
          </FormItem>
        )}
      />

      {/* Descripción adicional */}
      <FormField
        control={form.control}
        name="descripcion"
        render={({ field }) => (
          <FormItem className="space-y-4">
            <FormLabel className="text-lg font-bold text-gray-800 flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                <Info className="w-4 h-4 text-white" />
              </div>
              Información adicional
              <Badge variant="outline" className="text-xs">Opcional</Badge>
            </FormLabel>
            <FormControl>
              <div className="relative group">
                <Textarea
                  {...field}
                  value={field.value || ''}
                  rows={6}
                  placeholder="Información adicional:
• Músculos principales trabajados
• Beneficios específicos del ejercicio  
• Variaciones disponibles
• Consejos para maximizar resultados
• Equipamiento alternativo
• Progresiones recomendadas"
                  className="text-base px-6 py-6 rounded-2xl border-3 border-gray-200 focus:border-blue-500 bg-white shadow-lg resize-none transition-all duration-300 group-hover:shadow-xl"
                />
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-500/5 to-purple-500/5 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  const renderMultimediaTab = () => (
    <div className="space-y-8 px-1">
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Hero Section */}
      <div className="text-center space-y-4 py-6">
        <div className="relative inline-flex">
          <div className="w-20 h-20 bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 rounded-3xl flex items-center justify-center shadow-2xl">
            <Camera className="w-10 h-10 text-white drop-shadow-lg" />
          </div>
          <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-pink-400 to-rose-500 rounded-full flex items-center justify-center shadow-lg">
            <Plus className="w-4 h-4 text-white" />
          </div>
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Contenido Visual</h3>
          <p className="text-gray-600 text-sm leading-relaxed max-w-sm mx-auto">
            Agrega imágenes o videos para mostrar la técnica correcta
          </p>
        </div>
      </div>

      {!mediaPreview ? (
        <div className="space-y-8">
          {/* Opciones de subida */}
          <div className="grid grid-cols-1 gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleGallerySelect('image')}
              className="h-24 flex-col space-y-3 border-3 border-dashed border-blue-300 hover:border-blue-500 hover:bg-blue-50 bg-white shadow-xl rounded-2xl transition-all duration-300 hover:scale-105 hover:shadow-2xl"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                <FileImage className="w-6 h-6 text-white" />
              </div>
              <div className="text-center">
                <div className="font-bold text-gray-900 text-base">Seleccionar Imagen</div>
                <div className="text-xs text-gray-500 mt-1">JPG, PNG hasta 50MB</div>
              </div>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => handleGallerySelect('video')}
              className="h-24 flex-col space-y-3 border-3 border-dashed border-purple-300 hover:border-purple-500 hover:bg-purple-50 bg-white shadow-xl rounded-2xl transition-all duration-300 hover:scale-105 hover:shadow-2xl"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg">
                <FileVideo className="w-6 h-6 text-white" />
              </div>
              <div className="text-center">
                <div className="font-bold text-gray-900 text-base">Seleccionar Video</div>
                <div className="text-xs text-gray-500 mt-1">MP4, MOV hasta 45 segundos</div>
              </div>
            </Button>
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

          {/* Información */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border-2 border-blue-200 shadow-lg">
            <h4 className="font-bold text-blue-900 mb-4 flex items-center gap-3 text-lg">
              <div className="w-8 h-8 bg-blue-500 rounded-xl flex items-center justify-center">
                <Info className="w-4 h-4 text-white" />
              </div>
              Recomendaciones
            </h4>
            <div className="space-y-3">
              {[
                { icon: "⏱️", text: "Videos: máximo 45 segundos de duración" },
                { icon: "📦", text: "Tamaño máximo: 50MB por archivo" },
                { icon: "🎯", text: "Muestra claramente la técnica correcta" },
                { icon: "💡", text: "Buena iluminación y ángulo frontal" },
                { icon: "🔄", text: "Incluye posición inicial y final" }
              ].map((tip, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="text-xl">{tip.icon}</span>
                  <span className="text-blue-800 text-sm font-medium">{tip.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Vista previa del archivo */}
          <div className="relative bg-gradient-to-br from-gray-900 to-black rounded-2xl overflow-hidden shadow-2xl">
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
                  className="absolute inset-0 bg-black/20 hover:bg-black/30 text-white transition-all duration-300"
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
                  <div className="absolute bottom-4 right-4 bg-black/80 text-white px-3 py-2 rounded-xl text-sm font-bold flex items-center gap-2">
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
              className="absolute top-4 right-4 rounded-full shadow-xl hover:scale-110 transition-transform duration-200"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>

          {/* Información del archivo */}
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border-2 border-green-200 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-500 rounded-2xl flex items-center justify-center shadow-lg">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-green-900 text-lg">
                  {mediaType === 'image' ? 'Imagen' : 'Video'} cargado correctamente
                </h4>
                <p className="text-green-700 text-sm mt-1">
                  {mediaFile ? `${mediaFile.name} (${(mediaFile.size / 1024 / 1024).toFixed(1)} MB)` : 'Archivo existente'}
                </p>
                <p className="text-green-600 text-xs mt-2">
                  ✅ Listo para guardar con el ejercicio
                </p>
              </div>
            </div>
          </div>

          {/* Botón para cambiar archivo */}
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleGallerySelect('image')}
              className="flex-1 h-12 rounded-xl border-2 hover:shadow-lg transition-all duration-300"
            >
              <FileImage className="w-4 h-4 mr-2" />
              Cambiar por Imagen
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleGallerySelect('video')}
              className="flex-1 h-12 rounded-xl border-2 hover:shadow-lg transition-all duration-300"
            >
              <FileVideo className="w-4 h-4 mr-2" />
              Cambiar por Video
            </Button>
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
      <DialogContent className="w-screen h-screen max-w-none max-h-none m-0 p-0 rounded-none border-0 bg-gradient-to-br from-slate-50 to-blue-50 overflow-hidden flex flex-col">
        {/* Header profesional con gradiente optimizado para móvil */}
        <DialogHeader className="flex-shrink-0 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white relative overflow-hidden safe-area-top">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20"></div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-white/10 to-transparent rounded-full blur-2xl transform translate-x-8 -translate-y-8"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-cyan-400/15 to-transparent rounded-full blur-xl transform -translate-x-6 translate-y-6"></div>
          
          <div className="relative z-10 p-4 sm:p-6 pb-6">
            {/* Header móvil optimizado */}
            <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
              {/* Fila superior: botón cerrar y título */}
              <div className="flex items-center justify-between w-full sm:flex-1">
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleClose}
                    className="w-10 h-10 bg-white/15 hover:bg-white/25 rounded-xl flex items-center justify-center transition-all duration-300 hover:scale-110 touch-manipulation"
                  >
                    <ArrowLeft className="w-5 h-5 text-white" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <DialogTitle className="text-lg sm:text-xl font-bold truncate">
                      {editingExercise ? "Editar Ejercicio" : "Crear Ejercicio"}
                    </DialogTitle>
                    <p className="text-white/80 text-xs sm:text-sm mt-1 truncate">
                      {editingExercise ? "Actualiza la información" : "Diseña un nuevo ejercicio"}
                    </p>
                  </div>
                </div>
                
                {/* Botón crear solo en desktop */}
                <div className="hidden sm:block">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(handleFormSubmit)}
                    disabled={isPending || !canSubmit()}
                    className="h-10 px-6 bg-white/20 hover:bg-white/30 disabled:bg-white/10 text-white rounded-xl font-bold transition-all duration-300 disabled:opacity-50 hover:scale-105 shadow-lg"
                  >
                    {isPending ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        Guardando...
                      </div>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        {editingExercise ? "Actualizar" : "Crear"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
              
              {/* Botón crear en móvil - fila separada */}
              <div className="block sm:hidden w-full">
                <Button
                  type="submit"
                  onClick={form.handleSubmit(handleFormSubmit)}
                  disabled={isPending || !canSubmit()}
                  className="w-full h-12 bg-white/20 hover:bg-white/30 disabled:bg-white/10 text-white rounded-xl font-bold transition-all duration-300 disabled:opacity-50 shadow-lg touch-manipulation"
                >
                  {isPending ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Guardando...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      <Save className="w-5 h-5" />
                      <span>{editingExercise ? "Actualizar Ejercicio" : "Crear Ejercicio"}</span>
                    </div>
                  )}
                </Button>
              </div>
            </div>

            {/* Progress bar profesional */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-white/90 text-sm font-medium">
                  Progreso del ejercicio
                </span>
                <span className="text-white font-bold">
                  {getCompletionPercentage()}%
                </span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-green-400 to-emerald-500 h-2 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${getCompletionPercentage()}%` }}
                />
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="flex-1 overflow-y-auto mobile-scroll">
          <div className="p-3 sm:p-4 pb-safe">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 sm:space-y-6">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  {/* Tab Navigation Profesional optimizado para móvil */}
                  <TabsList className="grid grid-cols-3 gap-1 sm:gap-2 p-1 sm:p-2 h-auto bg-white/70 backdrop-blur-sm rounded-xl sm:rounded-2xl mb-4 sm:mb-8 shadow-lg border border-white/50">
                    {tabs.map((tab) => {
                      const status = getTabStatus(tab.id);
                      const IconComponent = tab.icon;
                      const isActive = activeTab === tab.id;

                      return (
                        <TabsTrigger
                          key={tab.id}
                          value={tab.id}
                          className={`relative min-h-[70px] sm:min-h-[80px] rounded-lg sm:rounded-xl transition-all duration-300 shadow-sm touch-manipulation ${
                            isActive 
                              ? `bg-gradient-to-br ${tab.color} text-white shadow-xl transform scale-105` 
                              : 'bg-white hover:bg-gray-50 text-gray-700 shadow-sm hover:shadow-md'
                          }`}
                        >
                          <div className="flex flex-col items-center gap-1 sm:gap-2 p-2 sm:p-3">
                            <div className="relative">
                              <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl flex items-center justify-center shadow-lg ${
                                isActive ? 'bg-white/20' : `bg-gradient-to-br ${tab.color}`
                              }`}>
                                <IconComponent className={`w-3 h-3 sm:w-4 sm:h-4 ${
                                  isActive ? 'text-white' : 'text-white'
                                }`} />
                              </div>
                              {status === "complete" && (
                                <div className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 w-4 h-4 sm:w-5 sm:h-5 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
                                  <CheckCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                                </div>
                              )}
                              {status === "incomplete" && !isActive && (
                                <div className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 w-4 h-4 sm:w-5 sm:h-5 bg-amber-500 rounded-full flex items-center justify-center shadow-lg">
                                  <AlertCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                                </div>
                              )}
                            </div>
                            <div className="text-center">
                              <div className="text-xs font-bold leading-tight">
                                {tab.shortLabel}
                              </div>
                              <div className={`text-xs mt-0.5 sm:mt-1 leading-tight hidden sm:block ${
                                isActive ? 'text-white/80' : 'text-gray-500'
                              }`}>
                                {tab.description}
                              </div>
                            </div>
                          </div>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>

                  {/* Tab Content */}
                  <div className="min-h-[400px] sm:min-h-[500px]">
                    <TabsContent value="basico" className="mt-0 space-y-4 sm:space-y-6">
                      {renderBasicTab()}
                    </TabsContent>

                    <TabsContent value="detalles" className="mt-0 space-y-4 sm:space-y-6">
                      {renderDetailsTab()}
                    </TabsContent>

                    <TabsContent value="multimedia" className="mt-0 space-y-4 sm:space-y-6">
                      {renderMultimediaTab()}
                    </TabsContent>
                  </div>
                </Tabs>
              </form>
            </Form>
          </div>
        </div>

        {/* Footer con estadísticas optimizado para móvil */}
        <div className="flex-shrink-0 bg-white/80 backdrop-blur-sm border-t border-gray-200/50 p-3 sm:p-4 safe-area-bottom">
          <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-3 sm:mb-4">
            {tabs.map((tab, index) => {
              const status = getTabStatus(tab.id);
              const IconComponent = tab.icon;
              return (
                <div
                  key={tab.id}
                  className={`text-center p-2 sm:p-3 rounded-lg sm:rounded-xl ${tab.bgColor} ${tab.borderColor} border-2`}
                >
                  <div className={`w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br ${tab.color} rounded-md sm:rounded-lg flex items-center justify-center mx-auto mb-1 sm:mb-2 shadow-md`}>
                    <IconComponent className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                  </div>
                  <div className="text-xs font-bold text-gray-800 leading-tight">{tab.shortLabel}</div>
                  <div className={`text-xs mt-0.5 sm:mt-1 leading-tight ${
                    status === "complete" ? "text-green-600" : 
                    status === "incomplete" ? "text-amber-600" : "text-gray-500"
                  }`}>
                    {status === "complete" ? "✓" : 
                     status === "incomplete" ? "!" : "○"}
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="text-center">
            <p className="text-xs text-gray-600 mb-2 leading-tight">
              {tabs.filter(tab => getTabStatus(tab.id) === "complete").length} de {tabs.filter(tab => getTabStatus(tab.id) !== "optional").length} secciones completadas
            </p>
            {canSubmit() ? (
              <div className="flex items-center justify-center gap-2 text-green-600">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm font-bold">Listo para crear</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 text-amber-600">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm font-bold">Campos pendientes</span>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
