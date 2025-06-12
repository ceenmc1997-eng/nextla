import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { UseFormReturn } from 'react-hook-form';
import { X, ChevronLeft, ChevronRight, Save, Loader2, Upload, Image, Video, Camera, CheckCircle2, AlertCircle, Dumbbell, Info, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ExerciseFormData {
  nombre: string;
  descripcion?: string;
  categoria: string;
  tipoEjercicio: string;
  instrucciones: string;
  nivelDificultad: string;
  videoUrl?: string;
  imagenUrl?: string;
}

interface ExerciseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: UseFormReturn<ExerciseFormData>;
  onSubmit: (data: ExerciseFormData) => void;
  editingExercise?: any;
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
  const [currentStep, setCurrentStep] = useState<'basic' | 'details' | 'media'>('basic');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, formState: { errors }, watch, setValue, reset } = form;
  const watchedValues = watch();

  // Validation for each step
  const isBasicValid = !!(watchedValues.nombre?.trim() && watchedValues.categoria && watchedValues.tipoEjercicio && watchedValues.nivelDificultad);
  const isDetailsValid = !!(watchedValues.instrucciones?.trim());

  const handleFileUpload = async (file: File, type: 'image' | 'video') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', 'exercise-media');

    try {
      if (type === 'image') {
        setUploadingImage(true);
      } else {
        setUploadingVideo(true);
      }

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Error uploading file');
      }

      const data = await response.json();

      if (type === 'image') {
        setValue('imagenUrl', data.url);
      } else {
        setValue('videoUrl', data.url);
      }
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      if (type === 'image') {
        setUploadingImage(false);
      } else {
        setUploadingVideo(false);
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file, 'image');
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file, 'video');
    }
  };

  const takePicture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      // Here you would implement camera capture logic
      // For now, we'll just trigger file input
      fileInputRef.current?.click();
    } catch (error) {
      console.error('Error accessing camera:', error);
      fileInputRef.current?.click();
    }
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.preventDefault();
    console.log('Next clicked - Current step:', currentStep, 'Basic valid:', isBasicValid, 'Details valid:', isDetailsValid);
    
    if (currentStep === 'basic' && isBasicValid) {
      setCurrentStep('details');
    } else if (currentStep === 'details' && isDetailsValid) {
      setCurrentStep('media');
    }
  };

  const handlePrevious = (e?: React.MouseEvent) => {
    e?.preventDefault();
    console.log('Previous clicked - Current step:', currentStep);
    
    if (currentStep === 'details') {
      setCurrentStep('basic');
    } else if (currentStep === 'media') {
      setCurrentStep('details');
    }
  };

  const handleFormSubmit = (data: ExerciseFormData) => {
    onSubmit(data);
  };

  const handleClose = () => {
    setCurrentStep('basic');
    reset();
    onClose();
  };

  const getStepStatus = (step: string) => {
    if (step === 'basic') return isBasicValid ? 'complete' : 'incomplete';
    if (step === 'details') return isDetailsValid ? 'complete' : 'incomplete';
    if (step === 'media') return watchedValues.imagenUrl || watchedValues.videoUrl ? 'complete' : 'incomplete';
    return 'incomplete';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="fixed inset-0 z-50 bg-white md:max-w-4xl md:h-auto md:max-h-[95vh] md:rounded-2xl md:inset-auto md:top-1/2 md:left-1/2 md:transform md:-translate-x-1/2 md:-translate-y-1/2 overflow-hidden flex flex-col touch-scroll">
        {/* Header */}
        <div className="relative bg-gradient-to-br from-blue-600 via-purple-600 to-pink-500 text-white p-6 md:p-8 flex-shrink-0">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="relative">
            <button
              onClick={handleClose}
              className="absolute right-0 top-0 w-8 h-8 sm:w-10 sm:h-10 bg-white/20 backdrop-blur-md hover:bg-white/30 rounded-full flex items-center justify-center transition-all duration-200 flex-shrink-0 border border-white/30"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-xl md:text-2xl font-bold">
                  {editingExercise ? 'Editar Ejercicio' : 'Crear Nuevo Ejercicio'}
                </DialogTitle>
                <p className="text-white/80 text-sm">
                  Paso {currentStep === 'basic' ? '1' : currentStep === 'details' ? '2' : '3'} de 3 - {
                    currentStep === 'basic' ? 'Completa la información básica para crear un ejercicio profesional' :
                    currentStep === 'details' ? 'Añade instrucciones detalladas para guiar correctamente' :
                    'Agrega contenido multimedia para enriquecer el ejercicio'
                  }
                </p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-white/20 rounded-full h-2">
              <div 
                className="bg-white rounded-full h-2 transition-all duration-500"
                style={{
                  width: `${
                    currentStep === 'basic' ? '33%' : 
                    currentStep === 'details' ? '66%' : '100%'
                  }`
                }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 md:px-6 -mt-6 relative z-10 flex-shrink-0">
          <Tabs value={currentStep} className="exercise-modal-tabs">
            <TabsList className="exercise-modal-tabs-list">
              <TabsTrigger 
                value="basic" 
                className="exercise-modal-tab-trigger"
                data-status={getStepStatus('basic')}
                onClick={(e) => {
                  e.preventDefault();
                  setCurrentStep('basic');
                }}
              >
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-2">
                    {getStepStatus('basic') === 'complete' ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">1</div>
                    )}
                    <span className="font-semibold">Básico</span>
                  </div>
                </div>
              </TabsTrigger>

              <TabsTrigger 
                value="details" 
                className="exercise-modal-tab-trigger"
                data-status={getStepStatus('details')}
                onClick={(e) => {
                  e.preventDefault();
                  if (isBasicValid) {
                    setCurrentStep('details');
                  }
                }}
                disabled={!isBasicValid}
              >
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-2">
                    {getStepStatus('details') === 'complete' ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">2</div>
                    )}
                    <span className="font-semibold">Detalles</span>
                  </div>
                </div>
              </TabsTrigger>

              <TabsTrigger 
                value="media" 
                className="exercise-modal-tab-trigger"
                data-status={getStepStatus('media')}
                onClick={(e) => {
                  e.preventDefault();
                  if (isBasicValid && isDetailsValid) {
                    setCurrentStep('media');
                  }
                }}
                disabled={!isBasicValid || !isDetailsValid}
              >
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-2">
                    {getStepStatus('media') === 'complete' ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">3</div>
                    )}
                    <span className="font-semibold">Media</span>
                  </div>
                </div>
              </TabsTrigger>
            </TabsList>

            <form onSubmit={handleSubmit(handleFormSubmit)} className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto p-4 md:p-6"
                   style={{ 
                     WebkitOverflowScrolling: 'touch',
                     overscrollBehavior: 'contain',
                     touchAction: 'pan-y',
                     height: 'calc(100vh - 300px)',
                     maxHeight: '60vh'
                   }}>
                {/* Basic Information Tab */}
                <TabsContent value="basic" className="space-y-6 m-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="nombre" className="text-sm font-semibold text-gray-700">Nombre del Ejercicio *</Label>
                      <Input
                        id="nombre"
                        {...register('nombre', { required: 'El nombre es requerido' })}
                        placeholder="Ej: Press de banca con mancuernas"
                        className="h-12 border-2 border-gray-200 focus:border-blue-500 rounded-xl"
                      />
                      {errors.nombre && <p className="text-red-500 text-xs">{errors.nombre.message}</p>}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="categoria" className="text-sm font-semibold text-gray-700">Categoría *</Label>
                      <Select onValueChange={(value) => setValue('categoria', value)} value={watchedValues.categoria}>
                        <SelectTrigger className="h-12 md:h-14 border-2 border-gray-200 focus:border-blue-500 rounded-xl text-base md:text-sm touch-manipulation">
                          <SelectValue placeholder="Selecciona una categoría" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pecho">Pecho</SelectItem>
                          <SelectItem value="espalda">Espalda</SelectItem>
                          <SelectItem value="hombros">Hombros</SelectItem>
                          <SelectItem value="brazos">Brazos</SelectItem>
                          <SelectItem value="biceps">Bíceps</SelectItem>
                          <SelectItem value="triceps">Tríceps</SelectItem>
                          <SelectItem value="cuadriceps">Cuádriceps</SelectItem>
                          <SelectItem value="gluteos">Glúteos</SelectItem>
                          <SelectItem value="isquiotibiales">Isquiotibiales</SelectItem>
                          <SelectItem value="pantorrillas">Pantorrillas</SelectItem>
                          <SelectItem value="abdomen">Abdomen</SelectItem>
                          <SelectItem value="cardio">Cardio</SelectItem>
                          <SelectItem value="funcional">Funcional</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.categoria && <p className="text-red-500 text-xs">{errors.categoria.message}</p>}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="tipoEjercicio" className="text-sm font-semibold text-gray-700">Tipo de Ejercicio *</Label>
                      <Select onValueChange={(value) => setValue('tipoEjercicio', value)} value={watchedValues.tipoEjercicio}>
                        <SelectTrigger className="h-12 md:h-14 border-2 border-gray-200 focus:border-blue-500 rounded-xl text-base md:text-sm touch-manipulation">
                          <SelectValue placeholder="Selecciona el tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fuerza">Fuerza</SelectItem>
                          <SelectItem value="cardio">Cardio</SelectItem>
                          <SelectItem value="flexibilidad">Flexibilidad</SelectItem>
                          <SelectItem value="funcional">Funcional</SelectItem>
                          <SelectItem value="hiit">HIIT</SelectItem>
                          <SelectItem value="resistencia">Resistencia</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.tipoEjercicio && <p className="text-red-500 text-xs">{errors.tipoEjercicio.message}</p>}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="nivelDificultad" className="text-sm font-semibold text-gray-700">Nivel de Dificultad *</Label>
                      <Select onValueChange={(value) => setValue('nivelDificultad', value)} value={watchedValues.nivelDificultad}>
                        <SelectTrigger className="h-12 md:h-14 border-2 border-gray-200 focus:border-blue-500 rounded-xl text-base md:text-sm touch-manipulation">
                          <SelectValue placeholder="Selecciona la dificultad" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="principiante">Principiante</SelectItem>
                          <SelectItem value="intermedio">Intermedio</SelectItem>
                          <SelectItem value="avanzado">Avanzado</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.nivelDificultad && <p className="text-red-500 text-xs">{errors.nivelDificultad.message}</p>}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="descripcion" className="text-sm font-semibold text-gray-700">Descripción (Opcional)</Label>
                    <Textarea
                      id="descripcion"
                      {...register('descripcion')}
                      placeholder="Breve descripción del ejercicio..."
                      className="min-h-[100px] border-2 border-gray-200 focus:border-blue-500 rounded-xl resize-none"
                    />
                  </div>
                </TabsContent>

                {/* Details Tab */}
                <TabsContent value="details" className="space-y-6 m-0">
                  <div className="space-y-2">
                    <Label htmlFor="instrucciones" className="text-sm font-semibold text-gray-700">Instrucciones de Ejecución *</Label>
                    <Textarea
                      id="instrucciones"
                      {...register('instrucciones', { required: 'Las instrucciones son requeridas' })}
                      placeholder="Describe paso a paso cómo ejecutar correctamente el ejercicio..."
                      className="min-h-[200px] border-2 border-gray-200 focus:border-blue-500 rounded-xl resize-none"
                    />
                    {errors.instrucciones && <p className="text-red-500 text-xs">{errors.instrucciones.message}</p>}
                  </div>

                  <Card className="bg-blue-50 border-blue-200">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="font-semibold text-blue-900 mb-1">Consejos para mejores instrucciones</h4>
                          <ul className="text-sm text-blue-800 space-y-1">
                            <li>• Describe la posición inicial del cuerpo</li>
                            <li>• Explica el movimiento paso a paso</li>
                            <li>• Incluye consejos de respiración</li>
                            <li>• Menciona errores comunes a evitar</li>
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Media Tab */}
                <TabsContent value="media" className="space-y-6 m-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Image Upload Section */}
                    <Card className="border-2 border-dashed border-gray-300 hover:border-blue-400 transition-colors">
                      <CardContent className="p-6">
                        <div className="text-center space-y-4">
                          <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center">
                            <Image className="w-8 h-8 text-blue-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900 mb-2">Subir Imagen</h3>
                            <p className="text-sm text-gray-600 mb-4">Desde galería</p>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => fileInputRef.current?.click()}
                              disabled={uploadingImage}
                              className="w-full"
                            >
                              {uploadingImage ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              ) : (
                                <Upload className="w-4 h-4 mr-2" />
                              )}
                              {uploadingImage ? 'Subiendo...' : 'Seleccionar Imagen'}
                            </Button>
                          </div>
                          {watchedValues.imagenUrl && (
                            <div className="mt-4">
                              <img 
                                src={watchedValues.imagenUrl} 
                                alt="Preview" 
                                className="w-full h-32 object-cover rounded-lg border"
                              />
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Video Upload Section */}
                    <Card className="border-2 border-dashed border-gray-300 hover:border-purple-400 transition-colors">
                      <CardContent className="p-6">
                        <div className="text-center space-y-4">
                          <div className="w-16 h-16 mx-auto bg-purple-100 rounded-full flex items-center justify-center">
                            <Video className="w-8 h-8 text-purple-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900 mb-2">Subir Video</h3>
                            <p className="text-sm text-gray-600 mb-4">Desde galería</p>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => videoInputRef.current?.click()}
                              disabled={uploadingVideo}
                              className="w-full"
                            >
                              {uploadingVideo ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              ) : (
                                <Upload className="w-4 h-4 mr-2" />
                              )}
                              {uploadingVideo ? 'Subiendo...' : 'Seleccionar Video'}
                            </Button>
                          </div>
                          {watchedValues.videoUrl && (
                            <div className="mt-4">
                              <video 
                                src={watchedValues.videoUrl} 
                                controls 
                                className="w-full h-32 object-cover rounded-lg border"
                              />
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Camera Section */}
                    <Card className="border-2 border-dashed border-gray-300 hover:border-green-400 transition-colors md:col-span-2">
                      <CardContent className="p-6">
                        <div className="text-center space-y-4">
                          <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center">
                            <Camera className="w-8 h-8 text-green-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900 mb-2">Tomar Foto</h3>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={takePicture}
                              className="px-8"
                            >
                              <Camera className="w-4 h-4 mr-2" />
                              Abrir Cámara
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              </div>

              {/* Footer with navigation */}
              <div className="border-t bg-gray-50 p-4 md:p-6 flex-shrink-0">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-shrink-0">
                    {currentStep !== 'basic' && (
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={(e) => {
                          e.preventDefault();
                          handlePrevious(e);
                        }}
                        className="flex items-center gap-2 h-11 px-4 border-2 border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span className="hidden sm:inline">Anterior</span>
                      </Button>
                    )}
                  </div>

                  <div className="flex gap-3 flex-shrink-0">
                    {currentStep === 'media' ? (
                      <Button 
                        type="submit" 
                        disabled={isPending || !isBasicValid || !isDetailsValid}
                        className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 h-11 px-6 shadow-lg"
                        onClick={(e) => {
                          console.log('Submit button clicked');
                          // El form se encargará del submit
                        }}
                      >
                        {isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            <span className="hidden sm:inline">Guardando...</span>
                            <span className="sm:hidden">...</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4 mr-2" />
                            <span className="hidden sm:inline">{editingExercise ? "Actualizar Ejercicio" : "Crear Ejercicio"}</span>
                            <span className="sm:hidden">{editingExercise ? "Actualizar" : "Crear"}</span>
                          </>
                        )}
                      </Button>
                    ) : (
                      <Button 
                        type="button" 
                        onClick={(e) => {
                          e.preventDefault();
                          console.log('Next button clicked - Current step:', currentStep);
                          handleNext(e);
                        }}
                        disabled={
                          (currentStep === 'basic' && !isBasicValid) ||
                          (currentStep === 'details' && !isDetailsValid)
                        }
                        className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 h-11 px-6 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span className="hidden sm:inline">Siguiente</span>
                        <span className="sm:hidden">Sig.</span>
                        <ChevronRight className="w-4 h-4 ml-2" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </form>
          </Tabs>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          onChange={handleVideoUpload}
          className="hidden"
        />
      </DialogContent>
    </Dialog>
  );
}