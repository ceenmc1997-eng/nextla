import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertDietaSchema, type InsertDieta } from "@shared/schema";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  Search, 
  Filter, 
  Users,
  Eye,
  Edit,
  Trash2,
  ChefHat,
  Apple,
  Calendar,
  Target,
  Utensils,
  Clock,
  Save,
  X,
  CheckCircle,
  AlertCircle,
  Dumbbell,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Activity,
  TrendingUp
} from "lucide-react";

// Schema para comidas individuales
const comidaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  tipo: z.enum(["desayuno", "almuerzo", "merienda", "cena"]),
  calorias: z.number().min(0),
  proteinas: z.number().min(0),
  carbohidratos: z.number().min(0),
  grasas: z.number().min(0),
  ingredientes: z.array(z.string()),
  instrucciones: z.string().optional(),
  dia: z.number().min(1).max(7) // Día de la semana (1-7)
});

// Componente para vista de calendario en tiempo real
function CalendarView({ selectedDiet }: { selectedDiet: any }) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const duracion = selectedDiet.duracionDias || 7;
  const comidas = selectedDiet.comidas ?
    (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
     JSON.parse(selectedDiet.comidas || '[]')) : [];

  // Generar calendario completo según duración
  const generateCalendarDays = () => {
    const today = new Date();
    const startDate = new Date(today);
    const days = [];

    for (let i = 0; i < duracion; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + i);

      // Calcular día de la semana para el plan base (1-7)
      const dayOfWeek = ((i % 7) + 1);
      const dayComidas = comidas.filter((c: any) => c.dia === dayOfWeek);

      days.push({
        date: currentDate,
        dayNumber: i + 1,
        dayOfWeek,
        comidas: dayComidas,
        totalCalorias: dayComidas.reduce((sum: number, c: any) => sum + (c.calorias || 0), 0)
      });
    }

    return days;
  };

  const calendarDays = generateCalendarDays();
  const selectedDayData = selectedDay ? calendarDays.find(d => d.dayNumber === selectedDay) : null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Alerta informativa sobre el plan actual - Móvil optimizado */}
      <div className="bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500 rounded-lg sm:rounded-xl p-3 sm:p-4 text-white shadow-lg">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-white/20 backdrop-blur rounded-full flex items-center justify-center flex-shrink-0">
            <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm sm:text-base mb-1">
              {duracion === 30 ? "Plan Mensual Activo" : "Plan Quincenal Activo"}
            </h4>
            <p className="text-white/90 text-xs sm:text-sm">
              Mostrando dieta planificada para <span className="font-semibold">{duracion} días</span> basada en el mes actual de {new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>
      </div>

      {/* Header del calendario con diseño mejorado para móvil */}
      <div className="bg-gradient-to-r from-purple-50 to-teal-50 rounded-lg sm:rounded-xl p-3 sm:p-6 border border-purple-200">
        <div className="flex items-center justify-center">
          <div className="text-center">
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2 sm:gap-3 mb-2 justify-center">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-r from-purple-500 to-teal-400 rounded-lg flex items-center justify-center">
                <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
              </div>
              Calendario Nutricional
            </h3>
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-gray-600">
              <span className="bg-white px-2 py-1 sm:px-3 rounded-full border border-gray-200 font-medium">
                {duracion} días totales
              </span>
              <span className="text-gray-400 hidden sm:inline">•</span>
              <span className="text-purple-700 font-medium">
                {duracion === 30 ? "Plan mensual completo" :
                 duracion === 15 ? "Plan quincenal laborales" :
                 "Plan semanal básico"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Estadísticas del plan mejoradas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200 text-center hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <Calendar className="h-6 w-6 text-white" />
          </div>
          <div className="text-2xl font-bold text-purple-700">{duracion}</div>
          <div className="text-sm text-purple-600 font-medium">Días totales</div>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200 text-center hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle className="h-6 w-6 text-white" />
          </div>
          <div className="text-2xl font-bold text-green-700">
            {calendarDays.filter(d => d.comidas.length > 0).length}
          </div>
          <div className="text-sm text-green-600 font-medium">Días programados</div>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200 text-center hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <Utensils className="h-6 w-6 text-white" />
          </div>
          <div className="text-2xl font-bold text-blue-700">
            {calendarDays.reduce((sum, d) => sum + d.comidas.length, 0)}
          </div>
          <div className="text-sm text-blue-600 font-medium">Comidas totales</div>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 border border-orange-200 text-center hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <Target className="h-6 w-6 text-white" />
          </div>
          <div className="text-2xl font-bold text-orange-700">
            {Math.round(calendarDays.reduce((sum, d) => sum + d.totalCalorias, 0) / duracion) || 0}
          </div>
          <div className="text-sm text-orange-600 font-medium">Cal promedio/día</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-3 sm:gap-6">
        {/* Calendario principal optimizado para móvil */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg sm:rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {/* Header del calendario optimizado para móvil */}
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-3 py-3 sm:px-6 sm:py-4 border-b border-gray-200">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-0 sm:justify-between">
                <h4 className="font-bold text-gray-900 flex items-center gap-2 text-sm sm:text-base">
                  <div className="w-5 h-5 sm:w-6 sm:h-6 bg-gradient-to-r from-purple-500 to-teal-400 rounded flex items-center justify-center">
                    <span className="text-white text-xs font-bold">📅</span>
                  </div>
                  Cronograma del Plan
                </h4>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-gradient-to-r from-green-400 to-green-500 rounded-full shadow-sm"></div>
                    <span className="text-gray-600 font-medium">Con comidas</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-gray-300 rounded-full"></div>
                    <span className="text-gray-600 font-medium">Sin programar</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-gradient-to-r from-purple-400 to-purple-500 rounded-full shadow-sm"></div>
                    <span className="text-gray-600 font-medium">Seleccionado</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-2 sm:p-4">
              {/* Días de la semana - Más compacto */}
              <div className="grid grid-cols-7 gap-0.5 mb-2">
                {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((day, index) => (
                  <div key={day} className="text-center py-1">
                    <div className={`text-[10px] font-bold ${index === 0 || index === 6 ? 'text-orange-600' : 'text-gray-700'}`}>
                      {day}
                    </div>
                  </div>
                ))}
              </div>

              {/* Grid del calendario - Cuadros pequeños optimizados */}
              <div className="grid grid-cols-7 gap-0.5">
                {calendarDays.map((day) => {
                  const isSelected = selectedDay === day.dayNumber;
                  const hasComidas = day.comidas.length > 0;
                  const isWeekend = day.date.getDay() === 0 || day.date.getDay() === 6;
                  const completionPercentage = selectedDiet.objetivoCaloriasdiarias > 0 
                    ? Math.round((day.totalCalorias / selectedDiet.objetivoCaloriasdiarias) * 100) 
                    : 0;

                  return (
                    <button
                      key={day.dayNumber}
                      onClick={() => setSelectedDay(isSelected ? null : day.dayNumber)}
                      className={`relative w-full h-16 sm:h-20 p-1 rounded border transition-all duration-200 text-left hover:shadow-sm flex flex-col ${
                        isSelected 
                          ? 'border-purple-500 bg-gradient-to-b from-purple-100 to-purple-200 shadow-md scale-105' 
                          : hasComidas 
                            ? 'border-green-400 bg-gradient-to-b from-green-50 to-green-100 hover:border-green-500' 
                            : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      {/* Número del día - Más pequeño */}
                      <div className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold mb-1 flex-shrink-0 ${
                        isSelected 
                          ? 'bg-purple-600 text-white' 
                          : hasComidas 
                            ? 'bg-green-500 text-white' 
                            : 'bg-gray-400 text-white'
                      }`}>
                        {day.dayNumber}
                      </div>

                      {/* Fecha más compacta */}
                      <div className="text-[8px] text-gray-600 font-medium leading-none truncate">
                        {day.date.getDate()} {day.date.toLocaleDateString('es-ES', { month: 'short' }).slice(0, 3)}
                      </div>

                      {/* Día de la semana */}
                      <div className={`text-[8px] font-bold leading-none truncate ${
                        isWeekend ? 'text-orange-600' : 'text-gray-700'
                      }`}>
                        {day.date.toLocaleDateString('es-ES', { weekday: 'short' }).slice(0, 3)}
                      </div>

                      {/* Indicador visual simplificado */}
                      <div className="flex-1 flex flex-col items-center justify-center mt-1">
                        {hasComidas ? (
                          <div className="w-full space-y-1">
                            {/* Barra de progreso mini */}
                            <div className="w-full bg-gray-200 rounded-full h-0.5 overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all duration-300 ${
                                  completionPercentage >= 90 && completionPercentage <= 110 
                                    ? 'bg-green-500' 
                                    : completionPercentage < 90 
                                      ? 'bg-amber-500' 
                                      : 'bg-red-500'
                                }`}
                                style={{ width: `${Math.min(completionPercentage, 100)}%` }}
                              />
                            </div>

                            {/* Indicadores de comidas mini */}
                            <div className="flex justify-center space-x-0.5">
                              {day.comidas.slice(0, 4).map((comida: any, index: number) => (
                                <div
                                  key={index}
                                  className={`w-1 h-1 rounded-full ${
                                    comida.tipo === 'desayuno' ? 'bg-yellow-500' :
                                    comida.tipo === 'almuerzo' ? 'bg-orange-500' :
                                    comida.tipo === 'merienda' ? 'bg-pink-500' :
                                    'bg-blue-500'
                                  }`}
                                />
                              ))}
                            </div>

                            {/* Calorías compactas */}
                            <div className="text-center">
                              <div className="text-[8px] font-bold text-gray-700 leading-none">
                                {day.totalCalorias}
                              </div>
                              <div className="text-[7px] text-gray-500 leading-none">
                                cal
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center">
                            <div className="w-2 h-2 rounded-full bg-gray-300 mx-auto mb-1"></div>
                            <div className="text-[7px] text-gray-400 leading-none">
                              Sin plan
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Efecto de selección */}
                      {isSelected && (
                        <div className="absolute inset-0 rounded bg-purple-500 opacity-10 pointer-events-none"></div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Panel de detalles del día seleccionado - Optimizado para móvil */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg sm:rounded-xl border border-gray-200 shadow-sm overflow-hidden sticky top-6">
            {selectedDayData ? (
              <div className="h-full">
                {/* Header del panel - Optimizado para móvil */}
                <div className="bg-gradient-to-r from-purple-500 to-teal-400 p-3 sm:p-4 text-white">
                  <div className="flex items-center justify-between mb-2 sm:mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 sm:w-8 sm:h-8 bg-white/20 rounded-lg flex items-center justify-center">
                        <span className="font-bold text-xs sm:text-sm">{selectedDayData.dayNumber}</span>
                      </div>
                      <h4 className="font-bold text-base sm:text-lg">
                        Día {selectedDayData.dayNumber}
                      </h4>
                    </div>
                    <button
                      onClick={() => setSelectedDay(null)}
                      className="w-6 h-6 sm:w-8 sm:h-8 bg-white/20 rounded-lg flex items-center justify-center hover:bg-white/30 transition-colors"
                    >
                      <X className="h-3 w-3 sm:h-4 sm:w-4" />
                    </button>
                  </div>

                  <div className="text-white/90 text-sm mb-2">
                    {selectedDayData.date.toLocaleDateString('es-ES', { 
                      weekday: 'long',
                      day: 'numeric', 
                      month: 'long'
                    })}
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-2xl font-bold">{selectedDayData.totalCalorias}</div>
                      <div className="text-white/80 text-sm">calorías totales</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">
                        {Math.round((selectedDayData.totalCalorias / selectedDiet.objetivoCaloriasdiarias) * 100)}%
                      </div>
                      <div className="text-white/80 text-sm">del objetivo</div>
                    </div>
                  </div>
                </div>

                {/* Contenido del panel */}
                <div className="p-4">
                  {selectedDayData.comidas.length > 0 ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h5 className="font-bold text-gray-900">Comidas Programadas</h5>
                        <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-xs font-bold">
                          {selectedDayData.comidas.length} comidas
                        </span>
                      </div>

                      {selectedDayData.comidas.map((comida: any, index: number) => (
                        <div key={index} className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow">
                          {/* Header de la comida */}
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm ${
                                comida.tipo === 'desayuno' ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' :
                                comida.tipo === 'almuerzo' ? 'bg-gradient-to-r from-orange-400 to-orange-500' :
                                comida.tipo === 'merienda' ? 'bg-gradient-to-r from-pink-400 to-pink-500' :
                                'bg-gradient-to-r from-blue-400 to-blue-500'
                              }`}>
                                {comida.tipo === 'desayuno' ? '🌅' :
                                 comida.tipo === 'almuerzo' ? '☀️' :
                                 comida.tipo === 'merienda' ? '🥨' : '🌙'}
                              </div>
                              <div>
                                <span className="font-bold text-gray-900 capitalize text-sm">
                                  {comida.tipo}
                                </span>
                                <div className="text-xs text-gray-500">
                                  {comida.calorias} calorías
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="bg-white rounded-full px-2 py-1 border border-gray-200">
                                <span className="text-xs font-bold text-gray-700">{comida.calorias} cal</span>
                              </div>
                            </div>
                          </div>

                          {/* Nombre del platillo */}
                          <div className="mb-3">
                            <h6 className="font-bold text-gray-900 text-sm leading-tight">
                              {comida.nombre}
                            </h6>
                          </div>

                          {/* Macronutrientes */}
                          <div className="grid grid-cols-3 gap-2">
                            <div className="bg-white rounded-lg p-2 border border-gray-200 text-center">
                              <div className="text-sm font-bold text-blue-600">{comida.proteinas}g</div>
                              <div className="text-xs text-blue-500">Proteínas</div>
                            </div>
                            <div className="bg-white rounded-lg p-2 border border-gray-200 text-center">
                              <div className="text-sm font-bold text-green-600">{comida.carbohidratos}g</div>
                              <div className="text-xs text-green-500">Carbohidratos</div>
                            </div>
                            <div className="bg-white rounded-lg p-2 border border-gray-200 text-center">
                              <div className="text-sm font-bold text-orange-600">{comida.grasas}g</div>
                              <div className="text-xs text-orange-500">Grasas</div>
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Resumen nutricional del día */}
                      <div className="bg-gradient-to-r from-purple-50 to-teal-50 rounded-lg p-4 border border-purple-200">
                        <h6 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                          <Target className="h-4 w-4 text-purple-500" />
                          Resumen Nutricional
                        </h6>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="text-center">
                            <div className="text-lg font-bold text-purple-600">
                              {selectedDayData.comidas.reduce((sum: number, c: any) => sum + (c.proteinas || 0), 0)}g
                            </div>
                            <div className="text-xs text-purple-500 font-medium">Proteínas totales</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-teal-600">
                              {selectedDayData.comidas.reduce((sum: number, c: any) => sum + (c.carbohidratos || 0), 0)}g
                            </div>
                            <div className="text-xs text-teal-500 font-medium">Carbohidratos totales</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-orange-600">
                              {selectedDayData.comidas.reduce((sum: number, c: any) => sum + (c.grasas || 0), 0)}g
                            </div>
                            <div className="text-xs text-orange-500 font-medium">Grasas totales</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-green-600">
                              {Math.round((selectedDayData.totalCalorias / selectedDiet.objetivoCaloriasdiarias) * 100)}%
                            </div>
                            <div className="text-xs text-green-500 font-medium">Objetivo alcanzado</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Utensils className="h-8 w-8 text-gray-400" />
                      </div>
                      <h5 className="font-bold text-gray-900 mb-2">Sin comidas programadas</h5>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        Este día no tiene comidas asignadas en el plan nutricional base.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="h-8 w-8 text-purple-500" />
                </div>
                <h4 className="font-bold text-gray-900 mb-2">
                  Selecciona un día
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed px-4">
                  Haz clic en cualquier día del calendario para ver el plan nutricional detallado y los macronutrientes.
                </p>
                <div className="mt-4 p-3 bg-gradient-to-r from-purple-50 to-teal-50 rounded-lg border border-purple-200 mx-4">
                  <p className="text-xs text-purple-700 font-medium">
                    💡 Los días con fondo verde tienen comidas programadas
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Componente para vista semanal mejorada y profesional
function WeeklyView({ selectedDiet }: { selectedDiet: any }) {
  const comidas = selectedDiet.comidas ?
    (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
     JSON.parse(selectedDiet.comidas || '[]')) : [];

  // Calcular estadísticas generales del plan
  const totalComidasPlan = comidas.length;
  const diasConComidas = new Set(comidas.map((c: any) => c.dia)).size;
  const promedioCalorias = Math.round(comidas.reduce((sum: number, c: any) => sum + (c.calorias || 0), 0) / Math.max(diasConComidas, 1));
  const distribucionTipos = tiposComida.map(tipo => ({
    tipo,
    cantidad: comidas.filter((c: any) => c.tipo === tipo).length,
    porcentaje: Math.round((comidas.filter((c: any) => c.tipo === tipo).length / totalComidasPlan) * 100) || 0
  }));

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header mejorado con información del plan */}
      <div className="text-center mb-4 sm:mb-6">
        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4 shadow-lg">
          <Activity className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
        </div>
        <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">📊 Vista Semanal Profesional</h3>
        <p className="text-gray-600 text-sm px-4">Plan nutricional base que se repetirá según la duración seleccionada</p>
      </div>

      {/* Panel de estadísticas generales optimizado para móvil */}
      <div className="bg-gradient-to-br from-gray-50 to-purple-50 rounded-xl p-4 sm:p-6 border border-purple-200 mb-4 sm:mb-6">
        <h4 className="font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
          <div className="w-5 h-5 sm:w-6 sm:h-6 bg-gradient-to-r from-purple-500 to-teal-400 rounded-full flex items-center justify-center">
            <span className="text-white text-xs font-bold">📈</span>
          </div>
          Resumen Ejecutivo del Plan
        </h4>

        {/* Grid de métricas responsivo */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4 mb-4">
          <div className="bg-white rounded-lg p-3 sm:p-4 text-center border border-gray-200 shadow-sm">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <Utensils className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600" />
            </div>
            <div className="text-sm sm:text-lg font-bold text-blue-600">{totalComidasPlan}</div>
            <div className="text-xs text-gray-600">Comidas totales</div>
          </div>
          <div className="bg-white rounded-lg p-3 sm:p-4 text-center border border-gray-200 shadow-sm">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-green-600" />
            </div>
            <div className="text-sm sm:text-lg font-bold text-green-600">{diasConComidas}/7</div>
            <div className="text-xs text-gray-600">Días activos</div>
          </div>
          <div className="bg-white rounded-lg p-3 sm:p-4 text-center border border-gray-200 shadow-sm">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <Target className="h-3 w-3 sm:h-4 sm:w-4 text-orange-600" />
            </div>
            <div className="text-sm sm:text-lg font-bold text-orange-600">{promedioCalorias}</div>
            <div className="text-xs text-gray-600">Cal promedio</div>
          </div>
          <div className="bg-white rounded-lg p-3 sm:p-4 text-center border border-gray-200 shadow-sm">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-purple-600" />
            </div>
            <div className="text-sm sm:text-lg font-bold text-purple-600">
              {Math.round((diasConComidas / 7) * 100)}%
            </div>
            <div className="text-xs text-gray-600">Completitud</div>
          </div>
        </div>

        {/* Distribución de tipos de comida */}
        <div className="bg-white rounded-lg p-3 sm:p-4 border border-gray-200">
          <h5 className="font-medium text-gray-900 mb-3 text-sm">Distribución por tipo de comida:</h5>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            {distribucionTipos.map(({ tipo, cantidad, porcentaje }) => (
              <div key={tipo} className="text-center">
                <div className="text-sm font-bold text-gray-900 mb-1">{cantidad}</div>
                <div className="text-xs text-gray-600 capitalize mb-1">{tipo}</div>
                <div className={`w-full h-1.5 rounded-full overflow-hidden ${
                  tipo === 'desayuno' ? 'bg-yellow-200' :
                  tipo === 'almuerzo' ? 'bg-orange-200' :
                  tipo === 'merienda' ? 'bg-pink-200' : 'bg-blue-200'
                }`}>
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${
                      tipo === 'desayuno' ? 'bg-yellow-500' :
                      tipo === 'almuerzo' ? 'bg-orange-500' :
                      tipo === 'merienda' ? 'bg-pink-500' : 'bg-blue-500'
                    }`}
                    style={{ width: `${porcentaje}%` }}
                  />
                </div>
                <div className="text-xs text-gray-500 mt-1">{porcentaje}%</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lista de días con diseño profesional y optimizado para móvil */}
      <div className="space-y-3 sm:space-y-4">
        {diasSemana.filter((dia) => {
          const comidasDelDia = comidas.filter((c: any) => c.dia === dia.id);
          return comidasDelDia.length > 0;
        }).map((dia) => {
          const comidasDelDia = comidas.filter((c: any) => c.dia === dia.id);
          const totalCalorias = comidasDelDia.reduce((total: number, c: any) => total + (c.calorias || 0), 0);
          const porcentajeObjetivo = Math.round((totalCalorias / selectedDiet.objetivoCaloriasdiarias) * 100);
          const isWeekend = dia.id === 6 || dia.id === 7; // Sábado y Domingo

          return (
            <Card key={dia.id} className="overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-white">
              {/* Header del día mejorado */}
              <div className={`${isWeekend ? 
                'bg-gradient-to-r from-orange-500 to-red-500' : 
                'bg-gradient-to-r from-purple-500 to-teal-400'
              } p-3 sm:p-4 text-white relative overflow-hidden`}>

                {/* Efectos decorativos de fondo */}
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-2 right-2 w-12 h-12 sm:w-16 sm:h-16 bg-white rounded-full blur-2xl"></div>
                  <div className="absolute bottom-1 left-1 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full blur-xl"></div>
                </div>

                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-2 sm:mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 backdrop-blur rounded-full flex items-center justify-center shadow-lg">
                        <span className="text-white font-bold text-sm sm:text-lg">{dia.id}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-white text-base sm:text-lg leading-tight">
                          {dia.nombre}
                          {isWeekend && <span className="ml-2 text-xs opacity-90">🏖️ Fin de semana</span>}
                        </h4>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-xs sm:text-sm text-white/90 mt-1">
                          <span className="flex items-center gap-1">
                            <Utensils className="h-3 w-3" />
                            {comidasDelDia.length} comidas
                          </span>
                          <span className="hidden sm:inline">•</span>
                          <span className={`font-medium flex items-center gap-1 ${
                            porcentajeObjetivo >= 90 && porcentajeObjetivo <= 110 ? 'text-green-200' : 
                            porcentajeObjetivo < 90 ? 'text-yellow-200' : 'text-red-200'
                          }`}>
                            <Target className="h-3 w-3" />
                            {porcentajeObjetivo}% objetivo
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl sm:text-2xl font-bold text-white">{totalCalorias}</div>
                      <div className="text-xs sm:text-sm text-white/80">calorías</div>
                    </div>
                  </div>

                  {/* Barra de progreso calórico */}
                  <div className="w-full bg-white/20 backdrop-blur rounded-full h-1.5 sm:h-2 overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        porcentajeObjetivo >= 90 && porcentajeObjetivo <= 110 
                          ? 'bg-green-400' 
                          : porcentajeObjetivo < 90 
                            ? 'bg-yellow-400' 
                            : 'bg-red-400'
                      }`}
                      style={{ width: `${Math.min(porcentajeObjetivo, 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Contenido del día optimizado para móvil */}
              <CardContent className="p-3 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {tiposComida.map((tipo) => {
                    const comida = comidasDelDia.find((c: any) => c.tipo === tipo);
                    const iconoComida = {
                      desayuno: "🌅",
                      almuerzo: "🌞", 
                      merienda: "🥨",
                      cena: "🌙"
                    }[tipo];

                    const colorComida = {
                      desayuno: "from-yellow-400 to-orange-500",
                      almuerzo: "from-orange-400 to-red-500",
                      merienda: "from-pink-400 to-purple-500",
                      cena: "from-blue-400 to-indigo-500"
                    }[tipo];

                    return (
                      <div 
                        key={tipo} 
                        className={`relative rounded-xl border-2 transition-all duration-200 hover:scale-[1.02] ${
                          comida 
                            ? "bg-gradient-to-br from-white to-gray-50 border-gray-200 hover:border-purple-300 hover:shadow-lg" 
                            : "bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200 border-dashed"
                        }`}
                      >
                        {/* Header de la comida con gradiente */}
                        <div className={`bg-gradient-to-r ${colorComida} p-2 sm:p-3 rounded-t-lg`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">{iconoComida}</span>
                              <h6 className="font-bold text-white capitalize text-xs sm:text-sm">{tipo}</h6>
                            </div>
                            {comida && (
                              <div className="bg-white/20 backdrop-blur px-2 py-1 rounded-full">
                                <span className="text-white text-xs font-bold">{comida.calorias} cal</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Contenido de la comida */}
                        <div className="p-3 sm:p-4">
                          {comida ? (
                            <div className="space-y-3">
                              {/* Nombre del platillo */}
                              <div>
                                <p className="font-bold text-gray-900 text-sm leading-tight line-clamp-2">
                                  {comida.nombre}
                                </p>
                              </div>

                              {/* Macronutrientes en grid */}
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className="bg-blue-50 rounded-lg p-2 text-center border border-blue-100">
                                  <div className="font-bold text-blue-700">{comida.proteinas}g</div>
                                  <div className="text-blue-600">Proteínas</div>
                                </div>
                                <div className="bg-green-50 rounded-lg p-2 text-center border border-green-100">
                                  <div className="font-bold text-green-700">{comida.carbohidratos}g</div>
                                  <div className="text-green-600">Carbohidratos</div>
                                </div>
                                <div className="bg-orange-50 rounded-lg p-2 text-center border border-orange-100">
                                  <div className="font-bold text-orange-700">{comida.grasas}g</div>
                                  <div className="text-orange-600">Grasas</div>
                                </div>
                                <div className="bg-purple-50 rounded-lg p-2 text-center border border-purple-100">
                                  <div className="font-bold text-purple-700">{comida.calorias}</div>
                                  <div className="text-purple-600">Calorías</div>
                                </div>
                              </div>

                              {/* Indicador de densidad nutricional */}
                              <div className="flex items-center gap-2 text-xs">
                                <span className="text-gray-600">Densidad:</span>
                                <div className="flex-1 bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                  <div 
                                    className="h-full bg-gradient-to-r from-green-400 to-green-500 rounded-full transition-all duration-300"
                                    style={{ 
                                      width: `${Math.min(((comida.proteinas * 4 + comida.carbohidratos * 4 + comida.grasas * 9) / Math.max(comida.calorias, 1)) * 100, 100)}%` 
                                    }}
                                  />
                                </div>
                                <span className="text-gray-500 font-medium">
                                  {Math.round(((comida.proteinas * 4 + comida.carbohidratos * 4 + comida.grasas * 9) / Math.max(comida.calorias, 1)) * 100)}%
                                </span>
                              </div>

                              {/* Ingredientes preview si están disponibles */}
                              {comida.ingredientes && comida.ingredientes.length > 0 && (
                                <div className="bg-gray-50 rounded-lg p-2 border border-gray-200">
                                  <p className="text-xs text-gray-700 line-clamp-2">
                                    <span className="font-medium">Ingredientes:</span> {
                                      Array.isArray(comida.ingredientes) 
                                        ? comida.ingredientes.slice(0, 3).join(", ") + (comida.ingredientes.length > 3 ? "..." : "")
                                        : comida.ingredientes.toString().substring(0, 50) + "..."
                                    }
                                  </p>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="text-center py-4 sm:py-6">
                              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-2">
                                <Utensils className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
                              </div>
                              <p className="text-xs sm:text-sm text-gray-500 font-medium">Sin programar</p>
                              <p className="text-xs text-gray-400 mt-1">Agrega una comida</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Resumen nutricional del día */}
                <div className="mt-4 sm:mt-6 bg-gradient-to-r from-gray-50 to-purple-50 rounded-lg p-3 sm:p-4 border border-purple-200">
                  <div className="flex items-center justify-between">
                    <div className="grid grid-cols-3 gap-4 flex-1">
                      <div className="text-center">
                        <div className="text-sm sm:text-lg font-bold text-blue-600">
                          {comidasDelDia.reduce((sum, c) => sum + (c.proteinas || 0), 0)}g
                        </div>
                        <div className="text-xs text-blue-500 font-medium">Proteínas totales</div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm sm:text-lg font-bold text-green-600">
                          {comidasDelDia.reduce((sum, c) => sum + (c.carbohidratos || 0), 0)}g
                        </div>
                        <div className="text-xs text-green-500 font-medium">Carbohidratos totales</div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm sm:text-lg font-bold text-orange-600">
                          {comidasDelDia.reduce((sum, c) => sum + (c.grasas || 0), 0)}g
                        </div>
                        <div className="text-xs text-orange-500 font-medium">Grasas totales</div>
                      </div>
                    </div>
                    <div className="ml-4 text-center">
                      <div className={`text-lg sm:text-xl font-bold ${
                        porcentajeObjetivo >= 90 && porcentajeObjetivo <= 110 ? 'text-green-600' : 
                        porcentajeObjetivo < 90 ? 'text-amber-600' : 'text-red-600'
                      }`}>
                        {porcentajeObjetivo}%
                      </div>
                      <div className="text-xs text-gray-500 font-medium">Objetivo alcanzado</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Mensaje cuando no hay días programados */}
      {diasSemana.filter((dia) => {
        const comidasDelDia = comidas.filter((c: any) => c.dia === dia.id);
        return comidasDelDia.length > 0;
      }).length === 0 && (
        <div className="text-center py-8 sm:py-12">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar className="h-8 w-8 sm:h-10 sm:w-10 text-gray-400" />
          </div>
          <h4 className="font-bold text-gray-900 mb-2 text-lg sm:text-xl">Plan semanal vacío</h4>
          <p className="text-gray-600 text-sm leading-relaxed max-w-md mx-auto">
            Este plan nutricional no tiene comidas programadas para ningún día de la semana. 
            Utiliza el modo de edición para agregar comidas.
          </p>
        </div>
      )}
    </div>
  );
}

// Componente para vista detallada optimizada para móviles
function DetailedView({ selectedDiet }: { selectedDiet: any }) {
  const comidas = selectedDiet.comidas ?
    (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
     JSON.parse(selectedDiet.comidas || '[]')) : [];

  // Agrupar comidas por día para una mejor organización
  const comidasPorDia = comidas.reduce((acc: any, comida: any) => {
    if (!acc[comida.dia]) {
      acc[comida.dia] = [];
    }
    acc[comida.dia].push(comida);
    return acc;
  }, {});

  // Calcular estadísticas generales
  const totalCalorias = comidas.reduce((sum: number, c: any) => sum + (c.calorias || 0), 0);
  const totalProteinas = comidas.reduce((sum: number, c: any) => sum + (c.proteinas || 0), 0);
  const totalCarbohidratos = comidas.reduce((sum: number, c: any) => sum + (c.carbohidratos || 0), 0);
  const totalGrasas = comidas.reduce((sum: number, c: any) => sum + (c.grasas || 0), 0);
  const promedioDiario = Math.round(totalCalorias / Object.keys(comidasPorDia).length) || 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header con diseño profesional optimizado para móvil */}
      <div className="text-center mb-4 sm:mb-6">
        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4 shadow-lg">
          <Eye className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
        </div>
        <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">Vista Detallada Completa</h3>
        <p className="text-gray-600 text-sm px-4">Análisis completo del plan nutricional por comidas</p>
      </div>

      {/* Estadísticas generales del plan optimizadas para móvil */}
      <div className="bg-gradient-to-br from-gray-50 to-purple-50 rounded-xl p-4 sm:p-6 border border-purple-200 mb-4 sm:mb-6">
        <h4 className="font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
          <div className="w-5 h-5 sm:w-6 sm:h-6 bg-gradient-to-r from-purple-500 to-teal-400 rounded-full flex items-center justify-center">
            <span className="text-white text-xs font-bold">📊</span>
          </div>
          Resumen Nutricional General
        </h4>

        {/* Grid responsivo para estadísticas */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-4">
          <div className="bg-white rounded-lg p-3 sm:p-4 text-center border border-gray-200 shadow-sm">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <Target className="h-3 w-3 sm:h-4 sm:w-4 text-purple-600" />
            </div>
            <div className="text-sm sm:text-lg font-bold text-purple-600">{totalCalorias}</div>
            <div className="text-xs text-gray-600">Cal totales</div>
          </div>
          <div className="bg-white rounded-lg p-3 sm:p-4 text-center border border-gray-200 shadow-sm">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <Dumbbell className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600" />
            </div>
            <div className="text-sm sm:text-lg font-bold text-blue-600">{totalProteinas}g</div>
            <div className="text-xs text-gray-600">Proteínas</div>
          </div>
          <div className="bg-white rounded-lg p-3 sm:p-4 text-center border border-gray-200 shadow-sm">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <Apple className="h-3 w-3 sm:h-4 sm:w-4 text-green-600" />
            </div>
            <div className="text-sm sm:text-lg font-bold text-green-600">{totalCarbohidratos}g</div>
            <div className="text-xs text-gray-600">Carbohidratos</div>
          </div>
          <div className="bg-white rounded-lg p-3 sm:p-4 text-center border border-gray-200 shadow-sm">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <Utensils className="h-3 w-3 sm:h-4 sm:w-4 text-orange-600" />
            </div>
            <div className="text-sm sm:text-lg font-bold text-orange-600">{totalGrasas}g</div>
            <div className="text-xs text-gray-600">Grasas</div>
          </div>
          <div className="bg-white rounded-lg p-3 sm:p-4 text-center border border-gray-200 shadow-sm col-span-2 sm:col-span-1">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <Activity className="h-3 w-3 sm:h-4 sm:w-4 text-teal-600" />
            </div>
            <div className="text-sm sm:text-lg font-bold text-teal-600">{promedioDiario}</div>
            <div className="text-xs text-gray-600">Cal/día promedio</div>
          </div>
        </div>
      </div>

      {/* Comidas organizadas por días optimizadas para móvil */}
      <div className="space-y-4 sm:space-y-6">
        {Object.keys(comidasPorDia)
          .sort((a, b) => Number(a) - Number(b))
          .map((dia) => {
            const diaInfo = diasSemana.find(d => d.id === Number(dia));
            const comidasDelDia = comidasPorDia[dia];
            const caloriasDia = comidasDelDia.reduce((sum: number, c: any) => sum + (c.calorias || 0), 0);
            const porcentajeObjetivo = Math.round((caloriasDia / selectedDiet.objetivoCaloriasdiarias) * 100);

            return (
              <div key={dia} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                {/* Header del día optimizado para móvil */}
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200 p-3 sm:p-4">
                  <div className="flex items-center justify-between mb-2 sm:mb-3">
                    <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-purple-500 to-teal-400 rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
                        <span className="text-white font-bold text-sm sm:text-lg">{dia}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-gray-900 text-sm sm:text-lg leading-tight">{diaInfo?.nombre}</h4>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-600 mt-1">
                          <span className="whitespace-nowrap">{comidasDelDia.length} comidas</span>
                          <span className="hidden sm:inline">•</span>
                          <span className={`font-medium whitespace-nowrap ${
                            porcentajeObjetivo >= 90 && porcentajeObjetivo <= 110 ? 'text-green-600' : 
                            porcentajeObjetivo < 90 ? 'text-amber-600' : 'text-red-600'
                          }`}>
                            {porcentajeObjetivo}% objetivo
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-2">
                      <div className="text-lg sm:text-2xl font-bold text-gray-900">{caloriasDia}</div>
                      <div className="text-xs sm:text-sm text-gray-600">calorías</div>
                    </div>
                  </div>

                  {/* Barra de progreso del día */}
                  <div className="w-full bg-gray-200 rounded-full h-1.5 sm:h-2 overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${
                        porcentajeObjetivo >= 90 && porcentajeObjetivo <= 110 
                          ? 'bg-gradient-to-r from-green-400 to-green-500' 
                          : porcentajeObjetivo < 90 
                            ? 'bg-gradient-to-r from-amber-400 to-amber-500' 
                            : 'bg-gradient-to-r from-red-400 to-red-500'
                      }`}
                      style={{ width: `${Math.min(porcentajeObjetivo, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Comidas del día optimizadas para móvil */}
                <div className="p-3 sm:p-6">
                  <div className="space-y-4 sm:space-y-6">
                    {comidasDelDia
                      .sort((a: any, b: any) => {
                        const orden = { desayuno: 1, almuerzo: 2, merienda: 3, cena: 4 };
                        return orden[a.tipo as keyof typeof orden] - orden[b.tipo as keyof typeof orden];
                      })
                      .map((comida: any, index: number) => {
                        const iconoComida = {
                          desayuno: "🌅",
                          almuerzo: "🌞", 
                          merienda: "🥨",
                          cena: "🌙"
                        }[comida.tipo];

                        const colorComida = {
                          desayuno: "from-yellow-400 to-orange-500",
                          almuerzo: "from-orange-400 to-red-500", 
                          merienda: "from-pink-400 to-purple-500",
                          cena: "from-blue-400 to-indigo-500"
                        }[comida.tipo];

                        return (
                          <div key={index} className="bg-gradient-to-br from-gray-50 to-white rounded-xl p-3 sm:p-6 border border-gray-200 shadow-sm">
                            {/* Header de la comida optimizado para móvil */}
                            <div className="flex flex-col sm:flex-row sm:items-start gap-3 mb-3 sm:mb-4">
                              <div className="flex items-center gap-3">
                                <div className={`w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br ${colorComida} rounded-xl flex items-center justify-center shadow-lg flex-shrink-0`}>
                                  <span className="text-white text-lg sm:text-2xl">{iconoComida}</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h5 className="font-bold text-gray-900 text-sm sm:text-lg mb-1 leading-tight">{comida.nombre}</h5>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant="outline" className="capitalize text-xs bg-white">
                                      {comida.tipo}
                                    </Badge>
                                    <span className="text-xs font-medium text-gray-700">{comida.calorias} calorías</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Macronutrientes en grid optimizado para móvil */}
                            <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-3 sm:mb-4">
                              <div className="bg-white rounded-lg p-2 sm:p-3 border border-blue-200 text-center">
                                <div className="text-sm sm:text-lg font-bold text-blue-600">{comida.proteinas}g</div>
                                <div className="text-xs text-blue-500 font-medium">Proteínas</div>
                              </div>
                              <div className="bg-white rounded-lg p-2 sm:p-3 border border-green-200 text-center">
                                <div className="text-sm sm:text-lg font-bold text-green-600">{comida.carbohidratos}g</div>
                                <div className="text-xs text-green-500 font-medium">Carbohidratos</div>
                              </div>
                              <div className="bg-white rounded-lg p-2 sm:p-3 border border-orange-200 text-center">
                                <div className="text-sm sm:text-lg font-bold text-orange-600">{comida.grasas}g</div>
                                <div className="text-xs text-orange-500 font-medium">Grasas</div>
                              </div>
                            </div>

                            {/* Ingredientes optimizados para móvil */}
                            {comida.ingredientes && comida.ingredientes.length > 0 && (
                              <div className="mb-3 sm:mb-4">
                                <h6 className="font-semibold text-gray-900 mb-2 flex items-center gap-2 text-sm sm:text-base">
                                  <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                                    <span className="text-white text-xs">🥬</span>
                                  </div>
                                  Ingredientes principales
                                </h6>
                                <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                                  <p className="text-xs sm:text-sm text-green-800 leading-relaxed break-words">
                                    {Array.isArray(comida.ingredientes) 
                                      ? comida.ingredientes.join(", ")
                                      : comida.ingredientes
                                    }
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Instrucciones de preparación optimizadas para móvil */}
                            {comida.instrucciones && (
                              <div>
                                <h6 className="font-semibold text-gray-900 mb-2 flex items-center gap-2 text-sm sm:text-base">
                                  <div className="w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center">
                                    <span className="text-white text-xs">👨‍🍳</span>
                                  </div>
                                  Instrucciones de preparación
                                </h6>
                                <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
                                  <p className="text-xs sm:text-sm text-purple-800 leading-relaxed whitespace-pre-line break-words">
                                    {comida.instrucciones}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            );
          })}
      </div>

      {/* Resumen final profesional optimizado para móvil */}
      <div className="bg-gradient-to-br from-teal-50 to-blue-50 rounded-xl p-4 sm:p-6 border border-teal-200">
        <h4 className="font-bold text-teal-900 mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
          <div className="w-5 h-5 sm:w-6 sm:h-6 bg-gradient-to-r from-teal-500 to-blue-400 rounded-full flex items-center justify-center">
            <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-white" />
          </div>
          Resumen del Plan Completo
        </h4>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-center">
          <div>
            <div className="text-xl sm:text-2xl font-bold text-teal-600">{comidas.length}</div>
            <div className="text-xs sm:text-sm text-teal-700 font-medium">Comidas totales</div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-blue-600">{Object.keys(comidasPorDia).length}</div>
            <div className="text-xs sm:text-sm text-blue-700 font-medium">Días programados</div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-purple-600">{promedioDiario}</div>
            <div className="text-xs sm:text-sm text-purple-700 font-medium">Cal promedio/día</div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-green-600">
              {Math.round((promedioDiario / selectedDiet.objetivoCaloriasdiarias) * 100)}%
            </div>
            <div className="text-xs sm:text-sm text-green-700 font-medium">Adherencia objetivo</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Schema para asignación de dieta
const asignacionSchema = z.object({
  usuarioId: z.number(),
  dietaId: z.number(),
  fechaInicio: z.date().optional(),
  fechaFin: z.date().optional()
});

// Tipos de comida para cada día
const tiposComida = ["desayuno", "almuerzo", "merienda", "cena"] as const;
const diasSemana = [
  { id: 1, nombre: "Lunes" },
  { id: 2, nombre: "Martes" },
  { id: 3, nombre: "Miércoles" },
  { id: 4, nombre: "Jueves" },
  { id: 5, nombre: "Viernes" },
  { id: 6, nombre: "Sábado" },
  { id: 7, nombre: "Domingo" }
];

// Componente profesional para asignación de dietas con diseño mejorado
function ProfessionalAssignmentModal({ 
  selectedDiet, 
  usuarios, 
  asignaciones,
  selectedUsers, 
  setSelectedUsers, 
  onClose, 
  onAssign,
  onUnassign 
}: {
  selectedDiet: any;
  usuarios: any[];
  asignaciones: any[];
  selectedUsers: number[];
  setSelectedUsers: (users: number[]) => void;
  onClose: () => void;
  onAssign: (userIds: number[]) => Promise<void>;
  onUnassign: (userIds: number[]) => Promise<void>;
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'assign' | 'manage'>('assign');
  const [filterBy, setFilterBy] = useState<'all' | 'objective' | 'activity'>('all');

  // Obtener usuarios ya asignados a esta dieta
  const usuariosAsignados = asignaciones
    .filter((a: any) => a.dietaId === selectedDiet?.id && a.activa)
    .map((a: any) => a.usuarioId);

  // Filtrar usuarios disponibles con lógica mejorada
  const usuariosDisponibles = usuarios.filter((u: any) => {
    if (u.rol !== 'usuario' || usuariosAsignados.includes(u.id)) return false;

    const matchesSearch = u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         u.email.toLowerCase().includes(searchTerm.toLowerCase());

    if (filterBy === 'objective') {
      return matchesSearch && ['perder_peso', 'ganar_masa'].includes(u.objetivo);
    } else if (filterBy === 'activity') {
      return matchesSearch && ['medio', 'alto', 'muy_activo'].includes(u.nivelActividad);
    }

    return matchesSearch;
  });

  // Usuarios actualmente asignados con filtro
  const usuariosConDieta = usuarios.filter((u: any) => 
    usuariosAsignados.includes(u.id) &&
    (u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
     u.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleAssign = async () => {
    if (selectedUsers.length === 0) {
      toast({
        title: "⚠️ Selección requerida",
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      await onAssign(selectedUsers);
      toast({
        title: "✅ Dieta asignada exitosamente",
        description: `La dieta "${selectedDiet?.nombre}" ha sido asignada a ${selectedUsers.length} usuario(s)`,
      });
      setSelectedUsers([]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUnassign = async () => {
    if (selectedUsers.length === 0) {
      toast({
        title: "⚠️ Selección requerida", 
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      await onUnassign(selectedUsers);
      toast({
        title: "✅ Dieta desasignada exitosamente",
        description: `La dieta ha sido removida de ${selectedUsers.length} usuario(s)`,
      });
      setSelectedUsers([]);
    } finally {
      setIsProcessing(false);
    }
  };

  const getObjectiveIcon = (objetivo: string) => {
    switch (objetivo) {
      case 'perder_peso': return '🔥';
      case 'ganar_masa': return '💪';
      case 'mantenimiento': return '⚖️';
      default: return '🎯';
    }
  };

  const getActivityColor = (nivel: string) => {
    switch (nivel) {
      case 'bajo': return 'bg-gray-100 text-gray-700 border-gray-300';
      case 'medio': return 'bg-blue-100 text-blue-700 border-blue-300';
      case 'alto': return 'bg-green-100 text-green-700 border-green-300';
      case 'muy_activo': return 'bg-purple-100 text-purple-700 border-purple-300';
      default: return 'bg-gray-100 text-gray-500 border-gray-300';
    }
  };

  const getCompatibilityScore = (usuario: any) => {
    let score = 0;
    const dietObjective = selectedDiet?.objetivoCaloriasdiarias || 2000;

    // Compatibilidad por objetivo
    if (usuario.objetivo === 'perder_peso' && dietObjective < 1800) score += 3;
    else if (usuario.objetivo === 'ganar_masa' && dietObjective > 2200) score += 3;
    else if (usuario.objetivo === 'mantenimiento' && dietObjective >= 1800 && dietObjective <= 2200) score += 3;
    else score += 1;

    // Compatibilidad por nivel de actividad
    if (usuario.nivelActividad === 'muy_activo' && dietObjective > 2000) score += 2;
    else if (usuario.nivelActividad === 'medio' && dietObjective >= 1600 && dietObjective <= 2200) score += 2;
    else score += 1;

    return Math.min(score, 5);
  };

  const getCompatibilityBadge = (score: number) => {
    if (score >= 4) return { text: 'Alta Compatibilidad', class: 'bg-green-500 text-white' };
    if (score >= 3) return { text: 'Media Compatibilidad', class: 'bg-yellow-500 text-white' };
    return { text: 'Baja Compatibilidad', class: 'bg-red-500 text-white' };
  };

  return (
    <div className="flex flex-col h-full w-full bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header profesional mejorado */}
      <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 p-4 pt-8 sm:p-6 sm:pt-6 text-white relative overflow-hidden flex-shrink-0">
        {/* Efectos decorativos mejorados */}
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-4 right-4 w-24 h-24 bg-white rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-2 left-2 w-20 h-20 bg-pink-200 rounded-full blur-2xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 w-16 h-16 bg-blue-200 rounded-full blur-xl animate-pulse delay-500"></div>
        </div>

        <div className="relative z-10">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-start gap-4 flex-1 min-w-0">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-3xl flex items-center justify-center flex-shrink-0 shadow-lg">
                <Users className="h-8 w-8 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-2xl font-bold mb-3 leading-tight">Gestión de Asignaciones</h3>
                <div className="bg-white/20 backdrop-blur rounded-lg p-3 border border-white/30">
                  <p className="text-white/95 text-sm font-medium leading-tight line-clamp-2">
                    📋 "{selectedDiet?.nombre}"
                  </p>
                  <p className="text-white/80 text-xs mt-1">
                    {selectedDiet?.descripcion && selectedDiet.descripcion.length > 60 
                      ? selectedDiet.descripcion.substring(0, 60) + "..." 
                      : selectedDiet?.descripcion
                    }
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-12 h-12 bg-white/15 backdrop-blur hover:bg-white/25 rounded-full flex items-center justify-center transition-all duration-300 flex-shrink-0 hover:scale-110 shadow-lg"
            >
              <X className="w-6 h-6 text-white" />
            </button>
          </div>

          {/* Información de la dieta mejorada */}
          <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-5 border border-white/30 shadow-lg">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Target className="h-6 w-6 text-white" />
                </div>
                <div className="text-xl font-bold">{selectedDiet?.objetivoCaloriasdiarias}</div>
                <div className="text-white/90 text-xs font-medium">Calorías/día</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                <div className="text-xl font-bold">{selectedDiet?.duracionDias || 7}</div>
                <div className="text-white/90 text-xs font-medium">Días de plan</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
                <div className="text-xl font-bold">{usuariosAsignados.length}</div>
                <div className="text-white/90 text-xs font-medium">Ya asignados</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Plus className="h-6 w-6 text-white" />
                </div>
                <div className="text-xl font-bold">{usuariosDisponibles.length}</div>
                <div className="text-white/90 text-xs font-medium">Disponibles</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navegación por pestañas mejorada */}
      <div className="bg-white/80 backdrop-blur border-b border-gray-200 px-4 sm:px-6 shadow-sm">
        <div className="flex">
          <button
            onClick={() => {
              setActiveTab('assign');
              setSelectedUsers([]);
              setSearchTerm('');
            }}
            className={`flex-1 py-5 px-6 text-sm font-semibold border-b-3 transition-all duration-300 relative ${
              activeTab === 'assign'
                ? 'border-indigo-500 text-indigo-600 bg-white shadow-sm'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-3">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                activeTab === 'assign' ? 'bg-indigo-100' : 'bg-gray-100'
              }`}>
                <Plus className={`h-4 w-4 ${activeTab === 'assign' ? 'text-indigo-600' : 'text-gray-500'}`} />
              </div>
              <div className="text-left">
                <div className="font-bold">Asignar Nuevos</div>
                <div className="text-xs opacity-75">{usuariosDisponibles.length} disponibles</div>
              </div>
            </div>
            {activeTab === 'assign' && (
              <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-indigo-500 rounded-t-full"></div>
            )}
          </button>
          <button
            onClick={() => {
              setActiveTab('manage');
              setSelectedUsers([]);
              setSearchTerm('');
            }}
            className={`flex-1 py-5 px-6 text-sm font-semibold border-b-3 transition-all duration-300 relative ${
              activeTab === 'manage'
                ? 'border-purple-500 text-purple-600 bg-white shadow-sm'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-3">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                activeTab === 'manage' ? 'bg-purple-100' : 'bg-gray-100'
              }`}>
                <Users className={`h-4 w-4 ${activeTab === 'manage' ? 'text-purple-600' : 'text-gray-500'}`} />
              </div>
              <div className="text-left">
                <div className="font-bold">Gestionar Asignados</div>
                <div className="text-xs opacity-75">{usuariosConDieta.length} asignados</div>
              </div>
            </div>
            {activeTab === 'manage' && (
              <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-purple-500 rounded-t-full"></div>
            )}
          </button>
        </div>
      </div>

      {/* Barra de búsqueda y filtros mejorada */}
      <div className="p-4 sm:p-6 bg-white/90 backdrop-blur border-b border-gray-200">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Búsqueda mejorada */}
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Buscar por nombre, email o características..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-12 border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-xl text-base bg-white/80 backdrop-blur"
            />
          </div>

          {/* Filtros mejorados */}
          {activeTab === 'assign' && (
            <div className="flex gap-3">
              <Select value={filterBy} onValueChange={(value: any) => setFilterBy(value)}>
                <SelectTrigger className="w-52 h-12 border-gray-300 rounded-xl bg-white/80 backdrop-blur">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los usuarios</SelectItem>
                  <SelectItem value="objective">Con objetivos específicos</SelectItem>
                  <SelectItem value="activity">Alta actividad física</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const compatibles = usuariosDisponibles
                    .filter(u => getCompatibilityScore(u) >= 4)
                    .map(u => u.id);
                  setSelectedUsers(compatibles);
                }}
                className="h-12 px-4 border-gray-300 rounded-xl hover:bg-indigo-50"
              >
                <Target className="h-4 w-4 mr-2" />
                Solo compatibles
              </Button>
            </div>
          )}
        </div>

        {/* Estadísticas de filtrado mejoradas */}
        <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-gray-200">
          <div className="text-sm text-gray-700 font-medium">
            📊 <span className="font-bold text-indigo-600">
              {activeTab === 'assign' ? usuariosDisponibles.length : usuariosConDieta.length}
            </span> usuarios {activeTab === 'assign' ? 'disponibles' : 'asignados'}
          </div>
          {searchTerm && (
            <div className="text-sm bg-indigo-100 text-indigo-700 px-3 py-2 rounded-full border border-indigo-200">
              🔍 Filtrado por: "{searchTerm}"
            </div>
          )}
          {filterBy !== 'all' && activeTab === 'assign' && (
            <div className="text-sm bg-purple-100 text-purple-700 px-3 py-2 rounded-full border border-purple-200">
              🎯 {filterBy === 'objective' ? 'Objetivos específicos' : 'Alta actividad'}
            </div>
          )}
          {selectedUsers.length > 0 && (
            <div className="text-sm bg-green-100 text-green-700 px-3 py-2 rounded-full border border-green-200 font-medium">
              ✅ {selectedUsers.length} seleccionado{selectedUsers.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </div>

      {/* Contenido principal mejorado */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-gradient-to-br from-white to-gray-50" style={{
        WebkitOverflowScrolling: 'touch',
        overscrollBehavior: 'contain'
      }}>
        {activeTab === 'assign' ? (
          <div className="space-y-6">
            {/* Header de asignación mejorado */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg">
                    <Plus className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-gray-900">Usuarios Disponibles</h4>
                    <p className="text-gray-600 text-sm">
                      Selecciona usuarios para asignar la dieta. Los más compatibles aparecen primero.
                    </p>
                  </div>
                </div>
                {selectedUsers.length > 0 && (
                  <div className="bg-indigo-100 text-indigo-800 px-4 py-2 rounded-xl border border-indigo-200 font-medium">
                    {selectedUsers.length} seleccionado{selectedUsers.length !== 1 ? 's' : ''}
                  </div>
                )}
              </div>

              {usuariosDisponibles.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (selectedUsers.length === usuariosDisponibles.length) {
                        setSelectedUsers([]);
                      } else {
                        setSelectedUsers(usuariosDisponibles.map(u => u.id));
                      }
                    }}
                    className="border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    {selectedUsers.length === usuariosDisponibles.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const compatibles = usuariosDisponibles
                        .filter(u => getCompatibilityScore(u) >= 4)
                        .map(u => u.id);
                      setSelectedUsers(compatibles);
                    }}
                    className="border-green-300 text-green-700 hover:bg-green-50"
                  >
                    <Target className="h-4 w-4 mr-2" />
                    Solo alta compatibilidad
                  </Button>
                </div>
              )}
            </div>

            {/* Lista de usuarios disponibles mejorada */}
            {usuariosDisponibles.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {usuariosDisponibles
                  .map(u => ({ ...u, compatibility: getCompatibilityScore(u) }))
                  .sort((a, b) => b.compatibility - a.compatibility)
                  .map((usuario: any) => {
                    const compatibilityBadge = getCompatibilityBadge(usuario.compatibility);

                    return (
                      <div
                        key={usuario.id}
                        className={`p-5 rounded-2xl border-2 transition-all duration-300 cursor-pointer hover:shadow-lg transform hover:scale-[1.02] ${
                          selectedUsers.includes(usuario.id)
                            ? 'border-indigo-500 bg-gradient-to-br from-indigo-50 to-blue-50 shadow-lg scale-[1.02]'
                            : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-md'
                        }`}
                        onClick={() => {
                          if (selectedUsers.includes(usuario.id)) {
                            setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                          } else {
                            setSelectedUsers([...selectedUsers, usuario.id]);
                          }
                        }}
                      >
                        <div className="flex items-start gap-4">
                          <div className="relative">
                            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                              {usuario.nombre.charAt(0).toUpperCase()}
                            </div>
                            {selectedUsers.includes(usuario.id) && (
                              <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white">
                                <Check className="h-3 w-3 text-white" />
                              </div>
                            )}
                            <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${compatibilityBadge.class}`}>
                              {usuario.compatibility}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1 min-w-0">
                                <h5 className="font-bold text-gray-900 truncate text-lg">{usuario.nombre}</h5>
                                <p className="text-sm text-gray-600 truncate">{usuario.email}</p>
                              </div>
                              <div className={`text-xs px-2 py-1 rounded-full font-medium ${compatibilityBadge.class}`}>
                                {compatibilityBadge.text}
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex items-center gap-3">
                                <span className="text-xl">{getObjectiveIcon(usuario.objetivo)}</span>
                                <div className="flex-1">
                                  <span className="text-sm text-gray-700 font-medium capitalize">
                                    {usuario.objetivo?.replace('_', ' ') || 'Sin objetivo definido'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <Activity className="h-4 w-4 text-gray-500" />
                                <span className={`text-xs px-3 py-1 rounded-full border font-medium ${getActivityColor(usuario.nivelActividad)}`}>
                                  {usuario.nivelActividad || 'No definido'}
                                </span>
                                {usuario.peso && (
                                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                                    {usuario.peso}kg
                                  </span>
                                )}
                              </div>

                              {usuario.experiencia && (
                                <div className="flex items-center gap-3">
                                  <Dumbbell className="h-4 w-4 text-gray-500" />
                                  <span className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full capitalize font-medium">
                                    {usuario.experiencia}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Users className="w-10 h-10 text-gray-400" />
                </div>
                <h5 className="text-xl font-bold text-gray-900 mb-3">
                  {searchTerm ? 'No se encontraron usuarios' : 'Todos los usuarios ya tienen esta dieta'}
                </h5>
                <p className="text-gray-600 max-w-md mx-auto leading-relaxed">
                  {searchTerm 
                    ? 'Intenta con otro término de búsqueda o ajusta los filtros para encontrar usuarios específicos.'
                    : 'Todos los usuarios disponibles ya tienen esta dieta asignada. Revisa la pestaña "Gestionar Asignados" para ver los usuarios con esta dieta.'
                  }
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header de gestión mejorado */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                    <Users className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-gray-900">Usuarios con Dieta Asignada</h4>
                    <p className="text-gray-600 text-sm">
                      Gestiona los usuarios que actualmente tienen esta dieta nutricional.
                    </p>
                  </div>
                </div>
                {selectedUsers.length > 0 && (
                  <div className="bg-red-100 text-red-800 px-4 py-2 rounded-xl border border-red-200 font-medium">
                    {selectedUsers.length} para desasignar
                  </div>
                )}
              </div>

              {usuariosConDieta.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (selectedUsers.length === usuariosConDieta.length) {
                        setSelectedUsers([]);
                      } else {
                        setSelectedUsers(usuariosConDieta.map(u => u.id));
                      }
                    }}
                    className="border-purple-300 text-purple-700 hover:bg-purple-50"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    {selectedUsers.length === usuariosConDieta.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
                  </Button>
                </div>
              )}
            </div>

            {/* Lista de usuarios asignados mejorada */}
            {usuariosConDieta.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {usuariosConDieta.map((usuario: any) => {
                  const asignacion = asignaciones.find((a: any) => 
                    a.dietaId === selectedDiet?.id && a.usuarioId === usuario.id && a.activa
                  );
                  const diasAsignados = asignacion 
                    ? Math.floor((new Date().getTime() - new Date(asignacion.fechaAsignacion).getTime()) / (1000 * 60 * 60 * 24))
                    : 0;

                  return (
                    <div
                      key={usuario.id}
                      className={`p-5 rounded-2xl border-2 transition-all duration-300 cursor-pointer hover:shadow-lg transform hover:scale-[1.02] ${
                        selectedUsers.includes(usuario.id)
                          ? 'border-red-500 bg-gradient-to-br from-red-50 to-pink-50 shadow-lg scale-[1.02]'
                          : 'border-gray-200 bg-white hover:border-red-300 hover:shadow-md'
                      }`}
                      onClick={() => {
                        if (selectedUsers.includes(usuario.id)) {
                          setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                        } else {
                          setSelectedUsers([...selectedUsers, usuario.id]);
                        }
                      }}
                    >
                      <div className="flex items-start gap-4">
                        <div className="relative">
                          <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-teal-600 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                            {usuario.nombre.charAt(0).toUpperCase()}
                          </div>
                          {selectedUsers.includes(usuario.id) && (
                            <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white">
                              <X className="h-3 w-3 text-white" />
                            </div>
                          )}
                          <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white">
                            <Check className="h-3 w-3 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1 min-w-0">
                              <h5 className="font-bold text-gray-900 truncate text-lg">{usuario.nombre}</h5>
                              <p className="text-sm text-gray-600 truncate">{usuario.email}</p>
                            </div>
                            <div className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium border border-green-200">
                              ✓ Asignado
                            </div>
                          </div>

                          <div className="space-y-3">
                            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-green-600" />
                                <span className="text-sm font-medium text-green-800">
                                  Asignado hace {diasAsignados} día{diasAsignados !== 1 ? 's' : ''}
                                </span>
                              </div>
                              <div className="text-xs text-green-600 mt-1">
                                Desde {asignacion ? new Date(asignacion.fechaAsignacion).toLocaleDateString('es-ES') : 'N/A'}
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="text-xl">{getObjectiveIcon(usuario.objetivo)}</span>
                              <span className="text-sm text-gray-700 font-medium capitalize">
                                {usuario.objetivo?.replace('_', ' ') || 'Sin objetivo definido'}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <Activity className="h-4 w-4 text-gray-500" />
                              <span className={`text-xs px-3 py-1 rounded-full border font-medium ${getActivityColor(usuario.nivelActividad)}`}>
                                {usuario.nivelActividad || 'No definido'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Users className="w-10 h-10 text-gray-400" />
                </div>
                <h5 className="text-xl font-bold text-gray-900 mb-3">
                  {searchTerm ? 'No se encontraron usuarios asignados' : 'Ningún usuario tiene esta dieta asignada'}
                </h5>
                <p className="text-gray-600 max-w-md mx-auto leading-relaxed">
                  {searchTerm 
                    ? 'Intenta con otro término de búsqueda para encontrar usuarios específicos.'
                    : 'Esta dieta no tiene usuarios asignados aún. Utiliza la pestaña "Asignar Nuevos" para comenzar a asignar esta dieta.'
                  }
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer con acciones mejorado */}
      {selectedUsers.length > 0 && (
        <div className="bg-white/95 backdrop-blur border-t border-gray-200 p-4 sm:p-6 flex-shrink-0 shadow-lg">
          <div className="bg-gradient-to-r from-gray-50 to-white rounded-2xl p-4 border border-gray-200">
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="flex-1 text-center sm:text-left">
                <div className="text-sm font-medium text-gray-900">
                  {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''} seleccionado{selectedUsers.length !== 1 ? 's' : ''}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  {activeTab === 'assign' 
                    ? 'La dieta se asignará inmediatamente tras confirmar'
                    : 'Los usuarios serán desasignados de esta dieta'
                  }
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setSelectedUsers([])}
                  className="px-6 border-gray-300 hover:bg-gray-50"
                >
                  Cancelar selección
                </Button>
                {activeTab === 'assign' ? (
                  <Button
                    onClick={handleAssign}
                    disabled={isProcessing}
                    className="px-6 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white shadow-lg"
                  >
                    {isProcessing ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Asignando...
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Asignar a {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''}
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    onClick={handleUnassign}
                    disabled={isProcessing}
                    className="px-6 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white shadow-lg"
                  >
                    {isProcessing ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Desasignando...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4 mr-2" />
                        Desasignar de {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''}
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}