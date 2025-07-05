import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, TrendingUp, TrendingDown, Edit2, Trash2, Scale, Target, Calendar, Activity, Zap, Timer, User, BarChart3, ArrowLeft, ArrowRight, CheckCircle, X, Camera, Image, Eye, Upload, AlertTriangle } from "lucide-react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ProgressChartProps {
  userId: number;
}

export default function ProgressChart({ userId }: ProgressChartProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingProgress, setEditingProgress] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    peso: "",
    porcentajeGrasa: "",
    masa_muscular: "",
    brazo: "",
    pecho: "",
    cintura: "",
    cadera: "",
    muslo: "",
    notas: ""
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [imagePreviewModal, setImagePreviewModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [fileInputKey, setFileInputKey] = useState(0);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: progreso, isLoading } = useQuery({
    queryKey: ["/api/progreso", userId],
    queryFn: async () => {
      const res = await fetch(`/api/progreso/${userId}`, {
        credentials: 'include'
      });
      if (!res.ok) {
        throw new Error('Failed to fetch progress data');
      }
      return res.json();
    },
    enabled: !!userId
  });

  const hasData = progreso && Array.isArray(progreso) && progreso.length > 0;

  // Generar fechas disponibles (hoy y 5 días anteriores)
  const generateAvailableDates = () => {
    const dates = [];
    const today = new Date();

    for (let i = 0; i <= 5; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      dates.push({
        date: date.toISOString().split('T')[0],
        label: i === 0 ? 'Hoy' : i === 1 ? 'Ayer' : `Hace ${i} días`,
        dayName: date.toLocaleDateString('es-ES', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: i === 0
      });
    }
    return dates;
  };

  const availableDates = generateAvailableDates();

  useEffect(() => {
    if (!selectedDate) {
      setSelectedDate(availableDates[0].date);
    }
  }, [availableDates]);

  const canEditRecent = () => {
    console.log('canEditRecent check - hasData:', hasData);
    console.log('canEditRecent check - progreso:', progreso);

    if (!hasData) {
      console.log('canEditRecent returning false - no data');
      return false;
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysDiff = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));

    console.log('canEditRecent - lastProgressDate:', lastProgressDate);
    console.log('canEditRecent - today:', today);
    console.log('canEditRecent - daysDiff:', daysDiff);
    console.log('canEditRecent - can edit:', daysDiff <= 7);

    return daysDiff <= 7;
  };

  const canAddNewProgress = () => {
    if (!hasData) return true;
    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const lastProgressDate = new Date(sortedProgreso[0].fecha);
    const today = new Date();
    const daysDiff = Math.floor((today.getTime() - lastProgressDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysDiff >= 15;
  };

  const addProgressMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEditMode && editingProgress) {
        const res = await fetch(`/api/progreso/${editingProgress.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(data)
        });
        if (!res.ok) {
          throw new Error('Failed to update progress');
        }
        return res.json();
      } else {
        const res = await fetch("/api/progreso", {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(data)
        });
        if (!res.ok) {
          throw new Error('Failed to create progress');
        }
        return res.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso", userId] });
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: (
          <div className="p-4 pb-2">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shrink-0">
                <CheckCircle className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-gray-900 font-bold text-lg mb-1">¡Progreso Registrado!</h3>
                <p className="text-green-600 text-xs font-medium">Datos guardados exitosamente</p>
              </div>
            </div>
          </div>
        ),
        description: (
          <div className="px-4 pb-4 space-y-3">
            <div className="bg-gradient-to-br from-green-50 via-emerald-50 to-green-50 border border-green-200/60 rounded-xl p-3 shadow-sm">
              <div className="flex items-start gap-2">
                <div className="w-7 h-7 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center shadow-md">
                  <Calendar className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-sm">📊</span>
                    <p className="text-green-800 font-bold text-xs">Próximo registro disponible</p>
                  </div>
                  <div className="bg-white/80 rounded-lg p-2 border border-green-200/40">
                    <p className="text-green-700 font-bold text-xs">
                      {(() => {
                        const nextDate = new Date();
                        nextDate.setDate(nextDate.getDate() + 15);
                        return nextDate.toLocaleDateString('es-ES', { 
                          weekday: 'long',
                          day: 'numeric', 
                          month: 'long',
                          year: 'numeric'
                        });
                      })()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200/60 rounded-xl p-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center shadow-md">
                  <span className="text-white font-bold text-sm">💪</span>
                </div>
                <div className="flex-1">
                  <p className="text-blue-800 font-semibold text-xs mb-0.5">¡Excelente trabajo!</p>
                  <p className="text-blue-700 text-xs">La constancia es clave para alcanzar tus objetivos</p>
                </div>
              </div>
            </div>
          </div>
        ),
        className: "border-0 shadow-2xl bg-white/98 max-w-sm backdrop-blur-xl"
      });
    },
    onError: (error) => {
      toast({
        title: (
          <div className="p-4 pb-2">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-rose-500 rounded-xl flex items-center justify-center shadow-lg shrink-0">
                <X className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-gray-900 font-bold text-lg mb-1">Error al Guardar</h3>
                <p className="text-red-600 text-xs font-medium">No se pudo registrar el progreso</p>
              </div>
            </div>
          </div>
        ),
        description: (
          <div className="px-4 pb-4">
            <div className="bg-gradient-to-br from-red-50 via-rose-50 to-red-50 border border-red-200/60 rounded-xl p-3 shadow-sm">
              <div className="flex items-start gap-2">
                <div className="w-7 h-7 bg-gradient-to-r from-red-500 to-rose-500 rounded-lg flex items-center justify-center shadow-md">
                  <span className="text-white font-bold text-sm">🔄</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-1 mb-2">
                    <span className="text-sm">⚠️</span>
                    <p className="text-red-800 font-bold text-xs">¿Qué puedes hacer?</p>
                  </div>
                  <div className="bg-white/80 rounded-lg p-2 border border-red-200/40">
                    <ul className="text-red-700 text-xs space-y-1">
                      <li className="flex items-center gap-1">
                        <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                        Verifica tu conexión a internet
                      </li>
                      <li className="flex items-center gap-1">
                        <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                        Intenta nuevamente en unos segundos
                      </li>
                      <li className="flex items-center gap-1">
                        <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                        Contacta a tu entrenador si persiste
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ),
        variant: "destructive",
        className: "border-0 shadow-2xl bg-white/98 max-w-sm backdrop-blur-xl"
      });
    }
  });

  const deleteProgressMutation = useMutation({
    mutationFn: async (progressId: number) => {
      const res = await fetch(`/api/progreso/${progressId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!res.ok) {
        throw new Error('Failed to delete progress');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progreso", userId] });
      toast({
        title: (
          <div className="p-4 pb-2">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-amber-500 rounded-xl flex items-center justify-center shadow-lg shrink-0">
                <Trash2 className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-gray-900 font-bold text-lg mb-1">Registro Eliminado</h3>
                <p className="text-orange-600 text-xs font-medium">Progreso removido exitosamente</p>
              </div>
            </div>
          </div>
        ),
        description: (
          <div className="px-4 pb-4">
            <div className="bg-gradient-to-br from-orange-50 via-amber-50 to-orange-50 border border-orange-200/60 rounded-xl p-3 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-gradient-to-r from-orange-500 to-amber-500 rounded-lg flex items-center justify-center shadow-md">
                  <span className="text-white font-bold text-sm">ℹ️</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-sm">🗑️</span>
                    <p className="text-orange-800 font-bold text-xs">Acción completada</p>
                  </div>
                  <div className="bg-white/80 rounded-lg p-2 border border-orange-200/40">
                    <p className="text-orange-800 font-semibold text-xs mb-1">Registro eliminado permanentemente</p>
                    <p className="text-orange-700 text-xs">Puedes agregar un nuevo registro cuando esté disponible</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ),
        className: "border-0 shadow-2xl bg-white/98 max-w-sm backdrop-blur-xl"
      });
    },
    onError: () => {
      toast({
        title: (
          <div className="p-4 pb-2">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-rose-500 rounded-xl flex items-center justify-center shadow-lg shrink-0">
                <X className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-gray-900 font-bold text-lg mb-1">Error al Eliminar</h3>
                <p className="text-red-600 text-xs font-medium">No se pudo eliminar el registro</p>
              </div>
            </div>
          </div>
        ),
        description: (
          <div className="px-4 pb-4">
            <div className="bg-gradient-to-br from-red-50 via-rose-50 to-red-50 border border-red-200/60 rounded-xl p-3 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-gradient-to-r from-red-500 to-rose-500 rounded-lg flex items-center justify-center shadow-md">
                  <span className="text-white font-bold text-sm">⚠️</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-sm">🔧</span>
                    <p className="text-red-800 font-bold text-xs">Problema técnico</p>
                  </div>
                  <div className="bg-white/80 rounded-lg p-2 border border-red-200/40">
                    <p className="text-red-800 font-semibold text-xs mb-1">Error al procesar eliminación</p>
                    <p className="text-red-700 text-xs">Intenta nuevamente o contacta soporte técnico</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ),
        variant: "destructive",
        className: "border-0 shadow-2xl bg-white/98 max-w-sm backdrop-blur-xl"
      });
    }
  });

  const resetForm = () => {
    setFormData({
      peso: "",
      porcentajeGrasa: "",
      masa_muscular: "",
      brazo: "",
      pecho: "",
      cintura: "",
      cadera: "",
      muslo: "",
      notas: ""
    });
    setSelectedDate(availableDates[0].date);
    setCurrentStep(1);
    setIsEditMode(false);
    setEditingProgress(null);
    setSelectedFiles([]);
    setFileInputKey(prev => prev + 1);
  };

  const handleEditRecent = () => {
    console.log('handleEditRecent called');

    if (!progreso || !Array.isArray(progreso) || progreso.length === 0) {
      console.log('No data available');
      return;
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const mostRecent = sortedProgreso[0];

    console.log('Most recent record:', mostRecent);

    // Resetear todo el estado
    setEditingProgress(mostRecent);
    setIsEditMode(true);
    setCurrentStep(1);

    const medidas = mostRecent.medidas || {};
    setFormData({
      peso: mostRecent.peso?.toString() || "",
      porcentajeGrasa: mostRecent.porcentajeGrasa?.toString() || "",
      masa_muscular: mostRecent.masa_muscular?.toString() || "",
      brazo: medidas.brazo?.toString() || "",
      pecho: medidas.pecho?.toString() || "",
      cintura: medidas.cintura?.toString() || "",
      cadera: medidas.cadera?.toString() || "",
      muslo: medidas.muslo?.toString() || "",
      notas: mostRecent.notas || ""
    });

    // Convertir fecha a formato YYYY-MM-DD
    const fechaDate = new Date(mostRecent.fecha);
    const fechaStr = fechaDate.toISOString().split('T')[0];
    setSelectedDate(fechaStr);

    // Limpiar archivos seleccionados en modo edición
    setSelectedFiles([]);
    setFileInputKey(prev => prev + 1);

    console.log('About to open dialog...');
    // Usar setTimeout para asegurar que el estado se actualice antes de abrir
    setTimeout(() => {
      console.log('Opening dialog now');
      setIsDialogOpen(true);
    }, 10);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.peso || formData.peso.trim() === "") {
      toast({
        title: "Campo requerido",
        description: "El peso es obligatorio",
        variant: "destructive"
      });
      return;
    }

    const pesoNum = parseFloat(formData.peso);
    if (isNaN(pesoNum) || pesoNum <= 0 || pesoNum > 500) {
      toast({
        title: "Peso inválido",
        description: "Ingresa un peso válido entre 1 y 500 kg",
        variant: "destructive"
      });
      return;
    }

    const medidas = {
      brazo: formData.brazo ? parseFloat(formData.brazo) : null,
      pecho: formData.pecho ? parseFloat(formData.pecho) : null,
      cintura: formData.cintura ? parseFloat(formData.cintura) : null,
      cadera: formData.cadera ? parseFloat(formData.cadera) : null,
      muslo: formData.muslo ? parseFloat(formData.muslo) : null
    };

    const hasMeasurements = Object.values(medidas).some(val => val !== null);

    // Subir fotos si hay archivos seleccionados
    let fotosUrls: string[] = [];
    if (selectedFiles.length > 0) {
      try {
        setUploading(true);
        fotosUrls = await uploadFiles(selectedFiles);
      } catch (error) {
        console.error('Error al subir fotos:', error);
        toast({
          title: "Error al subir fotos",
          description: "Hubo un problema al subir las fotos. Intenta nuevamente.",
          variant: "destructive"
        });
        setUploading(false);
        return;
      } finally {
        setUploading(false);
      }
    }

    const progressData = {
      peso: formData.peso.trim(),
      porcentajeGrasa: formData.porcentajeGrasa.trim() || null,
      masa_muscular: formData.masa_muscular.trim() || null,
      medidas: hasMeasurements ? medidas : null,
      notas: formData.notas.trim() || null,
      fecha: selectedDate,
      fotos: fotosUrls
    };

    addProgressMutation.mutate(progressData);
  };

  // Funciones para manejo de archivos de fotos
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const selectedFileArray = Array.from(files);
    
    // Validar máximo 5 archivos
    if (selectedFileArray.length > 5) {
      toast({
        title: "Límite de archivos",
        description: "Solo puedes subir máximo 5 fotos por progreso",
        variant: "destructive"
      });
      return;
    }

    // Validar que todos sean imágenes
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const invalidFiles = selectedFileArray.filter(file => !allowedTypes.includes(file.type));
    
    if (invalidFiles.length > 0) {
      toast({
        title: "Tipo de archivo inválido",
        description: "Solo se permiten archivos JPG, PNG y WebP",
        variant: "destructive"
      });
      return;
    }

    // Validar tamaño máximo de 10MB por archivo
    const maxSize = 10 * 1024 * 1024; // 10MB
    const largeFiles = selectedFileArray.filter(file => file.size > maxSize);
    
    if (largeFiles.length > 0) {
      toast({
        title: "Archivo muy grande",
        description: "Cada foto debe ser menor a 10MB",
        variant: "destructive"
      });
      return;
    }

    setSelectedFiles(selectedFileArray);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearFiles = () => {
    setSelectedFiles([]);
    setFileInputKey(prev => prev + 1);
  };

  const uploadFiles = async (files: File[]): Promise<string[]> => {
    const uploadPromises = files.map(async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('userId', userId.toString());

      const response = await fetch('/api/upload/progress-photos', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error al subir ${file.name}`);
      }

      const result = await response.json();
      return result.url;
    });

    return Promise.all(uploadPromises);
  };

  const openImageModal = (imageUrl: string) => {
    setSelectedImage(imageUrl);
    setImagePreviewModal(true);
  };

  const getProgressMetrics = () => {
    if (!hasData) {
      return {
        currentWeight: 0,
        previousWeight: 0,
        change: 0,
        trend: 'stable',
        lastEntry: null,
        totalEntries: 0
      };
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const currentWeight = parseFloat(sortedProgreso[sortedProgreso.length - 1].peso || '0');
    const previousWeight = sortedProgreso.length > 1 ? parseFloat(sortedProgreso[sortedProgreso.length - 2].peso || '0') : currentWeight;
    const change = currentWeight - previousWeight;

    let trend = 'stable';
    if (Math.abs(change) > 0.1) {
      trend = change > 0 ? 'up' : 'down';
    }

    return {
      currentWeight,
      previousWeight,
      change,
      trend,
      lastEntry: sortedProgreso[sortedProgreso.length - 1],
      totalEntries: sortedProgreso.length
    };
  };

  const processChartData = () => {
    if (!hasData) {
      return { labels: [], datasets: [] };
    }

    const sortedProgreso = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const labels = sortedProgreso.map(p => new Date(p.fecha).toLocaleDateString('es-ES', { 
      day: 'numeric',
      month: 'short'
    }));
    const pesos = sortedProgreso.map(p => parseFloat(p.peso || '0'));

    return {
      labels,
      datasets: [
        {
          label: 'Peso',
          data: pesos,
          borderColor: '#F59E0B',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          borderWidth: 3,
          pointBackgroundColor: '#F59E0B',
          pointBorderColor: '#1F2937',
          pointBorderWidth: 2,
          pointRadius: 6,
          pointHoverRadius: 8,
          tension: 0.4,
          fill: true
        }
      ]
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: '#1F2937',
        titleColor: '#F9FAFB',
        bodyColor: '#F9FAFB',
        borderColor: '#F59E0B',
        borderWidth: 1,
        cornerRadius: 12,
        displayColors: false,
        titleFont: { size: 14 },
        bodyFont: { size: 13 },
        padding: 12
      }
    },
    scales: {
      y: {
        beginAtZero: false,
        grid: {
          color: '#374151',
          lineWidth: 1
        },
        ticks: {
          color: '#9CA3AF',
          font: { size: 11 },
          padding: 8
        },
        border: { display: false }
      },
      x: {
        grid: { display: false },
        ticks: {
          color: '#9CA3AF',
          font: { size: 11 },
          padding: 8
        },
        border: { display: false }
      }
    }
  };

  const metrics = getProgressMetrics();
  const chartData = processChartData();

  if (isLoading) {
    return (
      <div className="p-4 space-y-4 bg-gray-50 min-h-screen">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-32 mb-4"></div>
          <div className="h-32 bg-gray-200 rounded-3xl mb-4"></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="h-24 bg-gray-200 rounded-3xl"></div>
            <div className="h-24 bg-gray-200 rounded-3xl"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 bg-gray-50 min-h-screen text-gray-900">
      {/* Header Banner - Estilo claro profesional */}
      <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-2">Progreso Corporal</h1>
              <p className="text-gray-600">
                {hasData ? `${metrics.totalEntries} registros de seguimiento` : "Comienza tu seguimiento de peso"}
              </p>
            </div>
            <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center">
              <Scale className="w-8 h-8 text-white" />
            </div>
          </div>
          {hasData && (
            <div className="flex items-center space-x-4 mt-4">
              <div className="flex items-center space-x-2">
                <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Peso actual</p>
                  <p className="text-lg font-bold">{metrics.currentWeight} kg</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
                  {metrics.trend === 'up' ? (
                    <TrendingUp className="w-5 h-5 text-white" />
                  ) : metrics.trend === 'down' ? (
                    <TrendingDown className="w-5 h-5 text-white" />
                  ) : (
                    <Activity className="w-5 h-5 text-white" />
                  )}
                </div>
                <div>
                  <p className="text-xs text-gray-500">Tendencia</p>
                  <p className="text-sm font-semibold">
                    {metrics.change > 0 ? '+' : ''}{metrics.change.toFixed(1)} kg
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="absolute top-0 right-0 w-32 h-32 opacity-5">
          <BarChart3 className="w-full h-full" />
        </div>
      </div>

      {/* Botones de acción rápida */}
      {hasData && (
        <div className="flex gap-3">
          {canEditRecent() && (
            <Button 
              variant="outline"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Button clicked!');
                handleEditRecent();
              }}
              className="flex-1 bg-white border-blue-500 text-blue-600 hover:bg-blue-500 hover:text-white shadow-sm h-12 rounded-xl font-semibold transition-all"
            >
              <Edit2 className="w-4 h-4 mr-2" />
              Editar último registro
            </Button>
          )}

          {canEditRecent() && (
            <Button 
              variant="outline"
              onClick={() => deleteProgressMutation.mutate(metrics.lastEntry.id)}
              className="bg-white border-red-500 text-red-600 hover:bg-red-500 hover:text-white shadow-sm h-12 w-12 rounded-xl transition-all"
              disabled={deleteProgressMutation.isPending}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      )}

      {/* Estadísticas rápidas */}
      {hasData && (
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-white border-gray-200 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Registros</p>
                  <p className="text-lg font-bold text-gray-900">{metrics.totalEntries}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-500 rounded-xl flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Último registro</p>
                  <p className="text-lg font-bold text-gray-900">
                    {new Date(metrics.lastEntry?.fecha).toLocaleDateString('es-ES', { 
                      day: 'numeric', 
                      month: 'short' 
                    })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Gráfica */}
      <Card className="bg-white border-gray-200 shadow-lg">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-500" />
            Evolución del Peso
          </CardTitle>
        </CardHeader>
        <CardContent>
          {hasData ? (
            <div className="h-64">
              <Line data={chartData} options={chartOptions} />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <Activity className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <p className="font-medium text-gray-600">Sin datos para mostrar</p>
                <p className="text-sm text-gray-500">Registra tu peso para ver la evolución</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Botón de agregar nuevo progreso */}
      {canAddNewProgress() && (
        <Button 
          onClick={() => {
            setIsEditMode(false);
            setEditingProgress(null);
            setIsDialogOpen(true);
          }}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white shadow-lg h-14 rounded-2xl font-semibold"
        >
          <Plus className="w-5 h-5 mr-2" />
          Registrar Nuevo Peso
        </Button>
      )}

      {/* Dialog para formularios */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open);
        if (!open) resetForm();
      }}>

          <DialogContent className="w-[95vw] max-w-lg max-h-[90vh] overflow-hidden rounded-3xl border-0 shadow-2xl bg-white text-gray-900">
            <div className="max-h-[90vh] overflow-y-auto">
              <DialogHeader className="sticky top-0 bg-white z-10 border-b border-gray-100 pb-4">
                <div className="flex items-center justify-between p-6 pb-0">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <Scale className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <DialogTitle className="text-xl font-bold text-gray-900 mb-1">
                        {isEditMode ? "Editar Progreso" : "Nuevo Registro"}
                      </DialogTitle>
                      <p className="text-gray-500 text-sm">
                        {isEditMode ? "Actualiza tu información" : "Registra tu progreso actual"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Progress Steps */}
                <div className="px-6 pt-4">
                  <div className="flex items-center justify-center space-x-2">
                    {[1, 2, 3, 4].map((step) => (
                      <div key={step} className="flex items-center">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 shadow-sm ${
                            currentStep >= step
                              ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-blue-200'
                              : 'bg-gray-100 text-gray-500 border-2 border-gray-200'
                          }`}
                        >
                          {step}
                        </div>
                        {step < 4 && (
                          <div
                            className={`w-8 h-1 mx-2 rounded-full transition-all duration-300 ${
                              currentStep > step ? 'bg-gradient-to-r from-blue-500 to-indigo-600' : 'bg-gray-200'
                            }`}
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="text-center mt-3">
                    <p className="text-sm font-semibold text-gray-700">
                      {currentStep === 1 && "Información básica"}
                      {currentStep === 2 && "Composición corporal"}
                      {currentStep === 3 && "Medidas corporales"}
                      {currentStep === 4 && "Notas y finalización"}
                    </p>
                  </div>
                </div>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-6 p-6">
                {/* Step 1: Fecha y Peso */}
                {currentStep === 1 && (
                  <div className="space-y-4">
                    {/* Selector de fecha */}
                    <div className="space-y-4">
                      <Label className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-blue-500" />
                        Fecha del registro
                      </Label>
                      <div className="grid grid-cols-3 gap-3">
                        {availableDates.map((dateObj) => (
                          <button
                            key={dateObj.date}
                            type="button"
                            onClick={() => setSelectedDate(dateObj.date)}
                            className={`p-4 rounded-2xl border-2 text-center transition-all duration-300 transform hover:scale-105 ${
                              selectedDate === dateObj.date
                                ? 'border-blue-500 bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-xl shadow-blue-200'
                                : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:shadow-lg hover:bg-blue-50'
                            }`}
                          >
                            <div className={`text-xs font-bold uppercase tracking-wider mb-1 ${
                              selectedDate === dateObj.date ? 'text-blue-100' : 'text-gray-500'
                            }`}>
                              {dateObj.dayName}
                            </div>
                            <div className="text-2xl font-bold mb-1">{dateObj.dayNumber}</div>
                            <div className={`text-xs font-medium ${
                              selectedDate === dateObj.date ? 'text-blue-100' : 'text-gray-500'
                            }`}>
                              {dateObj.label}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Peso */}
                    <div className="space-y-3">
                      <Label htmlFor="peso" className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <Scale className="w-4 h-4 text-blue-500" />
                        Peso corporal *
                      </Label>
                      <div className="relative">
                        <Input
                          id="peso"
                          type="number"
                          step="0.1"
                          placeholder="75.5"
                          value={formData.peso}
                          onChange={(e) => setFormData({ ...formData, peso: e.target.value })}
                          className="h-16 text-2xl font-bold border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all bg-white text-center shadow-sm text-gray-900 hover:border-gray-300"
                          required
                        />
                        <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-lg font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-lg">kg</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: Composición corporal */}
                {currentStep === 2 && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Composición corporal</Label>
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-xs font-bold">i</span>
                          </div>
                          <p className="text-xs text-blue-700 font-medium">Solo si tienes báscula con bioimpedancia</p>
                        </div>
                        <p className="text-xs text-gray-600">Estos datos requieren equipo especializado como básculas InBody, Tanita o similares</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-gray-700">% Grasa corporal</Label>
                          <div className="relative">
                            <Input
                              placeholder="18.5"
                              value={formData.porcentajeGrasa}
                              onChange={(e) => setFormData({ ...formData, porcentajeGrasa: e.target.value })}
                              className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                            />
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">%</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-gray-700">Masa muscular</Label>
                          <div className="relative">
                            <Input
                              placeholder="45.2"
                              value={formData.masa_muscular}
                              onChange={(e) => setFormData({ ...formData, masa_muscular: e.target.value })}
                              className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                            />
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">kg</span>
                          </div>
                        </div>
                      </div></div>
                      </div>
                    )}

                {/* Step 3: Medidas corporales */}
                {currentStep === 3 && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Medidas corporales</Label>
                      <p className="text-xs text-gray-600">Usa una cinta métrica para obtener medidas precisas</p>

                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { key: 'brazo', label: 'Brazo', placeholder: '32.5' },
                          { key: 'pecho', label: 'Pecho', placeholder: '95.0' },
                          { key: 'cintura', label: 'Cintura', placeholder: '82.0' },
                          { key: 'cadera', label: 'Cadera', placeholder: '88.5' }
                        ].map((field) => (
                          <div key={field.key} className="space-y-1">
                            <Label className="text-xs font-medium text-gray-700">{field.label}</Label>
                            <div className="relative">
                              <Input
                                placeholder={field.placeholder}
                                value={formData[field.key as keyof typeof formData]}
                                onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                                className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                              />
                              <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">cm</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">Muslo</Label>
                        <div className="relative">
                          <Input
                            placeholder="58.0"
                            value={formData.muslo}
                            onChange={(e) => setFormData({ ...formData, muslo: e.target.value })}
                            className="h-10 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white text-center font-semibold text-gray-900 text-sm"
                          />
                          <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs font-medium text-gray-500">cm</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4: Notas */}
                {currentStep === 4 && (
                  <div className="space-y-4">
                    {/* Alerta instructiva */}
                    <div className="bg-gradient-to-r from-orange-50 to-amber-50 border-2 border-orange-200 rounded-xl p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-amber-500 rounded-xl flex items-center justify-center shrink-0">
                          <AlertTriangle className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-bold text-orange-800 text-sm mb-1">📸 Fotos para tu entrenador</h4>
                          <p className="text-orange-700 text-xs leading-relaxed">
                            Para que tu entrenador pueda ver tu progreso físico, sube fotos de <strong>frente</strong>, <strong>espalda</strong> y de los <strong>lados</strong> de tu cuerpo (estilo 360°). Esto le ayudará a evaluar mejor tu evolución.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Sección de subida de fotos */}
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                        <Camera className="w-4 h-4 text-blue-500" />
                        Fotos de progreso (opcional - hasta 5 fotos)
                      </Label>
                      
                      {/* Input de archivos */}
                      <div className="relative">
                        <input
                          key={fileInputKey}
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleFileSelect}
                          className="hidden"
                          id="photo-upload"
                        />
                        <label
                          htmlFor="photo-upload"
                          className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
                        >
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <Upload className="w-8 h-8 mb-2 text-gray-400" />
                            <p className="mb-2 text-sm text-gray-500">
                              <span className="font-semibold">Haz clic para subir</span> o arrastra las fotos
                            </p>
                            <p className="text-xs text-gray-400">JPG, PNG, WebP (máx. 10MB cada una)</p>
                          </div>
                        </label>
                      </div>

                      {/* Lista de archivos seleccionados */}
                      {selectedFiles.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700">
                              {selectedFiles.length} foto{selectedFiles.length > 1 ? 's' : ''} seleccionada{selectedFiles.length > 1 ? 's' : ''}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={clearFiles}
                              className="h-8 px-3 text-xs"
                            >
                              Limpiar todo
                            </Button>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2">
                            {selectedFiles.map((file, index) => (
                              <div key={index} className="relative group">
                                <div className="bg-white border border-gray-200 rounded-lg p-2 flex items-center gap-2">
                                  <Image className="w-4 h-4 text-blue-500 shrink-0" />
                                  <span className="text-xs text-gray-600 truncate flex-1">
                                    {file.name}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeFile(index)}
                                    className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <X className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {uploading && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                          <div className="flex items-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                            <span className="text-sm text-blue-700">Subiendo fotos...</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {currentStep === 5 && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label className="text-sm font-bold text-gray-900">Notas y observaciones</Label>
                      <Textarea
                        placeholder="Como te sientes? Has notado cambios? Alcanzaste algun objetivo?..."
                        value={formData.notas}
                        onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                        className="border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 focus:ring-1 transition-all bg-white resize-none text-gray-900 text-sm"
                        rows={4}
                      />
                    </div>

                    {/* Resumen final */}
                    <div className="bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl p-3 text-white">
                      <h4 className="font-bold mb-2 text-sm">Resumen del registro</h4>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span>Fecha:</span>
                          <span className="font-semibold">
                            {availableDates.find(d => d.date === selectedDate)?.label}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Peso:</span>
                          <span className="font-semibold">{formData.peso || '---'} kg</span>
                        </div>
                        {formData.porcentajeGrasa && (
                          <div className="flex justify-between">
                            <span>% Grasa:</span>
                            <span className="font-semibold">{formData.porcentajeGrasa}%</span>
                          </div>
                        )}
                        {formData.masa_muscular && (
                          <div className="flex justify-between">
                            <span>Masa muscular:</span>
                            <span className="font-semibold">{formData.masa_muscular} kg</span>
                          </div>
                        )}
                        {selectedFiles.length > 0 && (
                          <div className="flex justify-between">
                            <span>Fotos:</span>
                            <span className="font-semibold">{selectedFiles.length} imagen{selectedFiles.length > 1 ? 'es' : ''}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className="flex gap-4 mt-8 pt-4 border-t border-gray-100">
                  {currentStep > 1 && (
                    <Button 
                      type="button"
                      variant="outline"
                      onClick={() => setCurrentStep(currentStep - 1)}
                      className="flex-1 h-12 border-2 border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300 rounded-2xl font-semibold bg-white text-sm transition-all duration-200 flex items-center justify-center gap-2"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Anterior
                    </Button>
                  )}

                  {currentStep < 4 ? (
                    <Button 
                      type="button"
                      onClick={() => setCurrentStep(currentStep + 1)}
                      disabled={currentStep === 1 && !formData.peso}
                      className="flex-1 h-12 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed text-sm transition-all duration-200 flex items-center justify-center gap-2 transform hover:scale-105"
                    >
                      Siguiente
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  ) : (
                    <>
                      <Button 
                        type="button"
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                        className="flex-1 h-12 border-2 border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300 rounded-2xl font-semibold bg-white text-sm transition-all duration-200"
                      >
                        Cancelar
                      </Button>
                      <Button 
                        type="submit" 
                        className="flex-1 h-12 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl text-sm transition-all duration-200 transform hover:scale-105"
                        disabled={addProgressMutation.isPending}
                      >
                        {addProgressMutation.isPending ? "Guardando..." : (isEditMode ? "Actualizar" : "Guardar")}
                      </Button>
                    </>
                  )}
                </div>


              </form>
            </div>
          </DialogContent>
      </Dialog>

      {/* Mensaje cuando no se puede agregar nuevo progreso */}
      {!canAddNewProgress() && hasData && (
        <Card className="bg-white border-blue-500 border-l-4 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center">
                <Timer className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-blue-600 mb-1">Próximo registro disponible</h4>
                <p className="text-gray-600 text-sm mb-3">
                  Espera 15 días entre registros para obtener mediciones más precisas
                </p>

                {/* Módulo de fecha del próximo registro */}
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-blue-600 font-medium mb-1">Próximo registro disponible:</p>
                      <p className="text-sm font-bold text-blue-800">
                        {(() => {
                          const lastDate = new Date(metrics.lastEntry?.fecha);
                          const nextDate = new Date(lastDate);
                          nextDate.setDate(lastDate.getDate() + 15);

                          const today = new Date();
                          const daysUntil = Math.ceil((nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

                          return nextDate.toLocaleDateString('es-ES', { 
                            weekday: 'long',
                            day: 'numeric', 
                            month: 'long',
                            year: 'numeric'
                          });
                        })()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-blue-600 font-medium mb-1">Faltan:</p>
                      <div className="bg-blue-500 text-white px-2 py-1 rounded-lg">
                        <span className="text-lg font-bold">
                          {(() => {
                            const lastDate = new Date(metrics.lastEntry?.fecha);
                            const nextDate = new Date(lastDate);
                            nextDate.setDate(lastDate.getDate() + 15);

                            const today = new Date();
                            const daysUntil = Math.ceil((nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

                            return daysUntil;
                          })()}
                        </span>
                        <span className="text-xs ml-1">días</span>
                      </div>
                    </div>
                  </div>
                </div>

                <Badge className="bg-blue-500 text-white">
                  Último registro: {new Date(metrics.lastEntry?.fecha).toLocaleDateString('es-ES')}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}