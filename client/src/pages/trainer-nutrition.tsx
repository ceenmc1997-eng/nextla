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
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-purple-500 to-teal-400 rounded-xl flex items-center justify-center shadow-md">
                        <span className="text-white font-bold text-sm sm:text-lg">{dia}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-gray-900 text-sm sm:text-lg truncate">{diaInfo?.nombre}</h4>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-600">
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
                    <div className="text-right flex-shrink-0">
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
                          <div key={index} className="bg-gradient-to-br from-gray-50 to-white rounded-xl p-4 sm:p-6 border border-gray-200 shadow-sm">
                            {/* Header de la comida optimizado para móvil */}
                            <div className="flex items-start gap-3 sm:gap-4 mb-3 sm:mb-4">
                              <div className={`w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br ${colorComida} rounded-xl flex items-center justify-center shadow-lg flex-shrink-0`}>
                                <span className="text-white text-lg sm:text-2xl">{iconoComida}</span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="mb-2 sm:mb-3">
                                  <h5 className="font-bold text-gray-900 text-base sm:text-lg mb-1 leading-tight break-words">{comida.nombre}</h5>
                                  <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <Badge variant="outline" className="capitalize text-xs bg-white">
                                      {comida.tipo}
                                    </Badge>
                                    <span className="text-xs sm:text-sm font-medium text-gray-700">{comida.calorias} calorías</span>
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

export default function TrainerNutrition() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados del diálogo
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedDiet, setSelectedDiet] = useState<any>(null);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [editingDiet, setEditingDiet] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  // Estados para la creación de dietas
  const [activeDay, setActiveDay] = useState(1);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [activeMealType, setActiveMealType] = useState<"desayuno" | "almuerzo" | "merienda" | "cena">("desayuno");
  const [planSemanal, setPlanSemanal] = useState<Map<string, z.infer<typeof comidaSchema>>>(new Map());
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;

  // Estados para modal de confirmación de edición
  const [showEditConfirmDialog, setShowEditConfirmDialog] = useState(false);
  const [editConfirmData, setEditConfirmData] = useState<{
    diaEditado: number;
    otrosDiasConComidas: number[];
    onConfirm: (aplicarATodos: boolean) => void;
  } | null>(null);

  // Estados para comida actual
  const [currentComida, setCurrentComida] = useState<Partial<z.infer<typeof comidaSchema>>>({
    tipo: "desayuno",
    calorias: 0,
    proteinas: 0,
    carbohidratos: 0,
    grasas: 0,
    ingredientes: [],
    nombre: "",
    instrucciones: "",
    dia: 1
  });
  const [ingredienteActual, setIngredienteActual] = useState("");

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: dietas = [], isLoading: dietasLoading, error: dietasError } = useQuery({
    queryKey: ["/api/dietas"],
    queryFn: async () => {
      console.log("Fetching dietas for trainer...");
      const response = await fetch("/api/dietas", {
        credentials: "include"
      });
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      console.log("Dietas received:", data);
      return Array.isArray(data) ? data : [];
    },
    enabled: !!user && user.rol === "entrenador",
    staleTime: 30 * 1000, // 30 segundos - más frecuente para ver cambios
    gcTime: 5 * 60 * 1000, // 5 minutos
    retry: 2,
    refetchOnWindowFocus: true, // Refrescar cuando se enfoca la ventana
    refetchOnMount: true // Siempre refrescar al montar
  });

  const { data: usuarios = [], isLoading: usuariosLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    queryFn: async () => {
      const response = await fetch("/api/usuarios", {
        credentials: "include"
      });
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      return response.json();
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    retry: 2
  });

  // Query para obtener asignaciones de dietas
  const { data: asignaciones = [], isLoading: asignacionesLoading } = useQuery({
    queryKey: ["/api/dietas/asignaciones"],
    queryFn: async () => {
      const response = await fetch("/api/dietas/asignaciones", {
        credentials: "include"
      });
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      return response.json();
    },
    enabled: !!user && user.rol === "entrenador",
    staleTime: 30 * 1000,
    retry: 2
  });

  // Schema específico para el formulario (sin el campo comidas requerido)
  const dietFormSchema = insertDietaSchema.omit({ comidas: true, creadoPor: true }).extend({
    duracionDias: z.number().min(1, "La duración debe ser mayor a 0").refine(
      (val) => val === 15 || val === 30,
      "La duración debe ser 15 o 30 días"
    )
  });

  // Forms
  const dietForm = useForm<Omit<InsertDieta, 'comidas' | 'creadoPor'>>({
    resolver: zodResolver(dietFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivoCaloriasdiarias: 2000,
      duracionDias: 15
    },
    mode: "onChange" // Cambiar a onChange para validación en tiempo real
  });

  const assignForm = useForm<z.infer<typeof asignacionSchema>>({
    resolver: zodResolver(asignacionSchema),
    defaultValues: {
      usuarioId: 0,
      dietaId: 0
    }
  });

  // Mutations
  const createDietMutation = useMutation({
    mutationFn: async (data: InsertDieta) => {
      console.log("Enviando datos de dieta:", data);

      try {
        const response = await fetch("/api/dietas", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(data)
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();
        console.log("Respuesta del servidor:", result);
        return result;
      } catch (error) {
        console.error("Error en la petición:", error);
        throw error;
      }
    },
    onSuccess: (newDiet) => {
      console.log("Dieta creada exitosamente:", newDiet);

      // Análisis del plan creado
      const comidas = newDiet.comidas || [];
      const diasUnicos = new Set(comidas.map((c: any) => c.dia)).size;
      const duracion = newDiet.duracionDias || 15;

      toast({
        title: "✅ Dieta creada exitosamente",
        description: `Plan de ${duracion} días con ${comidas.length} comidas distribuidas en ${diasUnicos} días únicos. ¡Lista para asignar!`
      });

      // Invalidar las queries para refrescar la lista de dietas
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] }).catch(console.error);
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/stats"] }).catch(console.error);

      // Refetch manual para asegurar que los datos se actualicen
      queryClient.refetchQueries({ queryKey: ["/api/dietas"] }).catch(console.error);

      resetForm();
    },
    onError: (error: any) => {
      console.error("Error creating diet:", error);
      toast({
        title: "❌ Error al crear dieta",
        description: error.message || "No se pudo crear la dieta. Por favor intenta de nuevo.",
        variant: "destructive"
      });
    }
  });

  const assignDietMutation = useMutation({
    mutationFn: async (data: z.infer<typeof asignacionSchema>) => {
      // Si hay usuarios seleccionados múltiples, asignar a cada uno
      if (selectedUsers.length > 0) {
        const promises = selectedUsers.map(async usuarioId => {
          const response = await fetch("/api/dietas/asignar", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              ...data,
              usuarioId
            })
          });

          if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
          }

          return response.json();
        });
        return Promise.all(promises);
      } else {
        // Asignación individual
        const response = await fetch("/api/dietas/asignar", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(data)
        });

        if (!response.ok) {
          throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        return response.json();
      }
    },
    onSuccess: () => {
      const count = selectedUsers.length > 0 ? selectedUsers.length : 1;
      toast({
        title: "✅ Dieta asignada",
        description: `La dieta ha sido asignada exitosamente a ${count} usuario(s)`
      });
      setShowAssignDialog(false);
      setSelectedUsers([]);
      assignForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo asignar la dieta",
        variant: "destructive"
      });
    }
  });

  const updateDietMutation = useMutation({
    mutationFn: async (data: InsertDieta & { id: number }) => {
      console.log("Actualizando dieta con ID:", data.id);
      console.log("Datos a enviar:", data);

      const response = await fetch(`/api/dietas/${data.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          nombre: data.nombre,
          descripcion: data.descripcion,
          objetivoCaloriasdiarias: data.objetivoCaloriasdiarias,
          duracionDias: data.duracionDias,
          comidas: data.comidas
        })
      });

      console.log("Respuesta del servidor:", response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("Error del servidor:", errorData);
        throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      console.log("Respuesta exitosa:", result);
      return result;
    },
    onSuccess: (result) => {
      console.log("Dieta actualizada exitosamente en el cliente:", result);
      toast({
        title: "✅ Dieta actualizada",
        description: "La dieta ha sido actualizada exitosamente"
      });
      // Invalidar y refrescar la cache de dietas
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      queryClient.refetchQueries({ queryKey: ["/api/dietas"] });
      // Resetear formulario completamente incluyendo el modo de edición
      resetForm(true);
    },
    onError: (error: any) => {
      console.error("Error actualizando dieta en el cliente:", error);
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo actualizar la dieta",
        variant: "destructive"
      });
    }
  });

  const deleteDietMutation = useMutation({
    mutationFn: async (dietId: number) => {
      console.log("Eliminando dieta:", dietId);

      const response = await fetch(`/api/dietas/${dietId}`, {
        method: "DELETE",
        credentials: "include"
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "✅ Dieta eliminada",
        description: "La dieta ha sido eliminada exitosamente"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      queryClient.refetchQueries({ queryKey: ["/api/dietas"] });
      setShowDeleteDialog(false);
      setSelectedDiet(null);
      console.log("Dieta eliminada exitosamente");
    },
    onError: (error: any) => {
      console.error("Error deleting diet:", error);
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo eliminar la dieta",
        variant: "destructive"
      });
    }
  });

  // Funciones auxiliares
  const resetForm = (cancelarEdicion = true) => {
    console.log("=== RESETEANDO FORMULARIO ===");
    console.log("Cancelar edición:", cancelarEdicion);

    // Primero cerrar el modal
    setShowCreateDialog(false);

    // Luego resetear todos los estados en la próxima tick
    setTimeout(() => {
      // Solo resetear modo de edición si se cancela explícitamente
      if (cancelarEdicion) {
        console.log("Cancelando modo de edición");
        setIsEditMode(false);
        setEditingDiet(null);
      } else {
        console.log("Manteniendo estado de edición");
      }

      // Reset form con valores por defecto - preservar duración si está en modo edición
      const currentDuracion = isEditMode && editingDiet ? editingDiet.duracionDias : 15;
      dietForm.reset({
        nombre: "",
        descripcion: "",
        objetivoCaloriasdiarias: 2000,
        duracionDias: currentDuracion || 15
      });

      setPlanSemanal(new Map());
      setActiveDay(1);
      setSelectedDays([]);
      setActiveMealType("desayuno");
      setCurrentStep(1);

      // Reset currentComida con todos los campos
      const resetFields: any = {
        tipo: "desayuno",
        calorias: 0,
        proteinas: 0,
        carbohidratos: 0,
        grasas: 0,
        ingredientes: [],
        nombre: "",
        instrucciones: "",
        dia: 1
      };

      // Limpiar campos específicos del plan completo
      tiposComida.forEach(tipo => {
        resetFields[`${tipo}_nombre`] = "";
        resetFields[`${tipo}_calorias`] = 0;
        resetFields[`${tipo}_proteinas`] = 0;
        resetFields[`${tipo}_carbohidratos`] = 0;
        resetFields[`${tipo}_grasas`] = 0;
        resetFields[`${tipo}_ingredientes`] = "";
        resetFields[`${tipo}_instrucciones`] = "";
      });

      setCurrentComida(resetFields);

      console.log("Formulario reseteado completamente");
    }, 100);
  };

  const addIngrediente = () => {
    if (ingredienteActual.trim()) {
      setCurrentComida(prev => ({
        ...prev,
        ingredientes: [...(prev.ingredientes || []), ingredienteActual.trim()]
      }));
      setIngredienteActual("");
    }
  };

  const removeIngrediente = (index: number) => {
    setCurrentComida(prev => ({
      ...prev,
      ingredientes: prev.ingredientes?.filter((_, i) => i !== index) || []
    }));
  };

  const toggleDaySelection = (dayId: number) => {
    setSelectedDays(prev => 
      prev.includes(dayId) 
        ? prev.filter(d => d !== dayId)
        : [...prev, dayId]
    );
  };

  const assignToSelectedDays = () => {
    if (selectedDays.length === 0) {
      toast({
        title: "⚠️ Datos incompletos",
        description: "Por favor selecciona al menos un día",
        variant: "destructive"
      });
      return;
    }

    // Verificar que al menos una comida tenga datos
    const hasAnyMealData = tiposComida.some(tipo => 
      (currentComida as any)[`${tipo}_nombre`] && 
      (currentComida as any)[`${tipo}_calorias`]
    );

    if (!hasAnyMealData) {
      toast({
        title: "⚠️ Datos incompletos",
        description: "Por favor completa al menos una comida (nombre y calorías)",
        variant: "destructive"
      });
      return;
    }

    // Detectar si hay días que ya tienen comidas programadas
    const diasConComidasExistentes = selectedDays.filter(dia => 
      tiposComida.some(tipo => getComidaFromPlan(dia, tipo))
    );

    const diasVacios = selectedDays.filter(dia => 
      !tiposComida.some(tipo => getComidaFromPlan(dia, tipo))
    );

    // Función para procesar los días finales - declarada antes de ser usada
    const procesarDiasFinales = (diasFinales: number[], modoActualizacion: string) => {
      console.log("=== EJECUTANDO procesarDiasFinales ===");
      console.log("Días finales:", diasFinales);
      console.log("Modo actualización:", modoActualizacion);
      console.log("Current comida data:", currentComida);

      const newPlan = new Map(planSemanal);
      const diasTexto = diasFinales.map(dia => diasSemana.find(d => d.id === dia)?.nombre).join(", ");
      let comidasCreadas = 0;
      let comidasActualizadas = 0;

      diasFinales.forEach(dia => {
        tiposComida.forEach(tipoComida => {
          // Solo crear la comida si tiene datos
          if ((currentComida as any)[`${tipoComida}_nombre`]) {
            const key = `${dia}-${tipoComida}`;
            const ingredientesArray = (currentComida as any)[`${tipoComida}_ingredientes`] 
              ? (currentComida as any)[`${tipoComida}_ingredientes`].split(',').map((i: string) => i.trim()).filter(Boolean)
              : [];

            const comidaCompleta = {
              nombre: (currentComida as any)[`${tipoComida}_nombre`] || "",
              tipo: tipoComida,
              calorias: (currentComida as any)[`${tipoComida}_calorias`] || 0,
              proteinas: (currentComida as any)[`${tipoComida}_proteinas`] || 0,
              carbohidratos: (currentComida as any)[`${tipoComida}_carbohidratos`] || 0,
              grasas: (currentComida as any)[`${tipoComida}_grasas`] || 0,
              ingredientes: ingredientesArray,
              instrucciones: (currentComida as any)[`${tipoComida}_instrucciones`] || "",
              dia: dia
            } as z.infer<typeof comidaSchema>;

            console.log(`Creando/actualizando comida para día ${dia}, tipo ${tipoComida}:`, comidaCompleta);

            // Verificar si ya existía la comida
            const existeComida = newPlan.has(key);
            newPlan.set(key, comidaCompleta);

            if (existeComida) {
              comidasActualizadas++;
            } else {
              comidasCreadas++;
            }
          }
        });
      });

      console.log("Plan anterior size:", planSemanal.size);
      console.log("Plan nuevo size:", newPlan.size);
      console.log("Comidas creadas:", comidasCreadas);
      console.log("Comidas actualizadas:", comidasActualizadas);

      // Actualizar el estado del plan semanal
      setPlanSemanal(newPlan);

      // Reset form - limpiar todos los campos del plan completo
      const resetFields: any = {
        tipo: activeMealType,
        calorias: 0,
        proteinas: 0,
        carbohidratos: 0,
        grasas: 0,
        ingredientes: [],
        nombre: "",
        instrucciones: "",
        dia: activeDay
      };

      // Limpiar campos específicos del plan completo
      tiposComida.forEach(tipo => {
        resetFields[`${tipo}_nombre`] = "";
        resetFields[`${tipo}_calorias`] = 0;
        resetFields[`${tipo}_proteinas`] = 0;
        resetFields[`${tipo}_carbohidratos`] = 0;
        resetFields[`${tipo}_grasas`] = 0;
        resetFields[`${tipo}_ingredientes`] = "";
        resetFields[`${tipo}_instrucciones`] = "";
      });

      setCurrentComida(resetFields);
      setSelectedDays([]);

      // Mensaje diferenciado según el modo de actualización
      let mensaje = "";
      if (modoActualizacion === "actualizar_uno") {
        mensaje = `Se ha actualizado específicamente "${diasTexto}" con ${comidasActualizadas + comidasCreadas} comidas`;
      } else if (modoActualizacion === "actualizar_todos") {
        mensaje = `Se han aplicado los cambios a ${diasFinales.length} días: ${diasTexto}`;
      } else if (comidasCreadas > 0 && comidasActualizadas > 0) {
        mensaje = `Se han creado ${comidasCreadas} comidas nuevas y actualizado ${comidasActualizadas} comidas existentes para: ${diasTexto}`;
      } else if (comidasCreadas > 0) {
        mensaje = `Se han creado ${comidasCreadas} comidas para: ${diasTexto}`;
      } else if (comidasActualizadas > 0) {
        mensaje = `Se han actualizado ${comidasActualizadas} comidas para: ${diasTexto}`;
      }

      toast({
        title: "✅ Plan procesado exitosamente",
        description: `${mensaje}. Los cambios han sido aplicados correctamente.`
      });

      console.log("=== FIN procesarDiasFinales ===");
    };

    // NUEVA LÓGICA: Validar intención de edición
    let diasFinales = [...selectedDays];
    let modoActualizacion = "crear"; // "crear", "actualizar_uno", "actualizar_todos"

    // Caso 1: Solo hay 1 día seleccionado y tiene comidas existentes (edición específica)
    if (selectedDays.length === 1 && diasConComidasExistentes.length === 1) {
      const diaEditado = selectedDays[0];
      const diaInfo = diasSemana.find(d => d.id === diaEditado);

      // Verificar si hay otros días con comidas en el plan
      const otrosDiasConComidas = Array.from(new Set(Array.from(planSemanal.values()).map(c => c.dia)))
        .filter(dia => dia !== diaEditado);

      if (otrosDiasConComidas.length > 0) {
        // Hay otros días con comidas, mostrar modal de confirmación profesional
        setEditConfirmData({
          diaEditado,
          otrosDiasConComidas,
          onConfirm: (aplicarATodos: boolean) => {
            console.log("=== CONFIRMACIÓN RECIBIDA ===");
            console.log("Aplicar a todos:", aplicarATodos);

            let diasParaProcesar: number[];
            let modo: string;

            if (aplicarATodos) {
              // Actualizar todos los días con comidas
              diasParaProcesar = [diaEditado, ...otrosDiasConComidas];
              modo = "actualizar_todos";

              toast({
                title: "📋 Aplicando a múltiples días",
                description: `Los cambios se aplicarán a ${diasParaProcesar.length} días: ${diasParaProcesar.map(d => diasSemana.find(ds => ds.id === d)?.nombre).join(", ")}`,
              });
            } else {
              // Solo actualizar el día específico
              diasParaProcesar = [diaEditado];
              modo = "actualizar_uno";

              toast({
                title: "🎯 Edición específica",
                description: `Los cambios se aplicarán solo a ${diaInfo?.nombre}`,
              });
            }

            console.log("Procesando días:", diasParaProcesar);
            console.log("Modo:", modo);

            // Ejecutar el procesamiento inmediatamente
            procesarDiasFinales(diasParaProcesar, modo);
          }
        });
        setShowEditConfirmDialog(true);
        return; // Salir aquí para esperar la confirmación del usuario
      } else {
        modoActualizacion = "actualizar_uno";
        diasFinales = [selectedDays[0]];
      }
    }
    // Caso 2: Múltiples días seleccionados con comidas existentes
    else if (selectedDays.length > 1 && diasConComidasExistentes.length > 0) {
      // Usar el modal profesional también para múltiples días
      const diaEjemplo = diasConComidasExistentes[0]; // Tomar el primer día como ejemplo

      setEditConfirmData({
        diaEditado: diaEjemplo,
        otrosDiasConComidas: diasConComidasExistentes.slice(1), // Los demás días
        onConfirm: (aplicarATodos: boolean) => {
          console.log("=== CONFIRMACIÓN MÚLTIPLES DÍAS ===");
          console.log("Aplicar a todos:", aplicarATodos);

          let diasParaProcesar: number[];
          let modo: string;

          if (aplicarATodos) {
            // Sobrescribir todos los días seleccionados
            diasParaProcesar = selectedDays;
            modo = "actualizar_todos";

            toast({
              title: "⚠️ Sobrescribiendo múltiples días",
              description: `Los cambios se aplicarán a TODOS los ${selectedDays.length} días seleccionados`,
            });
          } else {
            // Solo procesar días vacíos
            if (diasVacios.length === 0) {
              toast({
                title: "ℹ️ Sin cambios",
                description: "Todos los días seleccionados ya tienen comidas. No se realizaron cambios.",
              });
              return;
            }
            diasParaProcesar = diasVacios;
            modo = "crear";

            toast({
              title: "📝 Días filtrados",
              description: `Se aplicarán las comidas solo a los ${diasVacios.length} días vacíos`,
            });
          }

          console.log("Procesando días múltiples:", diasParaProcesar);
          console.log("Modo:", modo);

          // Ejecutar el procesamiento
          procesarDiasFinales(diasParaProcesar, modo);
        }
      });
      setShowEditConfirmDialog(true);
      return; // Salir aquí para esperar la confirmación del usuario
    }

    // Procesar directamente si no necesita confirmación especial
    console.log("=== PROCESAMIENTO DIRECTO ===");
    console.log("Días finales:", diasFinales);
    console.log("Modo:", modoActualizacion);
    procesarDiasFinales(diasFinales, modoActualizacion);
  };

  const saveComidaToPlan = () => {
    if (!currentComida.nombre || !currentComida.tipo || !currentComida.dia) {
      toast({
        title: "⚠️ Datos incompletos",
        description: "Por favor completa todos los campos obligatorios",
        variant: "destructive"
      });
      return;
    }

    const key = `${currentComida.dia}-${currentComida.tipo}`;
    const comidaCompleta = {
      ...currentComida,
      calorias: currentComida.calorias || 0,
      proteinas: currentComida.proteinas || 0,
      carbohidratos: currentComida.carbohidratos || 0,
      grasas: currentComida.grasas || 0,
      ingredientes: currentComida.ingredientes || [],
      instrucciones: currentComida.instrucciones || "",
      dia: activeDay,
      tipo: activeMealType
    } as z.infer<typeof comidaSchema>;

    const newPlan = new Map(planSemanal);
    newPlan.set(key, comidaCompleta);
    setPlanSemanal(newPlan);

    // Reset current meal form
    setCurrentComida({
      tipo: activeMealType,
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: [],
      nombre: "",
      instrucciones: "",
      dia: activeDay
    });

    toast({
      title: "✅ Comida guardada",
      description: `${comidaCompleta.nombre} ha sido agregada al plan del ${diasSemana.find(d => d.id === activeDay)?.nombre}`
    });
  };

  const removeComidaFromPlan = (dia: number, tipo: string) => {
    const key = `${dia}-${tipo}`;
    const newPlan = new Map(planSemanal);
    newPlan.delete(key);
    setPlanSemanal(newPlan);
  };

  const getComidaFromPlan = (dia: number, tipo: string) => {
    const key = `${dia}-${tipo}`;
    return planSemanal.get(key);
  };

  const getTotalCaloriasDia = (dia: number) => {
    return tiposComida.reduce((total, tipo) => {
      const comida = getComidaFromPlan(dia, tipo);
      return total + (comida?.calorias || 0);
    }, 0);
  };

  const getTotalCaloriasSemana = () => {
    return Array.from(planSemanal.values()).reduce((total, comida) => total + comida.calorias, 0);
  };

  // Función para generar plan completo según duración
  const generarPlanCompleto = (planSemanalBase: Map<string, z.infer<typeof comidaSchema>>, duracion: number) => {
    console.log("=== GENERANDO PLAN COMPLETO ===");
    console.log("Duración seleccionada:", duracion, "días");
    console.log("Plan semanal base:", planSemanalBase);

    const comidasCompletas: z.infer<typeof comidaSchema>[] = [];
    const comidasBase = Array.from(planSemanalBase.values());

    if (duracion === 15) {
      // 15 días: 3 semanas de días hábiles (lunes a viernes)
      console.log("Generando plan de 15 días (3 semanas, L-V)");

      let diaContador = 1;
      for (let semana = 1; semana <= 3; semana++) {
        // Para cada semana, solo procesar días hábiles (1-5 = lunes a viernes)
        for (let diaSemana = 1; diaSemana <= 5; diaSemana++) {
          const comidasDelDia = comidasBase.filter(c => c.dia === diaSemana);

          comidasDelDia.forEach(comida => {
            comidasCompletas.push({
              ...comida,
              dia: diaContador
            });
          });

          diaContador++;
          if (diaContador > 15) break;
        }
        if (diaContador > 15) break;
      }
    } else if (duracion === 30) {
      // 30 días: 4 semanas completas (lunes a domingo)
      console.log("Generando plan de 30 días (4 semanas completas)");

      for (let diaActual = 1; diaActual <= 30; diaActual++) {
        // Calcular el día de la semana (1-7) basado en el día actual
        const diaSemana = ((diaActual - 1) % 7) + 1;

        const comidasDelDia = comidasBase.filter(c => c.dia === diaSemana);

        comidasDelDia.forEach(comida => {
          comidasCompletas.push({
            ...comida,
            dia: diaActual
          });
        });
      }
    } else {
      // Plan semanal normal (7 días)
      console.log("Manteniendo plan semanal base");
      comidasCompletas.push(...comidasBase);
    }

    console.log("Plan completo generado:", comidasCompletas.length, "comidas");
    console.log("Días únicos en el plan:", new Set(comidasCompletas.map(c => c.dia)).size);
    console.log("Distribución de días:", comidasCompletas.map(c => c.dia).sort((a, b) => a - b));

    // Validación adicional para plan de 15 días
    if (duracion === 15) {
      const diasUnicos = new Set(comidasCompletas.map(c => c.dia));
      const diasEsperados = Array.from({length: 15}, (_, i) => i + 1);
      const diasConComidas = diasEsperados.filter(dia => diasUnicos.has(dia));

      console.log("Validación plan 15 días:");
      console.log("- Días esperados:", diasEsperados);
      console.log("- Días con comidas:", Array.from(diasUnicos).sort((a, b) => a - b));
      console.log("- Cobertura:", Math.round((diasUnicos.size / 15) * 100) + "%");

      if (diasUnicos.size > 0) {
        toast({
          title: "✅ Plan de 15 días generado",
          description: `Se crearon ${comidasCompletas.length} comidas distribuidas en ${diasUnicos.size} días únicos del plan de 15 días.`
        });
      }
    }

    return comidasCompletas;
  };

  const onSubmit = async (data: Omit<InsertDieta, 'comidas'>) => {
    console.log("=== INICIO onSubmit ===");
    console.log("Enviando datos del formulario:", data);
    console.log("Duración seleccionada en formulario:", data.duracionDias);
    console.log("Plan semanal actual:", planSemanal);
    console.log("Tamaño del plan semanal:", planSemanal.size);
    console.log("isEditMode:", isEditMode);
    console.log("editingDiet:", editingDiet);

    if (planSemanal.size === 0) {
      console.warn("Plan semanal vacío");
      toast({
        title: "⚠️ Plan incompleto",
        description: "Por favor agrega al menos una comida al plan semanal",
        variant: "destructive"
      });
      return;
    }

    // Validar datos del formulario
    if (!data.nombre || data.nombre.trim() === "") {
      console.warn("Nombre de dieta faltante");
      toast({
        title: "⚠️ Campo requerido",
        description: "El nombre de la dieta es requerido",
        variant: "destructive"
      });
      return;
    }

    if (!data.objetivoCaloriasdiarias || data.objetivoCaloriasdiarias <= 0) {
      console.warn("Objetivo calórico inválido");
      toast({
        title: "⚠️ Campo requerido",
        description: "El objetivo calórico debe ser mayor a 0",
        variant: "destructive"
      });
      return;
    }

    // Validar duración específicamente
    if (!data.duracionDias || (data.duracionDias !== 15 && data.duracionDias !== 30)) {
      console.warn("Duración inválida");
      toast({
        title: "⚠️ Duración requerida",
        description: "Por favor selecciona una duración válida (15 o 30 días)",
        variant: "destructive"
      });
      return;
    }

    // Generar plan completo según duración - asegurar que se usa el valor correcto
    const duracion = data.duracionDias;
    console.log("Duración final a usar:", duracion);
    console.log("Datos completos del formulario:", data);
    console.log("Valor duracionDias del formulario:", data.duracionDias);
    const comidasCompletas = generarPlanCompleto(planSemanal, duracion);
    console.log("Comidas generadas para", duracion, "días:", comidasCompletas);

    const finalData = {
      ...data,
      comidas: comidasCompletas,
      creadoPor: user?.id || 999 // Asegurar que tenemos el ID del usuario
    };

    console.log("Datos finales a enviar:", finalData);

    // Verificar si estamos en modo edición
    console.log("=== VERIFICANDO MODO ===");
    console.log("isEditMode:", isEditMode);
    console.log("editingDiet:", editingDiet);
    console.log("editingDiet?.id:", editingDiet?.id);

    if (isEditMode && editingDiet?.id) {
      console.log("=== MODO EDICIÓN CONFIRMADO ===");
      console.log("Dieta a actualizar:", editingDiet);
      console.log("ID de la dieta:", editingDiet.id);

      toast({
        title: "🔄 Procesando...",
        description: "Actualizando la dieta. Por favor espera.",
      });

      updateDietMutation.mutate({
        ...finalData,
        id: editingDiet.id
      });
    } else {
      console.log("=== MODO CREACIÓN CONFIRMADO ===");
      console.log("Razón para creación:", !isEditMode ? "No está en modo edición" : "No hay ID de dieta");

      toast({
        title: "🔄 Procesando...",
        description: "Creando la dieta semanal. Por favor espera.",
      });

      createDietMutation.mutate(finalData);
    }

    console.log("=== FIN onSubmit ===");
  };

  const startEditDiet = (diet: any) => {
    console.log("=== INICIANDO EDICIÓN DE DIETA ===");
    console.log("Dieta seleccionada para editar:", diet);
    console.log("ID de la dieta:", diet.id);

    // Configurar el modo edición ANTES de resetear
    setEditingDiet(diet);
    setIsEditMode(true);

    console.log("Estados de edición configurados:");
    console.log("- setEditingDiet:", diet);
    console.log("- setIsEditMode:", true);

    // Luego resetear solo los datos del formulario, no los estados de modo
    setTimeout(() => {
      // Limpiar solo los campos del formulario
      dietForm.reset({
        nombre: "",
        descripcion: "",
        objetivoCaloriasdiarias: 2000
      });

      setPlanSemanal(new Map());
      setActiveDay(1);
      setSelectedDays([]);
      setActiveMealType("desayuno");
      setCurrentStep(1);

      // Reset currentComida con todos los campos
      const resetFields: any = {
        tipo: "desayuno",
        calorias: 0,
        proteinas: 0,
        carbohidratos: 0,
        grasas: 0,
        ingredientes: [],
        nombre: "",
        instrucciones: "",
        dia: 1
      };

      // Limpiar campos específicos del plan completo
      tiposComida.forEach(tipo => {
        resetFields[`${tipo}_nombre`] = "";
        resetFields[`${tipo}_calorias`] = 0;
        resetFields[`${tipo}_proteinas`] = 0;
        resetFields[`${tipo}_carbohidratos`] = 0;
        resetFields[`${tipo}_grasas`] = 0;
        resetFields[`${tipo}_ingredientes`] = "";
        resetFields[`${tipo}_instrucciones`] = "";
      });

      setCurrentComida(resetFields);

      // Cargar datos de la dieta a editar
      dietForm.setValue("nombre", diet.nombre);
      dietForm.setValue("descripcion", diet.descripcion || "");
      dietForm.setValue("objetivoCaloriasdiarias", diet.objetivoCaloriasdiarias);
      dietForm.setValue("duracionDias", diet.duracionDias || 15);

      // Cargar plan semanal existente
      const newPlan = new Map();
      if (diet.comidas && Array.isArray(diet.comidas)) {
        diet.comidas.forEach((comida: any) => {
          const key = `${comida.dia}-${comida.tipo}`;
          newPlan.set(key, comida);
        });
      }
      setPlanSemanal(newPlan);

      // Abrir el modal
      setShowCreateDialog(true);

      toast({
        title: "✏️ Modo edición activado",
        description: `Editando "${diet.nombre}". Puedes revisar la información básica y luego ir al plan semanal.`,
      });

      console.log("=== CONFIGURACIÓN DE EDICIÓN COMPLETADA ===");
      console.log("- Step inicial:", 1);
      console.log("- Plan semanal cargado con", newPlan.size, "comidas");
      console.log("- isEditMode debería ser:", true);
      console.log("- editingDiet debería ser:", diet);
    }, 100);
  };

  const onSubmitAssign = (data: z.infer<typeof asignacionSchema>) => {
    if (selectedUsers.length === 0 && !data.usuarioId) {
      toast({
        title: "⚠️ Selección requerida",
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }
    assignDietMutation.mutate(data);
  };

  // Debug logs
  console.log("TrainerNutrition - dietasLoading:", dietasLoading);
  console.log("TrainerNutrition - dietasError:", dietasError);
  console.log("TrainerNutrition - dietas:", dietas);
  console.log("TrainerNutrition - user:", user);

  // Componente para mostrar miembros asignados con badges
  function MembersAssigned({ dietaId, asignaciones, usuarios }: { dietaId: number; asignaciones: any[]; usuarios: any[] }) {
    const usuariosAsignados = asignaciones
      .filter((a: any) => a.dietaId === dietaId && a.activa)
      .map((a: any) => {
        const usuario = usuarios.find((u: any) => u.id === a.usuarioId);
        return usuario ? {
          id: usuario.id,
          nombre: usuario.nombre,
          email: usuario.email,
          iniciales: usuario.nombre.split(' ').map((n: string) => n.charAt(0)).slice(0, 2).join('').toUpperCase()
        } : null;
      })
      .filter(Boolean);

    if (usuariosAsignados.length === 0) {
      return (
        <div className="flex items-center justify-center py-2">
          <span className="text-xs text-gray-400 italic">Sin usuarios asignados</span>
        </div>
      );
    }

    const maxVisible = 4;
    const visibleUsers = usuariosAsignados.slice(0, maxVisible);
    const remainingCount = usuariosAsignados.length - maxVisible;

    return (
      <div className="flex items-center gap-1 flex-wrap">
        {visibleUsers.map((usuario: any) => (
          <div
            key={usuario.id}
            className="inline-flex items-center justify-center w-6 h-6 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full text-white text-xs font-bold shadow-sm hover:shadow-md transition-shadow cursor-help"
            title={`${usuario.nombre} - ${usuario.email}`}
          >
            {usuario.iniciales}
          </div>
        ))}
        {remainingCount > 0 && (
          <div className="inline-flex items-center justify-center w-6 h-6 bg-gray-400 rounded-full text-white text-xs font-bold shadow-sm">
            +{remainingCount}
          </div>
        )}
      </div>
    );
  }

  // Componente para gestión avanzada de asignaciones
  function AssignmentContent({ 
    selectedDiet, 
    usuarios, 
    selectedUsers, 
    setSelectedUsers, 
    onAssign 
  }: {
    selectedDiet: any;
    usuarios: any[];
    selectedUsers: number[];
    setSelectedUsers: (users: number[]) => void;
    onAssign: (action: 'assign' | 'unassign', userIds: number[]) => Promise<void>;
  }) {
    const [activeTab, setActiveTab] = useState<'assign' | 'manage'>('assign');
    const [searchTerm, setSearchTerm] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [filterBy, setFilterBy] = useState<'all' | 'objective' | 'activity'>('all');

    // Obtener usuarios asignados a esta dieta
    const usuariosAsignados = asignaciones
      .filter((a: any) => a.dietaId === selectedDiet?.id && a.activa)
      .map((a: any) => a.usuarioId);

    // Filtrar usuarios con lógica avanzada
    const usuariosDisponibles = usuarios.filter((u: any) => {
      if (u.rol !== 'usuario' || usuariosAsignados.includes(u.id)) return false;

      const matchesSearch = u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           u.email.toLowerCase().includes(searchTerm.toLowerCase());

      // Eliminar la validación de compatibilidad y permitir la asignación sin importar el objetivo o actividad
      // if (filterBy === 'objective') {
      //   return matchesSearch && u.objetivo === 'perder_peso';
      // } else if (filterBy === 'activity') {
      //   return matchesSearch && ['medio', 'alto', 'muy_activo'].includes(u.nivelActividad);
      // }

      return matchesSearch;
    });

    const usuariosConDieta = usuarios.filter((u: any) => 
      usuariosAsignados.includes(u.id) &&
      (u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
       u.email.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // Función mejorada para asignar/desasignar
  const handleAction = async (action: 'assign' | 'unassign', userIds: number[]) => {
    if (userIds.length === 0) return;

    setIsProcessing(true);
    try {
      if (action === 'assign') {
        // Asignar dieta a múltiples usuarios
        const promises = userIds.map(async (usuarioId) => {
          const response = await fetch("/api/dietas/asignar", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              usuarioId,
              dietaId: selectedDiet.id,
              fechaInicio: new Date(),
              fechaFin: null
            })
          });

          if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
          }

          return response.json();
        });

        await Promise.all(promises);

        toast({
          title: "✅ Dietas asignadas exitosamente",
          description: `La dieta "${selectedDiet.nombre}" ha sido asignada a ${userIds.length} usuario(s)`
        });
      } else {
        // Desasignar dieta de múltiples usuarios
        const promises = userIds.map(async (usuarioId) => {
          // Encontrar la asignación activa
          const asignacion = asignaciones.find((a: any) => 
            a.dietaId === selectedDiet.id && 
            a.usuarioId === usuarioId && 
            a.activa
          );

          if (asignacion) {
            const response = await fetch(`/api/dietas/desactivar/${asignacion.id}`, {
              method: "PUT",
              credentials: "include"
            });

            if (!response.ok) {
              throw new Error(`Error ${response.status}: ${response.statusText}`);
            }

            return response.json();
          }
        });

        await Promise.all(promises);

        toast({
          title: "✅ Dietas desasignadas exitosamente", 
          description: `La dieta "${selectedDiet.nombre}" ha sido desasignada de ${userIds.length} usuario(s)`
        });
      }

      // Invalidar y refrescar las queries en tiempo real
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/asignaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
      queryClient.refetchQueries({ queryKey: ["/api/dietas/asignaciones"] });

      setSelectedUsers([]);
    } catch (error) {
      console.error('Error en acción:', error);
      toast({
        title: "❌ Error en la operación",
        description: error instanceof Error ? error.message : "No se pudo completar la operación",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header mejorado con información de la dieta */}
        <div className="bg-gradient-to-br from-purple-500 via-blue-500 to-teal-400 rounded-2xl p-6 text-white shadow-xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center flex-shrink-0">
              <Apple className="h-8 w-8 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-bold mb-2">{selectedDiet?.nombre}</h2>
              <p className="text-white/90 text-sm leading-relaxed line-clamp-2">{selectedDiet?.descripcion}</p>
              <div className="flex flex-wrap items-center gap-4 mt-3">
                <div className="bg-white/20 backdrop-blur px-3 py-1 rounded-full">
                  <span className="text-sm font-medium">{selectedDiet?.objetivoCaloriasdiarias} cal/día</span>
                </div>
                <div className="bg-white/20 backdrop-blur px-3 py-1 rounded-full">
                  <span className="text-sm font-medium">{selectedDiet?.duracionDias} días</span>
                </div>
                <div className="bg-white/20 backdrop-blur px-3 py-1 rounded-full">
                  <span className="text-sm font-medium">{usuariosAsignados.length} usuarios asignados</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs de navegación mejorados */}
        <div className="bg-white rounded-2xl p-2 border border-gray-200 shadow-lg">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                setActiveTab('assign');
                setSelectedUsers([]);
                setSearchTerm('');
              }}
              className={`relative overflow-hidden py-4 px-6 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-3 ${
                activeTab === 'assign'
                  ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg transform scale-105'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                activeTab === 'assign' ? 'bg-white/20' : 'bg-green-100'
              }`}>
                <Plus className={`h-5 w-5 ${activeTab === 'assign' ? 'text-white' : 'text-green-600'}`} />
              </div>
              <div className="text-left">
                <div className="text-sm font-bold">Asignar Usuarios</div>
                <div className={`text-xs ${activeTab === 'assign' ? 'text-white/80' : 'text-gray-500'}`}>
                  {usuariosDisponibles.length} disponibles
                </div>
              </div>
              {activeTab === 'assign' && (
                <div className="absolute inset-0 bg-gradient-to-r from-green-400/20 to-emerald-400/20 rounded-xl" />
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('manage');
                setSelectedUsers([]);
                setSearchTerm('');
              }}
              className={`relative overflow-hidden py-4 px-6 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-3 ${
                activeTab === 'manage'
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg transform scale-105'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                activeTab === 'manage' ? 'bg-white/20' : 'bg-blue-100'
              }`}>
                <Users className={`h-5 w-5 ${activeTab === 'manage' ? 'text-white' : 'text-blue-600'}`} />
              </div>
              <div className="text-left">
                <div className="text-sm font-bold">Gestionar Asignados</div>
                <div className={`text-xs ${activeTab === 'manage' ? 'text-white/80' : 'text-gray-500'}`}>
                  {usuariosConDieta.length} asignados
                </div>
              </div>
              {activeTab === 'manage' && (
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-indigo-400/20 rounded-xl" />
              )}
            </button>
          </div>
        </div>

        {/* Barra de búsqueda y filtros simplificados */}
        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Búsqueda */}
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Buscar por nombre, email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 h-12 border-gray-300 focus:border-purple-500 focus:ring-purple-500 rounded-xl text-base"
              />
            </div>

            {/* Filtros simplificados */}
            {activeTab === 'assign' && (
              <div className="flex gap-2">
                <Select value={filterBy} onValueChange={(value: any) => setFilterBy(value)}>
                  <SelectTrigger className="w-48 h-12 border-gray-300 rounded-xl">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los usuarios</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Estadísticas de filtrado */}
          <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-gray-100">
            <div className="text-sm text-gray-600">
              <span className="font-medium">
                {activeTab === 'assign' ? usuariosDisponibles.length : usuariosConDieta.length}
              </span> usuarios {activeTab === 'assign' ? 'disponibles' : 'asignados'}
            </div>
            {searchTerm && (
              <div className="text-sm bg-purple-100 text-purple-700 px-3 py-1 rounded-full">
                Filtrado por: "{searchTerm}"
              </div>
            )}
            {filterBy !== 'all' && activeTab === 'assign' && (
              <div className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
                {filterBy === 'objective' ? 'Por objetivo' : 'Por actividad'}
              </div>
            )}
            <div className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
              💡 El entrenador puede asignar cualquier dieta a cualquier usuario
            </div>
          </div>
        </div>

        {/* Contenido según tab activo */}
        {activeTab === 'assign' ? (
          <UserAssignSection 
            usuarios={usuariosDisponibles}
            selectedUsers={selectedUsers}
            setSelectedUsers={setSelectedUsers}
            onAssign={handleAction}
            isProcessing={isProcessing}
            selectedDiet={selectedDiet}
          />
        ) : (
          <UserManageSection 
            usuarios={usuariosConDieta}
            selectedUsers={selectedUsers}
            setSelectedUsers={setSelectedUsers}
            onAssign={handleAction}
            isProcessing={isProcessing}
            selectedDiet={selectedDiet}
          />
        )}
      </div>
    );
</new_str>