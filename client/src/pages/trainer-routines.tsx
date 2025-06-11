{/* Área de carga de archivos */}
                    <div className="space-y-4">
                      <div className="relative">
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleFileSelect}
                          accept="image/jpeg,image/jpg,image/png,image/webp,image/gif,video/mp4,video/mov,video/avi,video/webm,video/3gp"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          style={{ zIndex: 10 }}
                        />

                        <div 
                          onClick={() => fileInputRef.current?.click()}
                          className={`
                            relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200
                            ${isDragging 
                              ? 'border-purple-400 bg-purple-50 scale-105' 
                              : 'border-gray-300 hover:border-purple-400 hover:bg-purple-50'
                            }
                          `}
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                        >
                          <div className="space-y-4">
                            <div className="mx-auto w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center">
                              <Eye className="w-8 h-8 text-purple-600" />
                            </div>

                            <div>
                              <h3 className="text-xl font-semibold text-gray-900 mb-2">Subir archivo</h3>
                              <p className="text-gray-600 mb-1">Solo 1 video (máx. 1 min) o 1 imagen</p>
                              <p className="text-sm text-gray-500">Formatos: MP4, MOV, JPG, PNG, WebP</p>
                            </div>

                            {uploadedFile && (
                              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                                <div className="flex items-center space-x-3">
                                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                    <Check className="w-4 h-4 text-green-600" />
                                  </div>
                                  <div className="flex-1 text-left">
                                    <p className="text-sm font-medium text-green-800">
                                      Archivo subido: {uploadedFile.name}
                                    </p>
                                    <p className="text-xs text-green-600">
                                      Tipo: {uploadedFile.type}
                                    </p>
                                  </div>
                                  <Button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setUploadedFile(null);
                                      exerciseForm.setValue("videoUrl", "");
                                      exerciseForm.setValue("imagenUrl", "");
                                    }}
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Limpiar input para permitir seleccionar el mismo archivo de nuevo
    event.target.value = '';

    // Validación de tipo de archivo
    const validImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    const validVideoTypes = ['video/mp4', 'video/mov', 'video/avi', 'video/webm', 'video/3gp'];

    if (!validImageTypes.includes(file.type) && !validVideoTypes.includes(file.type)) {
      toast({
        title: "❌ Tipo de archivo no válido",
        description: "Solo se permiten imágenes (JPG, PNG, WebP, GIF) y videos (MP4, MOV, AVI, WebM, 3GP)",
        variant: "destructive"
      });
      return;
    }

    // Validación de duración para videos
    if (validVideoTypes.includes(file.type)) {
      const video = document.createElement('video');
      const url = URL.createObjectURL(file);

      video.addEventListener('loadedmetadata', () => {
        if (video.duration > 60) {
          toast({
            title: "❌ Video muy largo",
            description: "Los videos deben tener una duración máxima de 1 minuto",
            variant: "destructive"
          });
          URL.revokeObjectURL(url);
          return;
        }

        // Si es válido, proceder con la carga
        uploadFile(file);
        URL.revokeObjectURL(url);
      });

      video.addEventListener('error', () => {
        toast({
          title: "❌ Error al procesar video",
          description: "No se pudo procesar el archivo de video",
          variant: "destructive"
        });
        URL.revokeObjectURL(url);
      });

      video.src = url;
    } else {
      // Si es imagen, proceder directamente
      uploadFile(file);
    }
  };

  const uploadFile = async (file: File) => {
    try {
      // Si ya hay un archivo subido, mostrar advertencia
      if (uploadedFile) {
        toast({
          title: "⚠️ Reemplazando archivo",
          description: "Se reemplazará el archivo anterior por el nuevo",
        });
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', 'exercise-media');

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Error al subir archivo');
      }

      const result = await response.json();

      setUploadedFile({
        name: file.name,
        url: result.url,
        type: file.type
      });

      // Actualizar el formulario según el tipo de archivo
      if (file.type.startsWith('video/')) {
        exerciseForm.setValue("videoUrl", result.url);
        exerciseForm.setValue("imagenUrl", "");
      } else {
        exerciseForm.setValue("imagenUrl", result.url);
        exerciseForm.setValue("videoUrl", "");
      }

      toast({
        title: "✅ Archivo subido exitosamente",
        description: `${file.type.startsWith('video/') ? 'Video' : 'Imagen'} cargado correctamente`
      });

    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: "❌ Error al subir archivo",
        description: error instanceof Error ? error.message : "Hubo un problema al procesar el archivo",
        variant: "destructive"
      });
    }
  };
// Estados para el modal de ejercicios
  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [uploadedFile, setUploadedFile] = useState<{name: string, url: string, type: string} | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Formulario para ejercicios con validación mejorada
  const exerciseForm = useForm<{
    nombre: string;
    descripcion: string;
    categoria: string;
    tipoEjercicio: string;
    equipoNecesario: string[];
    instrucciones: string;
    musculosPrimarios: string[];
    musculosSecundarios: string[];
    nivelDificultad: string;
    videoUrl: string;
    imagenUrl: string;
  }>({
    resolver: zodResolver(z.object({
      nombre: z.string().min(1, "El nombre es requerido").max(100, "Máximo 100 caracteres"),
      descripcion: z.string().optional(),
      categoria: z.enum(["pecho", "espalda", "piernas", "brazos", "core", "cardio"], {
        errorMap: () => ({ message: "Selecciona una categoría válida" })
      }),
      tipoEjercicio: z.enum(["fuerza", "cardio", "flexibilidad", "resistencia"], {
        errorMap: () => ({ message: "Selecciona un tipo válido" })
      }),
      equipoNecesario: z.array(z.string()).default([]),
      instrucciones: z.string().optional(),
      musculosPrimarios: z.array(z.string()).min(1, "Selecciona al menos un músculo primario"),
      musculosSecundarios: z.array(z.string()).default([]),
      nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"], {
        errorMap: () => ({ message: "Selecciona un nivel válido" })
      }),
      videoUrl: z.string().optional(),
      imagenUrl: z.string().optional()
    })),
    defaultValues: {
      nombre: "",
      descripcion: "",
      categoria: "pecho",
      tipoEjercicio: "fuerza",
      equipoNecesario: [],
      instrucciones: "",
      musculosPrimarios: [],
      musculosSecundarios: [],
      nivelDificultad: "principiante",
      videoUrl: "",
      imagenUrl: ""
    }
  });
const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    try {
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        const file = files[0];

        // Crear un evento sintético para reutilizar la validación
        const syntheticEvent = {
          target: { files: [file], value: '' }
        } as React.ChangeEvent<HTMLInputElement>;

        await handleFileSelect(syntheticEvent);
      }
    } catch (error) {
      console.error('Error en handleDrop:', error);
      toast({
        title: "❌ Error al procesar archivo",
        description: "No se pudo procesar el archivo arrastrado",
        variant: "destructive"
      });
    }
  };
const canProceedToStep2 = () => {
    try {
      const formData = exerciseForm.getValues();
      return !!(formData.nombre?.trim() && 
               formData.categoria && 
               formData.tipoEjercicio && 
               formData.nivelDificultad &&
               formData.musculosPrimarios?.length > 0);
    } catch (error) {
      console.error('Error checking step 2 validation:', error);
      return false;
    }
  };

  const canProceedToStep3 = () => {
    return uploadedFile !== null;
  };

  const resetExerciseForm = () => {
    try {
      exerciseForm.reset({
        nombre: "",
        descripcion: "",
        categoria: "pecho",
        tipoEjercicio: "fuerza",
        equipoNecesario: [],
        instrucciones: "",
        musculosPrimarios: [],
        musculosSecundarios: [],
        nivelDificultad: "principiante",
        videoUrl: "",
        imagenUrl: ""
      });
      setUploadedFile(null);
      setCurrentStep(1);
      setIsDragging(false);
      setIsUploading(false);
    } catch (error) {
      console.error('Error resetting form:', error);
    }
  };

  const handleCloseExerciseModal = () => {
    setShowExerciseModal(false);
    resetExerciseForm();
  };
const onSubmitExercise = async (data: any) => {
    if (isUploading) {
      toast({
        title: "⏳ Subida en progreso",
        description: "Espera a que termine la subida del archivo",
        variant: "destructive"
      });
      return;
    }

    try {
      console.log("Enviando datos del ejercicio:", data);

      // Validar que se haya subido un archivo
      if (!uploadedFile) {
        toast({
          title: "❌ Archivo requerido",
          description: "Debes subir una imagen o video para el ejercicio",
          variant: "destructive"
        });
        setCurrentStep(2); // Volver al paso de subida de archivo
        return;
      }

      // Validar datos básicos
      if (!data.nombre?.trim()) {
        toast({
          title: "❌ Nombre requerido",
          description: "El ejercicio debe tener un nombre",
          variant: "destructive"
        });
        setCurrentStep(1);
        return;
      }

      if (!data.musculosPrimarios?.length) {
        toast({
          title: "❌ Músculos primarios requeridos",
          description: "Selecciona al menos un músculo primario",
          variant: "destructive"
        });
        setCurrentStep(1);
        return;
      }

      const exerciseData = {
        ...data,
        equipoNecesario: Array.isArray(data.equipoNecesario) ? data.equipoNecesario : [],
        musculosSecundarios: Array.isArray(data.musculosSecundarios) ? data.musculosSecundarios : []
      };

      console.log("Datos finales a enviar:", exerciseData);

      const response = await fetch('/api/ejercicios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(exerciseData)
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Error al crear ejercicio';

        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorMessage;
        } catch {
          errorMessage = `Error del servidor: ${response.status}`;
        }

        throw new Error(errorMessage);
      }

      const result = await response.json();
      console.log("Ejercicio creado:", result);

      toast({
        title: "✅ Ejercicio creado exitosamente",
        description: `El ejercicio "${data.nombre}" ha sido añadido a tu biblioteca`
      });

      handleCloseExerciseModal();

    } catch (error) {
      console.error('Error creating exercise:', error);
      toast({
        title: "❌ Error al crear ejercicio",
        description: error instanceof Error ? error.message : "Hubo un problema al crear el ejercicio",
        variant: "destructive"
      });
    }
  };