import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertDietaSchema, type InsertDieta } from "@shared/schema";
import { getMembershipStatus } from "@shared/membership-utils";
import { MembershipBadge } from "@/components/ui/membership-badge";

// Utilitarias para fechas con zona horaria de México - Guadalajara
const MEXICO_TIMEZONE = 'America/Mexico_City';

const toMexicoDate = (dateString: string): Date => {
  // Crear fecha en zona horaria de México
  const date = new Date(dateString + 'T00:00:00');
  return new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
};

const formatMexicoDate = (date: Date): string => {
  // Formatear fecha para zona horaria de México
  return date.toLocaleDateString('es-MX', {
    timeZone: MEXICO_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: '2-digit'
  });
};

const getMexicoDateString = (date: Date): string => {
  // Convertir fecha a string en formato YYYY-MM-DD para zona horaria de México
  return date.toLocaleDateString('en-CA', {
    timeZone: MEXICO_TIMEZONE
  });
};

const getDateInMexicoTimezone = (): Date => {
  // Obtener fecha actual en zona horaria de México
  const now = new Date();
  return new Date(now.toLocaleString('en-US', { timeZone: MEXICO_TIMEZONE }));
};

const calculateEndDateMexico = (startDate: string, duration: number): string => {
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(start);
  end.setDate(start.getDate() + (duration - 1));
  return getMexicoDateString(end);
};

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
  TrendingUp,
  Play,
  Square,
  Calculator,
  Settings,
  CreditCard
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
    
    // Encontrar el lunes de la semana donde comienza el plan
    const startWeekDate = new Date(startDate);
    const currentDay = startDate.getDay(); // 0 = domingo, 1 = lunes, etc.
    const daysToMonday = currentDay === 0 ? -6 : 1 - currentDay; // Calcular días hasta el lunes
    startWeekDate.setDate(startDate.getDate() + daysToMonday);
    
    const calendarDays = [];
    const weeksNeeded = Math.ceil((duracion + Math.abs(daysToMonday)) / 7);
    
    // Generar cada día de cada semana
    for (let week = 0; week < weeksNeeded; week++) {
      for (let dayInWeek = 0; dayInWeek < 7; dayInWeek++) {
        const currentDate = new Date(startWeekDate);
        currentDate.setDate(startWeekDate.getDate() + (week * 7) + dayInWeek);
        
        // Calcular si este día está dentro del plan
        const daysDiff = Math.floor((currentDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        const dayNumber = daysDiff + 1;
        const isWithinPlan = dayNumber >= 1 && dayNumber <= duracion;
        
        if (isWithinPlan) {
          // Día dentro del plan
          const realDayOfWeek = currentDate.getDay();
          const planDayOfWeek = realDayOfWeek === 0 ? 7 : realDayOfWeek;
          const dayComidas = comidas.filter((c: any) => c.dia === planDayOfWeek);
          
          calendarDays.push({
            date: currentDate,
            dayNumber,
            dayOfWeek: planDayOfWeek,
            comidas: dayComidas,
            totalCalorias: dayComidas.reduce((sum: number, c: any) => sum + (c.calorias || 0), 0),
            isWithinPlan: true
          });
        } else {
          // Día fuera del plan (para completar la cuadrícula)
          calendarDays.push({
            date: currentDate,
            dayNumber: null,
            dayOfWeek: null,
            comidas: [],
            totalCalorias: 0,
            isWithinPlan: false
          });
        }
      }
    }
    
    return calendarDays;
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
                {duracion === 30 ? "Plan mensual completo" : "Plan quincenal completo"}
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

            <div className="p-2 sm:p-3 md:p-4">
              {/* Headers de días de la semana */}
              <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 sm:mb-3 bg-gradient-to-r from-gray-50 to-green-50 rounded-lg p-1.5 sm:p-2">
                {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((dayName, index) => (
                  <div key={dayName} className={`text-center py-2 text-xs sm:text-sm font-semibold ${
                    index >= 5 ? 'text-orange-600' : 'text-gray-700'
                  }`}>
                    {dayName}
                  </div>
                ))}
              </div>
              
              {/* Grid del calendario - Con mejor separación */}
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 md:gap-3">
                {calendarDays.map((day, index) => {
                  const isSelected = selectedDay === day.dayNumber;
                  const hasComidas = day.comidas.length > 0;
                  const isWeekend = day.date.getDay() === 0 || day.date.getDay() === 6;
                  const completionPercentage = selectedDiet.objetivoCaloriasdiarias > 0 
                    ? Math.round((day.totalCalorias / selectedDiet.objetivoCaloriasdiarias) * 100) 
                    : 0;
                  
                  return (
                    <button
                      key={`${day.dayNumber || 'empty'}-${index}`}
                      onClick={() => day.isWithinPlan ? setSelectedDay(isSelected ? null : day.dayNumber) : null}
                      disabled={!day.isWithinPlan}
                      className={`relative aspect-square p-1.5 sm:p-2 rounded-lg border-2 transition-all duration-200 text-left hover:shadow-md flex flex-col justify-center items-center ${
                        !day.isWithinPlan 
                          ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-50'
                          : isSelected 
                            ? 'border-purple-500 bg-purple-100 shadow-lg ring-2 ring-purple-200' 
                            : hasComidas 
                              ? 'border-green-400 bg-green-50 hover:border-green-500 hover:bg-green-100' 
                              : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                      }`}
                    >
                      {/* Contenido del día - Diseño minimalista */}
                      {day.isWithinPlan ? (
                        <>
                          {/* Número del día en círculo */}
                          <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            isSelected 
                              ? 'bg-purple-500 text-white' 
                              : hasComidas 
                                ? 'bg-green-500 text-white' 
                                : 'bg-gray-300 text-gray-700'
                          }`}>
                            {day.dayNumber}
                          </div>
                          
                          {/* Solo mostrar calorías si hay comidas - texto muy pequeño */}
                          {hasComidas && (
                            <div className="text-[10px] sm:text-xs text-gray-600 font-medium mt-1">
                              {Math.round(day.totalCalorias)}
                            </div>
                          )}
                          
                          {/* Indicador pequeño en la esquina */}
                          <div className="absolute bottom-1 right-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${
                              hasComidas ? 'bg-green-400' : 'bg-gray-200'
                            }`} />
                          </div>
                        </>
                      ) : (
                        /* Día fuera del plan - solo número en círculo gris */
                        <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs text-gray-400 font-medium">
                          {day.date.getDate()}
                        </div>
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

      {/* Notas adicionales del plan */}
      {selectedDiet?.notasAdicionales && (
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 sm:p-6 border border-amber-200 mb-4 sm:mb-6">
          <h4 className="font-bold text-amber-900 mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
            <div className="w-5 h-5 sm:w-6 sm:h-6 bg-gradient-to-r from-amber-500 to-orange-400 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">📝</span>
            </div>
            Notas Personalizadas del Plan
          </h4>
          <div className="bg-white rounded-lg p-3 sm:p-4 border border-amber-200">
            <p className="text-amber-800 text-sm sm:text-base leading-relaxed whitespace-pre-line">
              {selectedDiet.notasAdicionales}
            </p>
          </div>
        </div>
      )}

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

                            {/* Ingredientes Section */}
                            <div className="mb-3 sm:mb-4">
                              <div className="flex items-center gap-2 mb-2">
                                <Utensils className="w-4 h-4 text-emerald-600" />
                                <h6 className="font-semibold text-gray-900 text-sm">Ingredientes</h6>
                              </div>
                              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                                {comida.ingredientes && Array.isArray(comida.ingredientes) ? (
                                  <div className="flex flex-wrap gap-2">
                                    {comida.ingredientes.map((ingrediente: string, idx: number) => (
                                      <span key={idx} className="bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-full text-sm font-medium">
                                        {ingrediente}
                                      </span>
                                    ))}
                                  </div>
                                ) : comida.ingredientes ? (
                                  <p className="text-gray-700 text-sm leading-relaxed">{comida.ingredientes}</p>
                                ) : (
                                  <p className="text-gray-500 text-sm italic">No hay ingredientes especificados</p>
                                )}
                              </div>
                            </div>

                            {/* Preparation Instructions */}
                            <div className="mb-3 sm:mb-4">
                              <div className="flex items-center gap-2 mb-2">
                                <ChefHat className="w-4 h-4 text-purple-600" />
                                <h6 className="font-semibold text-gray-900 text-sm">Instrucciones de preparación</h6>
                              </div>
                              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                                {comida.instrucciones ? (
                                  <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                                    {comida.instrucciones}
                                  </p>
                                ) : (
                                  <p className="text-gray-500 text-sm italic">No hay instrucciones especificadas</p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            );
          })}
      </div>

      {/* Notas adicionales del plan en vista detallada */}
      {selectedDiet?.notasAdicionales && (
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 sm:p-6 border border-amber-200">
          <h4 className="font-bold text-amber-900 mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
            <div className="w-5 h-5 sm:w-6 sm:h-6 bg-gradient-to-r from-amber-500 to-orange-400 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">📝</span>
            </div>
            Notas Personalizadas del Entrenador
          </h4>
          <div className="bg-white rounded-lg p-3 sm:p-4 border border-amber-200">
            <p className="text-amber-800 text-sm sm:text-base leading-relaxed whitespace-pre-line">
              {selectedDiet.notasAdicionales}
            </p>
          </div>
          <div className="mt-3 text-xs text-amber-600 font-medium">
            💡 Estas notas incluyen recomendaciones específicas sobre suplementos, horarios de comidas, pre/post entreno, etc.
          </div>
        </div>
      )}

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

// Componente profesional para asignación de dietas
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
  onAssign: (userIds: number[], fechaInicio?: string, fechaFin?: string) => Promise<void>;
  onUnassign: (userIds: number[]) => Promise<void>;
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'assign' | 'manage'>('assign');
  const [filterBy, setFilterBy] = useState<'all' | 'compatible' | 'beginner' | 'advanced'>('all');
  const [showFilters, setShowFilters] = useState(false);
  
  // Estados para las fechas de asignación usando zona horaria de México
  const [fechaInicio, setFechaInicio] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [fechaFin, setFechaFin] = useState(() => {
    const today = new Date();
    const end = new Date(today);
    end.setDate(today.getDate() + (selectedDiet?.duracionDias || 15) - 1);
    return end.toISOString().split('T')[0];
  });

  // Actualizar fechas cuando cambia la dieta seleccionada
  useEffect(() => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const end = new Date(today);
    end.setDate(today.getDate() + (selectedDiet?.duracionDias || 15) - 1);
    const endStr = end.toISOString().split('T')[0];
    
    setFechaInicio(todayStr);
    setFechaFin(endStr);
  }, [selectedDiet?.id, selectedDiet?.duracionDias]);

  // Obtener usuarios ya asignados a esta dieta
  const usuariosAsignados = asignaciones
    .filter((a: any) => a.dietaId === selectedDiet?.id && a.activa)
    .map((a: any) => a.usuarioId);

  // Función para calcular compatibilidad
  const calcularCompatibilidad = (usuario: any) => {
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

  // Filtrar usuarios disponibles (no asignados)
  const usuariosDisponibles = usuarios.filter((u: any) => {
    if (u.rol !== 'usuario' || usuariosAsignados.includes(u.id)) return false;
    
    const matchesSearch = u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         u.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;
    
    switch (filterBy) {
      case 'compatible':
        return calcularCompatibilidad(u) >= 4;
      case 'beginner':
        return u.experiencia === 'principiante' || u.experiencia === 'novato';
      case 'advanced':
        return u.experiencia === 'avanzado' || u.experiencia === 'experto';
      default:
        return true;
    }
  });

  // Usuarios actualmente asignados con filtro
  const usuariosConDieta = usuarios.filter((u: any) => 
    usuariosAsignados.includes(u.id) &&
    (u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
     u.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Función para recalcular fecha fin cuando cambia fecha inicio
  const { toast } = useToast();

  // Sistema de fechas automático - no requiere input manual

  const handleAssign = async () => {
    if (selectedUsers.length === 0) {
      toast({
        title: "⚠️ Selección requerida",
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }

    // Validar fechas
    const startDate = new Date(fechaInicio);
    const endDate = new Date(fechaFin);
    
    if (endDate <= startDate) {
      toast({
        title: "⚠️ Error en fechas",
        description: "La fecha de fin debe ser posterior a la fecha de inicio",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      await onAssign(selectedUsers, fechaInicio, fechaFin);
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
      case 'bajo': return 'bg-gray-100 text-gray-700';
      case 'medio': return 'bg-blue-100 text-blue-700';
      case 'alto': return 'bg-green-100 text-green-700';
      case 'muy_activo': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-500';
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header ultra compacto para móviles */}
      <div className="bg-gradient-to-br from-indigo-600 via-purple-700 to-blue-800 p-2 text-white relative overflow-hidden flex-shrink-0">
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="w-6 h-6 bg-gradient-to-br from-white/25 to-white/10 backdrop-blur-sm rounded-lg flex items-center justify-center flex-shrink-0 shadow-lg border border-white/20">
                <Users className="h-3 w-3 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold leading-tight truncate">
                  Gestión de Asignaciones
                </h3>
                <p className="text-white/80 text-xs truncate">
                  "{selectedDiet?.nombre}"
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-6 h-6 bg-gradient-to-br from-white/15 to-white/5 backdrop-blur hover:from-white/25 hover:to-white/10 rounded-lg flex items-center justify-center transition-all duration-300 flex-shrink-0 border border-white/20 shadow-lg"
            >
              <X className="w-3 h-3 text-white" />
            </button>
          </div>

          {/* Estadísticas minimalistas */}
          <div className="grid grid-cols-4 gap-1">
            <div className="bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-sm rounded-lg p-1 text-center border border-white/20">
              <div className="text-sm font-bold text-white">{selectedDiet?.objetivoCaloriasdiarias}</div>
              <div className="text-white/80 text-xs">cal/día</div>
            </div>
            <div className="bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-sm rounded-lg p-1 text-center border border-white/20">
              <div className="text-sm font-bold text-white">{selectedDiet?.duracionDias || 7}</div>
              <div className="text-white/80 text-xs">días</div>
            </div>
            <div className="bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-sm rounded-lg p-1 text-center border border-white/20">
              <div className="text-sm font-bold text-white">{usuariosAsignados.length}</div>
              <div className="text-white/80 text-xs">asignados</div>
            </div>
            <div className="bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-sm rounded-lg p-1 text-center border border-white/20">
              <div className="text-sm font-bold text-white">{usuariosDisponibles.length}</div>
              <div className="text-white/80 text-xs">disponibles</div>
            </div>
          </div>
        </div>
      </div>

      {/* Navegación por pestañas compacta */}
      <div className="bg-white border-b border-gray-100 px-2 shadow-sm flex-shrink-0">
        <div className="flex relative">
          <div 
            className={`absolute bottom-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-300 ease-out rounded-full ${
              activeTab === 'assign' ? 'left-0 w-1/2' : 'left-1/2 w-1/2'
            }`}
          />
          
          <button
            onClick={() => {
              setActiveTab('assign');
              setSelectedUsers([]);
              setSearchTerm('');
              setFilterBy('all');
            }}
            className={`flex-1 py-2 px-2 text-xs font-semibold transition-all duration-300 ${
              activeTab === 'assign'
                ? 'text-blue-600 bg-gradient-to-b from-blue-50 to-white'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              <Plus className="h-3 w-3" />
              <span>Asignar ({usuariosDisponibles.length})</span>
            </div>
          </button>
          
          <button
            onClick={() => {
              setActiveTab('manage');
              setSelectedUsers([]);
              setSearchTerm('');
              setFilterBy('all');
            }}
            className={`flex-1 py-2 px-2 text-xs font-semibold transition-all duration-300 ${
              activeTab === 'manage'
                ? 'text-purple-600 bg-gradient-to-b from-purple-50 to-white'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              <Users className="h-3 w-3" />
              <span>Gestionar ({usuariosConDieta.length})</span>
            </div>
          </button>
        </div>
      </div>

      {/* Barra de búsqueda compacta */}
      <div className="p-2 bg-white border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-400" />
            <Input
              placeholder="Buscar usuarios..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-7 h-8 border-gray-200 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg text-xs"
            />
          </div>
          
          {activeTab === 'assign' && (
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-2 py-1 rounded-lg text-xs font-medium transition-all duration-200 border ${
                showFilters || filterBy !== 'all'
                  ? 'bg-blue-500 text-white border-blue-500'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Filter className="h-3 w-3" />
            </button>
          )}
        </div>

        {activeTab === 'assign' && showFilters && (
          <div className="mt-2 flex flex-wrap gap-1">
            {[
              { value: 'all', label: 'Todos' },
              { value: 'compatible', label: 'Compatibles' },
              { value: 'beginner', label: 'Principiantes' },
              { value: 'advanced', label: 'Avanzados' }
            ].map((filter) => (
              <button
                key={filter.value}
                onClick={() => {
                  setFilterBy(filter.value as any);
                  setShowFilters(false);
                }}
                className={`px-2 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
                  filterBy === filter.value
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        )}

        {selectedUsers.length > 0 && (
          <div className="mt-2 text-xs text-center">
            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-semibold">
              {selectedUsers.length} seleccionados
            </span>
          </div>
        )}
      </div>

      {/* Contenido principal con scroll móvil */}
      <div className="flex-1 relative overflow-y-auto" style={{
        WebkitOverflowScrolling: 'touch',
        overscrollBehavior: 'contain'
      }}>
        <div>
          <div className="p-2">
            {activeTab === 'assign' ? (
              usuariosDisponibles.length > 0 ? (
                <div className="space-y-2">
                  {usuariosDisponibles.map((usuario: any) => (
                    <div
                      key={usuario.id}
                      className={`p-3 rounded-lg border transition-all cursor-pointer hover:shadow-md ${
                        selectedUsers.includes(usuario.id)
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 bg-white hover:border-blue-300'
                      }`}
                      onClick={() => {
                        if (selectedUsers.includes(usuario.id)) {
                          setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                        } else {
                          setSelectedUsers([...selectedUsers, usuario.id]);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                              {usuario.nombre.charAt(0).toUpperCase()}
                            </div>
                            {selectedUsers.includes(usuario.id) && (
                              <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                                <Check className="h-3 w-3 text-white" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h5 className="font-semibold text-gray-900 text-sm">{usuario.nombre}</h5>
                            <p className="text-xs text-gray-600 truncate">{usuario.email}</p>
                          </div>
                        </div>
                        
                        {/* Nueva sección de membresía independiente */}
                        <div className="flex-shrink-0">
                          <MembershipBadge userId={usuario.id} compact={true} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h5 className="text-sm font-semibold text-gray-900 mb-2">
                    {searchTerm ? 'No se encontraron usuarios' : 'Todos los usuarios ya tienen esta dieta'}
                  </h5>
                  <p className="text-xs text-gray-600">
                    {searchTerm 
                      ? 'Intenta con otro término de búsqueda'
                      : 'Revisa la pestaña "Gestionar" para ver usuarios asignados'
                    }
                  </p>
                </div>
              )
            ) : (
              usuariosConDieta.length > 0 ? (
                <div className="space-y-3">
                  {usuariosConDieta.map((usuario: any) => {
                    const asignacion = asignaciones.find((a: any) => 
                      a.dietaId === selectedDiet?.id && a.usuarioId === usuario.id && a.activa
                    );
                    
                    if (!asignacion) return null;
                    
                    // Parse fechas correctamente desde la asignación real, no del estado local
                    const fechaInicioAsignacion = (() => {
                      const dateStr = asignacion.fechaInicio || asignacion.fechaAsignacion;
                      if (dateStr.includes('T')) {
                        return new Date(dateStr.split('T')[0] + 'T00:00:00');
                      }
                      return new Date(dateStr + 'T00:00:00');
                    })();
                    
                    const fechaFinAsignacion = (() => {
                      if (asignacion.fechaFin) {
                        const dateStr = asignacion.fechaFin;
                        if (dateStr.includes('T')) {
                          return new Date(dateStr.split('T')[0] + 'T00:00:00');
                        }
                        return new Date(dateStr + 'T00:00:00');
                      }
                      // Calcular fecha fin basada en duración si no existe
                      const calculatedEnd = new Date(fechaInicioAsignacion);
                      calculatedEnd.setDate(fechaInicioAsignacion.getDate() + (selectedDiet?.duracionDias || 15) - 1);
                      return calculatedEnd;
                    })();
                    
                    // Usar timezone de Guadalajara para cálculos precisos
                    const hoy = new Date();
                    hoy.setHours(0, 0, 0, 0); // Normalizar hora para comparación exacta
                    
                    const diasTranscurridos = Math.max(0, Math.floor((hoy.getTime() - fechaInicioAsignacion.getTime()) / (1000 * 60 * 60 * 24)));
                    // Corregir cálculo de días restantes - eliminar el +1 extra que causaba el error
                    const diasRestantes = Math.max(0, Math.ceil((fechaFinAsignacion.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24)));
                    const porcentajeCompletado = Math.min(100, Math.max(0, Math.round((diasTranscurridos / (selectedDiet?.duracionDias || 15)) * 100)));
                    
                    const isExpired = diasRestantes === 0;
                    const isAlmostExpired = diasRestantes <= 3 && diasRestantes > 0;

                    return (
                      <div
                        key={usuario.id}
                        className={`rounded-xl border-2 transition-all hover:shadow-lg ${
                          selectedUsers.includes(usuario.id)
                            ? 'border-red-500 bg-red-50 shadow-md'
                            : 'border-gray-200 bg-white hover:border-blue-300'
                        }`}
                      >
                        {/* Header del usuario */}
                        <div 
                          className="p-3 cursor-pointer"
                          onClick={() => {
                            if (selectedUsers.includes(usuario.id)) {
                              setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                            } else {
                              setSelectedUsers([...selectedUsers, usuario.id]);
                            }
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-md">
                                {usuario.nombre.charAt(0).toUpperCase()}
                              </div>
                              {selectedUsers.includes(usuario.id) && (
                                <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center shadow-sm">
                                  <X className="h-2.5 w-2.5 text-white" />
                                </div>
                              )}
                              <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center shadow-sm ${
                                isExpired ? 'bg-red-500' : isAlmostExpired ? 'bg-yellow-500' : 'bg-green-500'
                              }`}>
                                {isExpired ? (
                                  <X className="h-2.5 w-2.5 text-white" />
                                ) : (
                                  <Check className="h-2.5 w-2.5 text-white" />
                                )}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex-1 min-w-0">
                                  <h5 className="font-bold text-gray-900 text-sm leading-tight">{usuario.nombre}</h5>
                                  <p className="text-xs text-gray-600 truncate">{usuario.email}</p>
                                </div>
                                {/* Nueva sección de membresía independiente */}
                                <div className="flex-shrink-0">
                                  <MembershipBadge userId={usuario.id} compact={true} />
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={`text-xs px-2 py-1 rounded-full font-bold ${
                                  isExpired ? 'bg-red-100 text-red-700' :
                                  isAlmostExpired ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-green-100 text-green-700'
                                }`}>
                                  {isExpired ? '⏰ Expirado' : 
                                   isAlmostExpired ? `⚠️ ${diasRestantes} días restantes` :
                                   `✓ ${diasRestantes} días restantes`}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {porcentajeCompletado}% completado
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Información detallada de la asignación */}
                        <div className="px-3 pb-3 border-t border-gray-100 bg-gray-50/50">
                          <div className="grid grid-cols-2 gap-3 mt-3">
                            {/* Fechas de asignación */}
                            <div className="space-y-2">
                              <div className="text-xs font-semibold text-gray-700 mb-1">📅 Período de asignación</div>
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                  <span className="text-xs text-gray-600">Inicio:</span>
                                  <span className="text-xs font-medium text-gray-900">
                                    {fechaInicioAsignacion.toLocaleDateString('es-ES', { 
                                      day: '2-digit', 
                                      month: '2-digit',
                                      year: 'numeric'
                                    })}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <div className={`w-2 h-2 rounded-full ${isExpired ? 'bg-red-500' : 'bg-blue-500'}`}></div>
                                  <span className="text-xs text-gray-600">Fin:</span>
                                  <span className="text-xs font-medium text-gray-900">
                                    {fechaFinAsignacion.toLocaleDateString('es-ES', { 
                                      day: '2-digit', 
                                      month: '2-digit',
                                      year: 'numeric'
                                    })}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Estadísticas del progreso */}
                            <div className="space-y-2">
                              <div className="text-xs font-semibold text-gray-700 mb-1">📊 Progreso</div>
                              <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs text-gray-600">Días transcurridos:</span>
                                  <span className="text-xs font-bold text-blue-600">{Math.max(0, diasTranscurridos)}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-xs text-gray-600">Días restantes:</span>
                                  <span className={`text-xs font-bold ${
                                    isExpired ? 'text-red-600' : 
                                    isAlmostExpired ? 'text-yellow-600' : 'text-green-600'
                                  }`}>
                                    {diasRestantes}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Barra de progreso visual */}
                          <div className="mt-3">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-medium text-gray-700">Progreso del plan</span>
                              <span className="text-xs font-bold text-gray-900">{porcentajeCompletado}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isExpired ? 'bg-red-500' :
                                  isAlmostExpired ? 'bg-yellow-500' :
                                  'bg-gradient-to-r from-green-400 to-green-500'
                                }`}
                                style={{ width: `${Math.min(porcentajeCompletado, 100)}%` }}
                              />
                            </div>
                          </div>


                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h5 className="text-sm font-semibold text-gray-900 mb-2">
                    {searchTerm ? 'No se encontraron usuarios asignados' : 'Ningún usuario tiene esta dieta asignada'}
                  </h5>
                  <p className="text-xs text-gray-600">
                    {searchTerm 
                      ? 'Intenta con otro término de búsqueda'
                      : 'Utiliza la pestaña "Asignar" para comenzar'
                    }
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* Información automática de fechas */}
      {activeTab === 'assign' && selectedUsers.length > 0 && false && (
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 border-t border-blue-200 flex-shrink-0 p-3">
          {/* Header de la sección */}
          <div className="text-center mb-3">
            <h4 className="font-bold text-gray-900 text-sm mb-1">Fechas de Asignación</h4>
            <p className="text-blue-600 text-xs">{selectedUsers.length} usuario(s) seleccionado(s)</p>
          </div>
          
          {/* Contenedor de fechas mejorado */}
          <div className="space-y-3">
            {/* Fechas en grid responsive */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Fecha de Inicio */}
              <div className="space-y-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-gray-800">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  Fecha de Inicio
                </label>
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className="w-full h-10 px-3 py-2 text-sm font-medium bg-white border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              
              {/* Fecha de Fin */}
              <div className="space-y-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-gray-800">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  Fecha de Fin
                </label>
                <input
                  type="date"
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                  className="w-full h-10 px-3 py-2 text-sm font-medium bg-white border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                  min={fechaInicio}
                />
              </div>
            </div>

            {/* Resumen visual mejorado */}
            <div className="bg-white rounded-lg p-3 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between text-center">
                {/* Duración */}
                <div className="flex-1">
                  <div className="text-lg font-bold text-blue-600">
                    {selectedDiet?.duracionDias || 15}
                  </div>
                  <div className="text-xs text-gray-600 font-medium">días total</div>
                </div>
                
                {/* Separador visual */}
                <div className="w-px h-8 bg-gray-200 mx-3"></div>
                
                {/* Fecha inicio formateada */}
                <div className="flex-1">
                  <div className="text-sm font-bold text-green-600">
                    {new Date(fechaInicio + 'T00:00:00').toLocaleDateString('es-ES', { 
                      day: 'numeric', 
                      month: 'short',
                      year: '2-digit'
                    })}
                  </div>
                  <div className="text-xs text-gray-600 font-medium">inicio</div>
                </div>
                
                {/* Separador visual */}
                <div className="w-px h-8 bg-gray-200 mx-3"></div>
                
                {/* Fecha fin formateada */}
                <div className="flex-1">
                  <div className="text-sm font-bold text-red-600">
                    {new Date(fechaFin + 'T00:00:00').toLocaleDateString('es-ES', { 
                      day: 'numeric', 
                      month: 'short',
                      year: '2-digit'
                    })}
                  </div>
                  <div className="text-xs text-gray-600 font-medium">fin</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer con acciones compacto */}
      {selectedUsers.length > 0 && (
        <div className="bg-white border-t border-gray-200 p-2 flex-shrink-0">
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setSelectedUsers([])}
              className="flex-1 text-xs py-1"
            >
              Cancelar
            </Button>
            {activeTab === 'assign' ? (
              <Button
                onClick={handleAssign}
                disabled={isProcessing}
                className="flex-2 bg-blue-600 hover:bg-blue-700 text-xs py-1"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full mr-1"></div>
                    Asignando...
                  </>
                ) : (
                  <>
                    <Check className="w-3 h-3 mr-1" />
                    Asignar ({selectedUsers.length})
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={handleUnassign}
                disabled={isProcessing}
                variant="destructive"
                className="flex-2 text-xs py-1"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full mr-1"></div>
                    Desasignando...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3 h-3 mr-1" />
                    Desasignar ({selectedUsers.length})
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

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
  const totalSteps = 4;

  // Estados para modal de confirmación de edición
  const [showEditConfirmDialog, setShowEditConfirmDialog] = useState(false);
  const [editConfirmData, setEditConfirmData] = useState<{
    diaEditado: number;
    otrosDiasConComidas: number[];
    onConfirm: (aplicarATodos: boolean) => void;
  } | null>(null);

  // Estados para modal de reasignación de fechas
  const [showDateReassignmentDialog, setShowDateReassignmentDialog] = useState(false);
  const [dateReassignmentData, setDateReassignmentData] = useState<{
    asignacionId: number;
    usuarioNombre: string;
    fechaInicio: Date;
    fechaFin: Date;
    duracionDias: number;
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
    staleTime: 0, // Sin cache - siempre refrescar para mostrar cambios inmediatamente
    gcTime: 1 * 60 * 1000, // 1 minuto
    retry: 2,
    refetchOnWindowFocus: true,
    refetchOnMount: true
  });

  // Auto-actualización de badges de membresía cada 30 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
    }, 30000); // 30 segundos

    return () => clearInterval(interval);
  }, [queryClient]);

  // Schema específico para el formulario (sin el campo comidas requerido)
  const dietFormSchema = insertDietaSchema.omit({ comidas: true, creadoPor: true }).extend({
    duracionDias: z.number().min(1, "La duración debe ser mayor a 0").refine(
      (val) => val === 15 || val === 30,
      "La duración debe ser 15 o 30 días"
    ),
    notasAdicionales: z.string().optional()
  });

  // Forms
  const dietForm = useForm<Omit<InsertDieta, 'comidas' | 'creadoPor'>>({
    resolver: zodResolver(dietFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivoCaloriasdiarias: 2000,
      duracionDias: 15,
      notasAdicionales: ""
    },
    mode: "onChange" // Cambiar a onChange para validación en tiempo real
  });

  // Extended assignment form with date fields
  const assignFormSchema = z.object({
    usuarioId: z.number().min(1, "Selecciona un usuario"),
    dietaId: z.number().min(1, "Selecciona una dieta"),
    fechaInicio: z.string().min(1, "Fecha de inicio requerida"),
    fechaFin: z.string().min(1, "Fecha de fin requerida")
  });

  const assignForm = useForm<z.infer<typeof assignFormSchema>>({
    resolver: zodResolver(assignFormSchema),
    defaultValues: {
      usuarioId: 0,
      dietaId: 0,
      fechaInicio: new Date().toISOString().split('T')[0],
      fechaFin: ""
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

  // Helper function to calculate end date based on diet duration
  const calculateEndDate = (startDate: string, dietId: number) => {
    const diet = (dietas as any[])?.find(d => d.id === dietId);
    if (!diet) return "";
    
    const start = new Date(startDate);
    const end = new Date(start);
    end.setDate(start.getDate() + diet.duracionDias - 1); // Restar 1 para incluir día de inicio
    
    return end.toISOString().split('T')[0];
  };

  // Update assignment form when diet or start date changes
  const updateAssignmentDates = (dietId: number, startDate?: string) => {
    const currentStartDate = startDate || assignForm.getValues("fechaInicio");
    const endDate = calculateEndDate(currentStartDate, dietId);
    
    assignForm.setValue("fechaFin", endDate);
    assignForm.setValue("dietaId", dietId);
  };

  const assignDietMutation = useMutation({
    mutationFn: async (data: z.infer<typeof assignFormSchema>) => {
      const userIds = selectedUsers.length > 0 ? selectedUsers : [data.usuarioId];
      
      const response = await fetch("/api/dietas/asignar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          usuarioIds: userIds,
          dietaId: data.dietaId,
          fechaInicio: data.fechaInicio,
          fechaFin: data.fechaFin
        })
      });
      
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      
      return response.json();
    },
    onSuccess: (result, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/asignaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
      
      const userIds = selectedUsers.length > 0 ? selectedUsers : [variables.usuarioId];
      const diet = (dietas as any[])?.find(d => d.id === variables.dietaId);
      
      toast({ 
        title: "Dieta asignada exitosamente", 
        description: `${diet?.nombre} asignada a ${userIds.length} usuario(s) desde ${variables.fechaInicio} hasta ${variables.fechaFin}`
      });
      
      setShowAssignDialog(false);
      setSelectedUsers([]);
      assignForm.reset({
        usuarioId: 0,
        dietaId: 0,
        fechaInicio: new Date().toISOString().split('T')[0],
        fechaFin: ""
      });
    },
    onError: () => {
      toast({ 
        title: "Error al asignar dieta", 
        variant: "destructive" 
      });
    }
  });

  const unassignDietMutation = useMutation({
    mutationFn: async (userIds: number[]) => {
      if (!selectedDiet) throw new Error("No hay dieta seleccionada");
      
      const promises = userIds.map(usuarioId =>
        fetch("/api/dietas/desasignar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            usuarioId,
            dietaId: selectedDiet.id
          }),
          credentials: "include"
        }).then(res => {
          if (!res.ok) throw new Error("Error al desasignar dieta");
          return res.json();
        })
      );
      return Promise.all(promises);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/asignaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
      toast({ 
        title: "Dieta desasignada exitosamente", 
        description: `Dieta desasignada de ${variables.length} usuario(s)`
      });
      setSelectedUsers([]);
    },
    onError: () => {
      toast({ title: "Error al desasignar dieta", variant: "destructive" });
    }
  });

  // Assignment handlers
  const handleAssignDiet = async (data: { usuarioId: number; dietaId: number; fechaInicio: string; fechaFin: string }) => {
    try {
      await assignDietMutation.mutateAsync({
        dietaId: data.dietaId,
        usuarioId: data.usuarioId,
        fechaInicio: data.fechaInicio,
        fechaFin: data.fechaFin
      });
    } catch (error) {
      console.error("Error assigning diet:", error);
    }
  };

  const handleUnassignDiet = async (userIds: number[]) => {
    try {
      await unassignDietMutation.mutateAsync(userIds);
    } catch (error) {
      console.error("Error unassigning diet:", error);
    }
  };

  const handleUpdateAssignmentDates = async (asignacionId: number, fechaInicio: string, fechaFin: string, nombreUsuario: string) => {
    try {
      const response = await fetch(`/api/dietas/asignacion/${asignacionId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ 
          fechaInicio, 
          fechaFin 
        })
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      // Refrescar los datos
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/asignaciones"] });
    } catch (error) {
      console.error("Error actualizando fechas:", error);
    }
  };

  const handleDeleteDiet = async (dietaId: number) => {
    try {
      await deleteDietMutation.mutateAsync(dietaId);
    } catch (error) {
      console.error("Error deleting diet:", error);
    }
  };

  // Helper function to add ingredient to current meal
  const addIngredient = () => {
    if (!ingredienteActual.trim()) return;
    setCurrentComida(prev => ({
      ...prev,
      ingredientes: [...(prev.ingredientes || []), ingredienteActual.trim()]
    }));
    setIngredienteActual("");
  };

  // Helper function to remove ingredient from current meal
  const removeIngredient = (index: number) => {
    setCurrentComida(prev => ({
      ...prev,
      ingredientes: prev.ingredientes?.filter((_, i) => i !== index) || []
    }));
  };

  // Helper function to handle day selection for meal assignment
  const toggleDaySelection2 = (day: number) => {
    setSelectedDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day)
        : [...prev, day]
    );
  };

  // Helper function to validate current meal data
  const validateCurrentMeal = () => {
    if (!selectedDays.length) {
      toast({
        title: "Selecciona días",
        description: "Debes seleccionar al menos un día para esta comida",
        variant: "destructive"
      });
      return false;
    }

    if (!currentComida.nombre || !currentComida.calorias) {
      toast({
        title: "Datos incompletos",
        description: "Completa el nombre y las calorías de la comida",
        variant: "destructive"
      });
      return false;
    }

    return true;
  };

  // Helper function to save current meal to plan
  const saveCurrentMeal = () => {
    if (!validateCurrentMeal()) return;

    const newMeals = selectedDays.map(dia => ({
      ...currentComida,
      dia,
      tipo: activeMealType,
      ingredientes: currentComida.ingredientes || [],
      instrucciones: currentComida.instrucciones || ""
    }));

    // Check for existing meals on the same day and type
    const hasConflicts = newMeals.some(newMeal => 
      planSemanal.some(existing => 
        existing.dia === newMeal.dia && existing.tipo === newMeal.tipo
      )
    );

    if (hasConflicts) {
      // Store data for confirmation dialog
      setEditConfirmData({
        newMeals,
        conflictDays: selectedDays.filter(dia => 
          planSemanal.some(existing => 
            existing.dia === dia && existing.tipo === activeMealType
          )
        )
      });
      setShowEditConfirmDialog(true);
      return;
    }

    // Add new meals to plan
    setPlanSemanal(prev => [...prev, ...newMeals]);
    
    // Reset current meal and selection
    setCurrentComida({
      nombre: "",
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: [],
      instrucciones: ""
    });
    setSelectedDays([]);

    toast({
      title: "Comida agregada",
      description: `${currentComida.nombre} agregada a ${selectedDays.length} día(s)`,
    });
  };

  // Helper function to handle edit confirmation
  const handleEditConfirmation = (replace: boolean) => {
    if (!editConfirmData) return;

    if (replace) {
      // Remove existing meals for conflicting days and meal type
      const filteredPlan = planSemanal.filter(meal => 
        !editConfirmData.conflictDays.includes(meal.dia) || 
        meal.tipo !== activeMealType
      );
      
      setPlanSemanal([...filteredPlan, ...editConfirmData.newMeals]);
      
      toast({
        title: "Comidas reemplazadas",
        description: `Se reemplazaron las comidas en ${editConfirmData.conflictDays.length} día(s)`
      });
    } else {
      // Add only to non-conflicting days
      const nonConflictMeals = editConfirmData.newMeals.filter(meal =>
        !editConfirmData.conflictDays.includes(meal.dia)
      );
      
      if (nonConflictMeals.length > 0) {
        setPlanSemanal(prev => [...prev, ...nonConflictMeals]);
        toast({
          title: "Comidas agregadas",
          description: `Se agregaron comidas a ${nonConflictMeals.length} día(s) sin conflictos`
        });
      } else {
        toast({
          title: "Sin cambios",
          description: "No se realizaron cambios por conflictos existentes"
        });
      }
    }

    setShowEditConfirmDialog(false);
    setEditConfirmData(null);
    setCurrentComida({
      nombre: "",
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: [],
      instrucciones: ""
    });
    setSelectedDays([]);
  };

  // Helper function to remove meal from plan
  const removeMealFromPlan = (index: number) => {
    if (!currentComida.nombre || !currentComida.calorias || !currentComida.proteinas) {
      toast({
        title: "Complete los datos requeridos",
        description: "Nombre, calorías y proteínas son obligatorios"
      });
      return;
    }

    if (!currentComida.ingredientes?.length) {
      currentComida.ingredientes = [];
    }

    const mealToSave = {
      nombre: currentComida.nombre,
      calorias: currentComida.calorias,
      proteinas: currentComida.proteinas,
      carbohidratos: currentComida.carbohidratos || 0,
      grasas: currentComida.grasas || 0,
      ingredientes: currentComida.ingredientes,
      instrucciones: currentComida.instrucciones || "",
      dia: activeDay,
      tipo: activeMealType
    };

    setPlanSemanal(prev => [...prev, mealToSave]);
    
    setCurrentComida({
      nombre: "",
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: [],
      instrucciones: ""
    });

    toast({
      title: "Comida agregada exitosamente",
      description: `${mealToSave.nombre} agregada al día ${activeDay}`
    });
  };

  // Helper function to calculate total calories for a day
  const getDayCalories = (day: number) => {
    return planSemanal
      .filter(c => c.dia === day)
      .reduce((sum, c) => sum + (c.calorias || 0), 0);
  };

  // Helper function to get meals for a specific day
  const getDayMeals = (day: number) => {
    return planSemanal.filter(comida => comida.dia === day);
  };

  // Diet creation and update functions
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
          notasAdicionales: data.notasAdicionales,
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
      
      // Invalidar y refrescar todas las queries relacionadas inmediatamente
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/asignaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
      
      // Refrescar datos inmediatamente para mostrar cambios
      queryClient.refetchQueries({ queryKey: ["/api/dietas"] });
      queryClient.refetchQueries({ queryKey: ["/api/dietas/asignaciones"] });
      queryClient.refetchQueries({ queryKey: ["/api/usuarios"] });
      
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
        duracionDias: currentDuracion || 15,
        notasAdicionales: ""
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
      // 15 días: Exactamente 2 semanas completas (14 días) + 1 día adicional
      console.log("Generando plan de 15 días (2 semanas completas + 1 día)");
      
      for (let diaActual = 1; diaActual <= 15; diaActual++) {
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
    console.log("Notas adicionales del formulario:", data.notasAdicionales);
    
    // Obtener las notas adicionales desde el formulario y procesarlas correctamente
    const notasActuales = dietForm.getValues("notasAdicionales");
    console.log("Notas obtenidas directamente del form:", notasActuales);
    
    const comidasCompletas = generarPlanCompleto(planSemanal, duracion);
    console.log("Comidas generadas para", duracion, "días:", comidasCompletas);

    const finalData = {
      nombre: data.nombre.trim(),
      descripcion: data.descripcion?.trim() || "",
      objetivoCaloriasdiarias: data.objetivoCaloriasdiarias,
      duracionDias: data.duracionDias,
      notasAdicionales: notasActuales ? notasActuales.trim() : null,
      comidas: comidasCompletas,
      creadoPor: user?.id || 999 // Asegurar que tenemos el ID del usuario
    };

    console.log("Datos finales a enviar:", finalData);
    console.log("Notas adicionales finales:", finalData.notasAdicionales);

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
      dietForm.setValue("notasAdicionales", diet.notasAdicionales || "");
      
      // Forzar actualización del campo de notas adicionales
      dietForm.trigger("notasAdicionales");
      
      console.log("Cargando datos de edición:");
      console.log("- Nombre:", diet.nombre);
      console.log("- Descripción:", diet.descripcion);
      console.log("- Notas adicionales cargadas:", diet.notasAdicionales);
      console.log("- Valor del formulario después de cargar:", dietForm.getValues());
      console.log("- Notas en formulario:", dietForm.getValues("notasAdicionales"));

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
        <div className="members-badges-container">
          <span className="text-xs text-gray-400 italic">Sin usuarios asignados</span>
        </div>
      );
    }

    const maxVisible = 4;
    const visibleUsers = usuariosAsignados.slice(0, maxVisible);
    const remainingCount = usuariosAsignados.length - maxVisible;

    return (
      <div className="members-badges-container">
        {visibleUsers.map((usuario: any) => (
          <div
            key={usuario.id}
            className="member-badge"
            title={`${usuario.nombre} - ${usuario.email}`}
          >
            {usuario.iniciales}
          </div>
        ))}
        {remainingCount > 0 && (
          <div className="member-badge-overflow">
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
      
      if (filterBy === 'objective') {
        return matchesSearch && u.objetivo === 'perder_peso';
      } else if (filterBy === 'activity') {
        return matchesSearch && ['medio', 'alto', 'muy_activo'].includes(u.nivelActividad);
      }
      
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
          // Sistema de asignación automática de fechas
          
          // Asignar dieta a usuarios con fechas específicas
          const promises = userIds.map(async (usuarioId) => {
            const requestBody = {
              usuarioId,
              dietaId: selectedDiet.id,
              fechaInicio: fechaInicio,
              fechaFin: fechaFin
            };
            
            console.log('📤 Enviando al backend:', requestBody);
            
            const response = await fetch("/api/dietas/asignar", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include",
              body: JSON.stringify(requestBody)
            });
            
            if (!response.ok) {
              throw new Error(`Error ${response.status}: ${response.statusText}`);
            }
            
            return response.json();
          });
          
          await Promise.all(promises);
          
          toast({
            title: "✅ Dietas asignadas",
            description: `La dieta "${selectedDiet.nombre}" ha sido asignada exitosamente a ${userIds.length} usuario(s)`
          });
        } else {
          // Desasignar dieta de usuarios
          const promises = userIds.map(async (usuarioId) => {
            const response = await fetch("/api/dietas/desasignar", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include",
              body: JSON.stringify({
                usuarioId,
                dietaId: selectedDiet.id
              })
            });
            
            if (!response.ok) {
              throw new Error(`Error ${response.status}: ${response.statusText}`);
            }
            
            return response.json();
          });
          
          await Promise.all(promises);
          
          toast({
            title: "✅ Dietas desasignadas",
            description: `La dieta "${selectedDiet.nombre}" ha sido desasignada de ${userIds.length} usuario(s)`
          });
        }
        
        // Refrescar datos
        queryClient.invalidateQueries({ queryKey: ["/api/dietas/asignaciones"] });
        queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
        
        setSelectedUsers([]);
      } catch (error) {
        console.error('Error en acción:', error);
        toast({
          title: "❌ Error",
          description: error instanceof Error ? error.message : "Error en la operación",
          variant: "destructive"
        });
      } finally {
        setIsProcessing(false);
      }
    };

    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header compacto con información de la dieta */}
        <div className="bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl p-4 text-white shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center flex-shrink-0">
              <Apple className="h-6 w-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold mb-1 line-clamp-1">{selectedDiet?.nombre}</h2>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="bg-white/20 backdrop-blur px-2 py-1 rounded-full">
                  {selectedDiet?.objetivoCaloriasdiarias} cal/día
                </span>
                <span className="bg-white/20 backdrop-blur px-2 py-1 rounded-full">
                  {selectedDiet?.duracionDias} días
                </span>
                <span className="bg-white/20 backdrop-blur px-2 py-1 rounded-full">
                  {usuariosAsignados.length} asignados
                </span>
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

        {/* Barra de búsqueda y filtros avanzados */}
        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Búsqueda */}
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Buscar por nombre, email o características..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 h-12 border-gray-300 focus:border-purple-500 focus:ring-purple-500 rounded-xl text-base"
              />
            </div>
            
            {/* Filtros */}
            {activeTab === 'assign' && (
              <div className="flex gap-2">
                <Select value={filterBy} onValueChange={(value: any) => setFilterBy(value)}>
                  <SelectTrigger className="w-48 h-12 border-gray-300 rounded-xl">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los usuarios</SelectItem>
                    <SelectItem value="objective">Solo pérdida de peso</SelectItem>
                    <SelectItem value="activity">Alta actividad</SelectItem>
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
                {filterBy === 'objective' ? 'Pérdida de peso' : 'Alta actividad'}
              </div>
            )}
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
  }

  // Componente para asignar nuevos usuarios
  function UserAssignSection({ usuarios, selectedUsers, setSelectedUsers, onAssign, isProcessing, selectedDiet }: any) {
    const compatibilityScore = (usuario: any) => {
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

    const usuariosConCompatibilidad = usuarios.map((u: any) => ({
      ...u,
      compatibilidad: compatibilityScore(u)
    })).sort((a: any, b: any) => b.compatibilidad - a.compatibilidad);

    return (
      <div className="space-y-6">
        {/* Header con acciones masivas mejorado */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-200 shadow-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                <Plus className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-xl mb-1">Usuarios Disponibles</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Selecciona los usuarios compatibles con esta dieta. La compatibilidad se basa en objetivos y nivel de actividad.
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <div className="text-sm font-medium text-green-700">
                    {usuariosConCompatibilidad.filter((u: any) => u.compatibilidad >= 4).length} usuarios altamente compatibles
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (selectedUsers.length === usuarios.length) {
                    setSelectedUsers([]);
                  } else {
                    setSelectedUsers(usuarios.map((u: any) => u.id));
                  }
                }}
                className="border-green-300 text-green-700 hover:bg-green-50 hover:border-green-400"
              >
                <Check className="h-4 w-4 mr-2" />
                {selectedUsers.length === usuarios.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const altamenteCompatibles = usuariosConCompatibilidad
                    .filter((u: any) => u.compatibilidad >= 4)
                    .map((u: any) => u.id);
                  setSelectedUsers(altamenteCompatibles);
                }}
                className="border-blue-300 text-blue-700 hover:bg-blue-50 hover:border-blue-400"
              >
                <Target className="h-4 w-4 mr-2" />
                Solo compatibles
              </Button>
              
              {selectedUsers.length > 0 && (
                <Button
                  onClick={() => onAssign('assign', selectedUsers)}
                  disabled={isProcessing}
                  className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-lg min-w-[140px]"
                >
                  {isProcessing ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Asignando...
                    </div>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Asignar {selectedUsers.length}
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
          
          {selectedUsers.length > 0 && (
            <div className="mt-4 p-4 bg-white/70 backdrop-blur rounded-xl border border-green-300">
              <div className="text-sm text-green-800">
                <span className="font-medium">{selectedUsers.length} usuarios seleccionados</span> - 
                La dieta se asignará inmediatamente y los usuarios recibirán una notificación.
              </div>
            </div>
          )}
        </div>

        {/* Alerta de asignación automática permanente */}
        <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
          <h3 className="font-semibold text-blue-800 mb-2 text-center text-sm">
            Asignación Automática
          </h3>
          <p className="text-sm text-blue-800 font-medium text-center">
            La dieta se asignará automáticamente desde hoy
          </p>
          <p className="text-xs text-blue-600 text-center mt-1">
            Duración: {selectedDiet?.duracionDias || 15} días
          </p>
        </div>

        {/* Lista de usuarios mejorada con badges de membresía */}
        <div className="space-y-3 sm:grid sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 sm:gap-4 sm:space-y-0">
          {usuariosConCompatibilidad.map((usuario: any) => (
            <div key={usuario.id} className="group">
              <div
                onTouchStart={(e) => {
                  if (!(e.target as HTMLElement).closest('button')) {
                    e.preventDefault();
                  }
                }}
                onTouchEnd={(e) => {
                  if (!(e.target as HTMLElement).closest('button')) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (selectedUsers.includes(usuario.id)) {
                      setSelectedUsers(selectedUsers.filter((id: number) => id !== usuario.id));
                    } else {
                      setSelectedUsers([...selectedUsers, usuario.id]);
                    }
                  }
                }}
                onClick={(e) => {
                  if (!(e.target as HTMLElement).closest('button')) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (selectedUsers.includes(usuario.id)) {
                      setSelectedUsers(selectedUsers.filter((id: number) => id !== usuario.id));
                    } else {
                      setSelectedUsers([...selectedUsers, usuario.id]);
                    }
                  }
                }}
                className={`block p-4 sm:p-6 rounded-xl sm:rounded-2xl border-2 transition-all duration-100 cursor-pointer select-none ${
                  selectedUsers.includes(usuario.id)
                    ? 'border-purple-500 bg-gradient-to-br from-purple-50 to-blue-50 shadow-lg'
                    : 'border-gray-200 bg-white hover:border-purple-300 hover:shadow-md active:scale-[0.98] active:bg-gray-50'
                }`}
                style={{ 
                  WebkitTapHighlightColor: 'transparent',
                  WebkitUserSelect: 'none',
                  userSelect: 'none',
                  touchAction: 'manipulation'
                }}
              >
                
                {/* Header del usuario */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-teal-400 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                        {usuario.nombre.charAt(0).toUpperCase()}
                      </div>
                      {selectedUsers.includes(usuario.id) && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center shadow-lg">
                          <Check className="h-3 w-3 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-gray-900 truncate text-lg">{usuario.nombre}</h4>
                      <p className="text-sm text-gray-600 truncate">{usuario.email}</p>
                      {/* Nueva sección de membresía independiente */}
                      <div className="mt-2">
                        <MembershipBadge userId={usuario.id} compact={false} />
                      </div>
                    </div>
                  </div>
                  
                  {usuario.compatibilidad && (
                    <div className={`px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${
                      usuario.compatibilidad >= 4 ? 'from-green-500 to-emerald-500' : 
                      usuario.compatibilidad >= 3 ? 'from-yellow-500 to-orange-500' : 
                      'from-red-500 to-pink-500'
                    }`}>
                      {usuario.compatibilidad >= 4 ? 'Alta' : 
                       usuario.compatibilidad >= 3 ? 'Media' : 'Baja'} compatibilidad
                    </div>
                  )}
                </div>

                {/* Información del usuario */}
                <div className="space-y-4">
                  {/* Datos básicos */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-3 text-center border border-blue-200">
                      <div className="text-lg font-bold text-blue-700">{usuario.edad || 'N/A'}</div>
                      <div className="text-xs text-blue-600 font-medium">Edad</div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-3 text-center border border-green-200">
                      <div className="text-lg font-bold text-green-700">{usuario.peso || 'N/A'}kg</div>
                      <div className="text-xs text-green-600 font-medium">Peso</div>
                    </div>
                  </div>

                  {/* Objetivo y actividad */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-200">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{(() => {
                          switch (usuario.objetivo) {
                            case 'perder_peso': return '🔥';
                            case 'ganar_masa': return '💪';
                            case 'mantenimiento': return '⚖️';
                            default: return '🎯';
                          }
                        })()}</span>
                        <span className="text-sm font-medium text-purple-700 capitalize">
                          {usuario.objetivo?.replace('_', ' ') || 'No definido'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-xl border border-teal-200">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-teal-600" />
                        <span className="text-sm font-medium text-teal-700">
                          {(() => {
                            switch (usuario.nivelActividad) {
                              case 'bajo': return 'Bajo';
                              case 'medio': return 'Medio';
                              case 'alto': return 'Alto';
                              case 'muy_activo': return 'Muy Alto';
                              default: return 'N/A';
                            }
                          })()}
                        </span>
                      </div>
                      <div className={`px-2 py-1 rounded-full text-xs font-bold ${(() => {
                        switch (usuario.nivelActividad) {
                          case 'bajo': return 'bg-gray-100 text-gray-700';
                          case 'medio': return 'bg-blue-100 text-blue-700';
                          case 'alto': return 'bg-green-100 text-green-700';
                          case 'muy_activo': return 'bg-purple-100 text-purple-700';
                          default: return 'bg-gray-100 text-gray-500';
                        }
                      })()}`}>
                        {usuario.entrenamientosPorSemana || 0}/sem
                      </div>
                    </div>
                  </div>

                  {/* Indicadores especiales - BADGES DE MEMBRESÍA */}
                  <div className="flex flex-wrap gap-2">
                    {/* Badge de Estado de Membresía */}
                    {(() => {
                      try {
                        const membershipInfo = getMembershipStatus(usuario);
                        const badgeColors = {
                          green: "bg-green-500 text-white border-green-400",
                          orange: "bg-orange-500 text-white border-orange-400", 
                          red: "bg-red-500 text-white border-red-400",
                          blue: "bg-blue-500 text-white border-blue-400",
                          gray: "bg-gray-500 text-white border-gray-400"
                        };
                        
                        const colorClass = badgeColors[membershipInfo.badge.color as keyof typeof badgeColors] || badgeColors.gray;
                        
                        return (
                          <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border ${colorClass}`}>
                            <CreditCard className="h-3 w-3" />
                            {membershipInfo.badge.text}
                          </div>
                        );
                      } catch (error) {
                        console.error('Error calculando estado de membresía:', error);
                        return (
                          <div className="px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border bg-gray-500 text-white border-gray-400">
                            <CreditCard className="h-3 w-3" />
                            Sin membresía
                          </div>
                        );
                      }
                    })()}
                    
                    {usuario.experiencia && (
                      <div className="px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700 capitalize">
                        {usuario.experiencia}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Componente para gestionar usuarios asignados
  function UserManageSection({ usuarios, selectedUsers, setSelectedUsers, onAssign, isProcessing, selectedDiet }: any) {
    const calcularDiasAsignados = (usuarioId: number) => {
      const asignacion = asignaciones.find((a: any) => 
        a.dietaId === selectedDiet?.id && a.usuarioId === usuarioId && a.activa
      );
      if (!asignacion) return 0;
      
      const fechaAsignacion = new Date(asignacion.fechaAsignacion);
      const ahora = new Date();
      return Math.floor((ahora.getTime() - fechaAsignacion.getTime()) / (1000 * 60 * 60 * 24));
    };

    const usuariosConInfo = usuarios.map((u: any) => {
      const asignacion = asignaciones.find((a: any) => 
        a.dietaId === selectedDiet?.id && a.usuarioId === u.id && a.activa
      );
      return {
        ...u,
        diasAsignados: calcularDiasAsignados(u.id),
        asignacion: asignacion
      };
    }).sort((a: any, b: any) => b.diasAsignados - a.diasAsignados);

    return (
      <div className="space-y-6">
        {/* Header con acciones masivas mejorado */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200 shadow-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                <Users className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-xl mb-1">Usuarios Asignados</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Gestiona los usuarios que actualmente tienen asignada esta dieta nutricional.
                </p>
                <div className="flex items-center gap-4 mt-2 text-sm">
                  <div className="font-medium text-blue-700">
                    {usuarios.length} usuarios activos
                  </div>
                  <div className="text-gray-500">
                    Promedio: {usuarios.length > 0 ? Math.round(usuariosConInfo.reduce((sum: number, u: any) => sum + u.diasAsignados, 0) / usuarios.length) : 0} días asignados
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (selectedUsers.length === usuarios.length) {
                    setSelectedUsers([]);
                  } else {
                    setSelectedUsers(usuarios.map((u: any) => u.id));
                  }
                }}
                className="border-blue-300 text-blue-700 hover:bg-blue-50 hover:border-blue-400"
              >
                <Check className="h-4 w-4 mr-2" />
                {selectedUsers.length === usuarios.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
              </Button>
              
              {selectedUsers.length > 0 && (
                <Button
                  onClick={() => onAssign('unassign', selectedUsers)}
                  disabled={isProcessing}
                  className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 shadow-lg min-w-[140px]"
                >
                  {isProcessing ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Desasignando...
                    </div>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Desasignar {selectedUsers.length}
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
          
          {selectedUsers.length > 0 && (
            <div className="mt-4 p-4 bg-white/70 backdrop-blur rounded-xl border border-red-300">
              <div className="text-sm text-red-800">
                <span className="font-medium">⚠️ {selectedUsers.length} usuarios serán desasignados</span> - 
                Se eliminará el acceso a la dieta y se notificará a los usuarios afectados.
              </div>
            </div>
          )}
        </div>

        {/* Lista de usuarios mejorada */}
        <UserList 
          usuarios={usuariosConInfo} 
          selectedUsers={selectedUsers} 
          setSelectedUsers={setSelectedUsers} 
          showAssigned={true}
          showDaysAssigned={true}
          showReassignButton={true}
        />
      </div>
    );
  }

  // Componente para lista de usuarios reutilizable
  function UserList({ usuarios, selectedUsers, setSelectedUsers, showAssigned, showCompatibility, showDaysAssigned, showReassignButton }: any) {
    if (usuarios.length === 0) {
      return (
        <div className="bg-white rounded-2xl p-12 border border-gray-200 text-center shadow-lg">
          <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
            <Users className="w-10 h-10 text-gray-400" />
          </div>
          <h3 className="font-bold text-gray-900 mb-3 text-xl">
            {showAssigned ? 'No hay usuarios asignados' : 'No hay usuarios disponibles'}
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed max-w-md mx-auto">
            {showAssigned 
              ? 'Esta dieta no tiene usuarios asignados aún. Los usuarios aparecerán aquí una vez que sean asignados.'
              : 'Todos los usuarios ya tienen esta dieta asignada o no hay usuarios registrados en el sistema.'
            }
          </p>
          <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200">
            <p className="text-xs text-blue-700 font-medium">
              💡 Tip: {showAssigned ? 'Usa la pestaña "Asignar Usuarios" para agregar nuevos miembros' : 'Revisa los filtros de búsqueda para encontrar usuarios específicos'}
            </p>
          </div>
        </div>
      );
    }

    const getCompatibilityColor = (score: number) => {
      if (score >= 4) return 'from-green-500 to-emerald-500';
      if (score >= 3) return 'from-yellow-500 to-orange-500';
      return 'from-red-500 to-pink-500';
    };

    const getCompatibilityText = (score: number) => {
      if (score >= 4) return 'Alta';
      if (score >= 3) return 'Media';
      return 'Baja';
    };

    const getObjectiveIcon = (objetivo: string) => {
      switch (objetivo) {
        case 'perder_peso': return '🔥';
        case 'ganar_masa': return '💪';
        case 'mantenimiento': return '⚖️';
        default: return '🎯';
      }
    };

    const getActivityLevel = (nivel: string) => {
      switch (nivel) {
        case 'bajo': return { text: 'Bajo', color: 'bg-gray-100 text-gray-700' };
        case 'medio': return { text: 'Medio', color: 'bg-blue-100 text-blue-700' };
        case 'alto': return { text: 'Alto', color: 'bg-green-100 text-green-700' };
        case 'muy_activo': return { text: 'Muy Alto', color: 'bg-purple-100 text-purple-700' };
        default: return { text: 'N/A', color: 'bg-gray-100 text-gray-500' };
      }
    };

    return (
      <div className="space-y-4">
        {/* Resumen de selección */}
        {selectedUsers.length > 0 && (
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-4 border border-purple-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                  <Check className="h-4 w-4 text-white" />
                </div>
                <span className="font-medium text-purple-800">
                  {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''} seleccionado{selectedUsers.length !== 1 ? 's' : ''}
                </span>
              </div>
              <button
                onClick={() => setSelectedUsers([])}
                className="text-purple-600 hover:text-purple-800 text-sm font-medium"
              >
                Limpiar selección
              </button>
            </div>
          </div>
        )}

        {/* Grid de usuarios optimizado para móvil */}
        <div className="space-y-3 sm:grid sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 sm:gap-4 sm:space-y-0">
          {usuarios.map((usuario: any) => (
            <div key={usuario.id} className="group">
              <div
                onTouchStart={(e) => {
                  // Manejar evento táctil para móviles
                  if (!(e.target as HTMLElement).closest('button')) {
                    e.preventDefault();
                  }
                }}
                onTouchEnd={(e) => {
                  // Manejar final del toque para móviles
                  if (!(e.target as HTMLElement).closest('button')) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (selectedUsers.includes(usuario.id)) {
                      setSelectedUsers(selectedUsers.filter((id: number) => id !== usuario.id));
                    } else {
                      setSelectedUsers([...selectedUsers, usuario.id]);
                    }
                  }
                }}
                onClick={(e) => {
                  // Fallback para dispositivos desktop
                  if (!(e.target as HTMLElement).closest('button')) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (selectedUsers.includes(usuario.id)) {
                      setSelectedUsers(selectedUsers.filter((id: number) => id !== usuario.id));
                    } else {
                      setSelectedUsers([...selectedUsers, usuario.id]);
                    }
                  }
                }}
                className={`block p-4 sm:p-6 rounded-xl sm:rounded-2xl border-2 transition-all duration-100 cursor-pointer select-none ${
                  selectedUsers.includes(usuario.id)
                    ? 'border-purple-500 bg-gradient-to-br from-purple-50 to-blue-50 shadow-lg'
                    : 'border-gray-200 bg-white hover:border-purple-300 hover:shadow-md active:scale-[0.98] active:bg-gray-50'
                }`}
                style={{ 
                  WebkitTapHighlightColor: 'transparent',
                  WebkitUserSelect: 'none',
                  userSelect: 'none',
                  touchAction: 'manipulation'
                }}
              >
                
                {/* Header del usuario */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-teal-400 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                        {usuario.nombre.charAt(0).toUpperCase()}
                      </div>
                      {selectedUsers.includes(usuario.id) && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center shadow-lg">
                          <Check className="h-3 w-3 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-gray-900 truncate text-lg">{usuario.nombre}</h4>
                      <p className="text-sm text-gray-600 truncate">{usuario.email}</p>
                      {/* Nueva sección de membresía independiente */}
                      <div className="mt-2">
                        <MembershipBadge userId={usuario.id} compact={false} />
                      </div>
                    </div>
                  </div>
                  
                  {showAssigned && (
                    <Badge className="bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 border-green-200 font-medium">
                      ✓ Asignado
                    </Badge>
                  )}
                </div>

                {/* Información del usuario */}
                <div className="space-y-4">
                  {/* Datos básicos */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-3 text-center border border-blue-200">
                      <div className="text-lg font-bold text-blue-700">{usuario.edad || 'N/A'}</div>
                      <div className="text-xs text-blue-600 font-medium">Edad</div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-3 text-center border border-green-200">
                      <div className="text-lg font-bold text-green-700">{usuario.peso || 'N/A'}kg</div>
                      <div className="text-xs text-green-600 font-medium">Peso</div>
                    </div>
                  </div>

                  {/* Objetivo y actividad */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-200">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{getObjectiveIcon(usuario.objetivo)}</span>
                        <span className="text-sm font-medium text-purple-700 capitalize">
                          {usuario.objetivo?.replace('_', ' ') || 'No definido'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-xl border border-teal-200">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-teal-600" />
                        <span className="text-sm font-medium text-teal-700">
                          {getActivityLevel(usuario.nivelActividad).text}
                        </span>
                      </div>
                      <div className={`px-2 py-1 rounded-full text-xs font-bold ${getActivityLevel(usuario.nivelActividad).color}`}>
                        {usuario.entrenamientosPorSemana || 0}/sem
                      </div>
                    </div>
                  </div>

                  {/* Indicadores especiales */}
                  <div className="flex flex-wrap gap-2">
                    {/* Badge de Estado de Membresía */}
                    {(() => {
                      try {
                        const membershipInfo = getMembershipStatus(usuario);
                        const badgeColors = {
                          green: "bg-green-500 text-white border-green-400",
                          orange: "bg-orange-500 text-white border-orange-400", 
                          red: "bg-red-500 text-white border-red-400",
                          blue: "bg-blue-500 text-white border-blue-400",
                          gray: "bg-gray-500 text-white border-gray-400"
                        };
                        
                        const colorClass = badgeColors[membershipInfo.badge.color as keyof typeof badgeColors] || badgeColors.gray;
                        
                        return (
                          <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border ${colorClass}`}>
                            <CreditCard className="h-3 w-3" />
                            {membershipInfo.badge.text}
                          </div>
                        );
                      } catch (error) {
                        console.error('Error calculando estado de membresía:', error);
                        return (
                          <div className="px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border bg-gray-500 text-white border-gray-400">
                            <CreditCard className="h-3 w-3" />
                            Sin membresía
                          </div>
                        );
                      }
                    })()}

                    {showCompatibility && usuario.compatibilidad && (
                      <div className={`px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${getCompatibilityColor(usuario.compatibilidad)}`}>
                        {getCompatibilityText(usuario.compatibilidad)} compatibilidad
                      </div>
                    )}
                    
                    {showDaysAssigned && usuario.diasAsignados !== undefined && (
                      <div className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                        {usuario.diasAsignados} días asignados
                      </div>
                    )}
                    
                    {usuario.experiencia && (
                      <div className="px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700 capitalize">
                        {usuario.experiencia}
                      </div>
                    )}
                  </div>



                  {/* Información de asignación y botón de reasignación */}
                  {showAssigned && usuario.asignacion && (
                    <div className="space-y-3">
                      {/* Información de la asignación */}
                      <div className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                        <div className="flex items-center gap-2 mb-2">
                          <Calendar className="h-4 w-4 text-blue-600" />
                          <span className="text-xs font-medium text-blue-700">Período de asignación</span>
                        </div>
                        <div className="text-xs text-blue-600 space-y-1">
                          <div>Inicio: {new Date(usuario.asignacion.fechaInicio).toLocaleDateString('es-ES')}</div>
                          <div>Fin: {new Date(usuario.asignacion.fechaFin).toLocaleDateString('es-ES')}</div>
                          <div className="font-medium">
                            Progreso del plan: {Math.max(0, Math.min(100, Math.round(
                              ((new Date().getTime() - new Date(usuario.asignacion.fechaInicio).getTime()) / 
                              (new Date(usuario.asignacion.fechaFin).getTime() - new Date(usuario.asignacion.fechaInicio).getTime())) * 100
                            )))}%
                          </div>
                        </div>
                      </div>

                      {/* Botón de reasignación de fechas - Optimizado para móviles */}
                      <button
                        onTouchStart={(e) => {
                          e.stopPropagation();
                        }}
                        onTouchEnd={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDateReassignmentData({
                            asignacionId: usuario.asignacion.id,
                            usuarioNombre: usuario.nombre,
                            fechaInicio: new Date(usuario.asignacion.fechaInicio),
                            fechaFin: new Date(usuario.asignacion.fechaFin),
                            duracionDias: Math.ceil((new Date(usuario.asignacion.fechaFin).getTime() - new Date(usuario.asignacion.fechaInicio).getTime()) / (1000 * 60 * 60 * 24))
                          });
                          setShowDateReassignmentDialog(true);
                        }}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDateReassignmentData({
                            asignacionId: usuario.asignacion.id,
                            usuarioNombre: usuario.nombre,
                            fechaInicio: new Date(usuario.asignacion.fechaInicio),
                            fechaFin: new Date(usuario.asignacion.fechaFin),
                            duracionDias: Math.ceil((new Date(usuario.asignacion.fechaFin).getTime() - new Date(usuario.asignacion.fechaInicio).getTime()) / (1000 * 60 * 60 * 24))
                          });
                          setShowDateReassignmentDialog(true);
                        }}
                        className="w-full p-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 active:from-orange-700 active:to-red-700 text-white text-sm font-bold rounded-xl transition-all duration-100 flex items-center justify-center gap-3 shadow-lg hover:shadow-xl active:scale-95"
                        style={{ 
                          WebkitTapHighlightColor: 'transparent',
                          WebkitUserSelect: 'none',
                          userSelect: 'none',
                          touchAction: 'manipulation'
                        }}
                      >
                        <Calendar className="h-5 w-5" />
                        Reasignar fechas
                      </button>
                    </div>
                  )}
                </div>

                {/* Footer con acción */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>ID: {usuario.id}</span>
                    <span className="font-medium">
                      {selectedUsers.includes(usuario.id) ? '✓ Seleccionado' : 'Clic para seleccionar'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (dietasLoading || usuariosLoading || asignacionesLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 p-4">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-muted-foreground">Cargando datos...</p>
            </div>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/trainer/nutrition" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header optimizado para móviles */}
        <div className="bg-gray-50 px-4 pt-4 pb-4">
          {/* Card principal con gradiente y estadísticas */}
          <div className="bg-gradient-to-r from-green-500 via-blue-500 to-blue-600 rounded-3xl p-4 sm:p-6 text-white shadow-lg">
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                  <ChefHat className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-xl sm:text-2xl font-bold mb-1 sm:mb-2">¡Hola, {user?.nombre?.split(' ')[0] || 'Entrenador'}!</h1>
                  <p className="text-white/90 text-sm sm:text-base">Gestión Nutricional</p>
                </div>
              </div>
              <Button 
                onClick={() => setShowCreateDialog(true)} 
                className="bg-white/20 hover:bg-white/30 text-white rounded-full w-10 h-10 sm:w-12 sm:h-12 p-0 flex items-center justify-center backdrop-blur flex-shrink-0"
              >
                <Plus className="h-5 w-5 sm:h-6 sm:w-6" />
              </Button>
            </div>

            {/* Grid de estadísticas optimizado para móviles con datos reales */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {/* Total Dietas */}
              <div className="bg-white/15 backdrop-blur rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center">
                    <Apple className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/80 font-medium">Total</div>
                    <div className="text-xs text-white/70 hidden sm:block">Dietas</div>
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  {Array.isArray(dietas) ? dietas.length : 0}
                </div>
              </div>

              {/* Dietas Activas - Solo las que tienen comidas reales */}
              <div className="bg-white/15 backdrop-blur rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center">
                    <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/80 font-medium">Activas</div>
                    <div className="text-xs text-white/70 hidden sm:block">Planes</div>
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  {Array.isArray(dietas) ? dietas.filter(d => {
                    if (!d.comidas) return false;
                    
                    const comidas = Array.isArray(d.comidas) ? d.comidas : 
                                   typeof d.comidas === 'string' ? JSON.parse(d.comidas || '[]') : [];
                    
                    return comidas.length > 0;
                  }).length : 0}
                </div>
              </div>

              {/* Duración Promedio Real */}
              <div className="bg-white/15 backdrop-blur rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center">
                    <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/80 font-medium">Duración</div>
                    <div className="text-xs text-white/70 hidden sm:block">Promedio</div>
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  {(() => {
                    if (!Array.isArray(dietas) || dietas.length === 0) {
                      return 0;
                    }
                    
                    const totalDuracion = dietas.reduce((sum, dieta) => {
                      return sum + (dieta.duracionDias || 0);
                    }, 0);
                    
                    return Math.round(totalDuracion / dietas.length);
                  })()}
                  <span className="text-sm font-normal text-white/80 ml-1">días</span>
                </div>
              </div>

              {/* Cobertura Semanal Promedio - Porcentaje de días asignados */}
              <div className="bg-white/15 backdrop-blur rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/80 font-medium">Cobertura</div>
                    <div className="text-xs text-white/70 hidden sm:block">Semanal</div>
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  {(() => {
                    if (!Array.isArray(dietas) || dietas.length === 0) {
                      return 0;
                    }
                    
                    const promedioCobertura = dietas.reduce((sum, dieta) => {
                      if (!dieta.comidas) return sum;
                      
                      const comidas = Array.isArray(dieta.comidas) ? dieta.comidas : 
                                     typeof dieta.comidas === 'string' ? JSON.parse(dieta.comidas || '[]') : [];
                      
                      const diasConComidas = new Set(comidas.map((c: any) => c.dia)).size;
                      const cobertura = (diasConComidas / 7) * 100;
                      
                      return sum + cobertura;
                    }, 0);
                    
                    return Math.round(promedioCobertura / dietas.length);
                  })()}
                  <span className="text-sm font-normal text-white/80 ml-1">%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4">



          {/* Lista de dietas con diseño compacto y paginación */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ChefHat className="h-5 w-5" />
                Dietas Creadas
              </CardTitle>
              <CardDescription>
                Gestiona todas las dietas semanales que has creado
              </CardDescription>
            </CardHeader>
            <CardContent>
              {dietasError ? (
                <div className="text-center py-8">
                  <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">Error al cargar dietas</h3>
                  <p className="text-muted-foreground mb-4">
                    {dietasError instanceof Error ? dietasError.message : "No se pudieron cargar las dietas. Por favor intenta de nuevo."}
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      console.log("Retrying dietas fetch...");
                      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
                      queryClient.refetchQueries({ queryKey: ["/api/dietas"] });
                    }}
                  >
                    Reintentar
                  </Button>
                </div>
              ) : dietas && Array.isArray(dietas) && dietas.length > 0 ? (
                <div className="space-y-4">
                  {/* Contador y filtros */}
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">{dietas.length}</span> dieta{dietas.length !== 1 ? 's' : ''} encontrada{dietas.length !== 1 ? 's' : ''}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm">
                        <Filter className="h-4 w-4 mr-1" />
                        Filtrar
                      </Button>
                    </div>
                  </div>

                  {/* Lista de dietas con scroll móvil */}
                  <div className="space-y-3 max-h-[calc(100vh-400px)] overflow-y-auto pb-6" style={{
                    WebkitOverflowScrolling: 'touch',
                    overscrollBehavior: 'contain'
                  }}>
                    {dietas.map((dieta: any) => {
                      const comidas = Array.isArray(dieta.comidas) ? dieta.comidas                      : 
                                     typeof dieta.comidas === 'string' ? JSON.parse(dieta.comidas || '[]') : [];
                      const totalComidas = comidas.length;
                      const diasConComidas = new Set(comidas.map((c: any) => c.dia)).size;
                      const totalCalorias = comidas.reduce((sum: number, c: any) => sum + (c.calorias || 0), 0);
                      const promedioDiario = diasConComidas > 0 ? Math.round(totalCalorias / diasConComidas) : 0;
                      const is15Days = dieta.duracionDias === 15;
                      const is30Days = dieta.duracionDias === 30;

                      return (
                        <Card key={dieta.id} className="nutrition-card-mobile overflow-hidden border shadow-sm hover:shadow-md transition-all duration-200 bg-white">
                          {/* Header con gradiente diferenciado según duración */}
                          <div className={`${is15Days ? 'nutrition-card-header-15' : is30Days ? 'nutrition-card-header-30' : 'bg-gradient-to-r from-purple-500 to-teal-400'} p-3 text-white`}>
                            <div className="nutrition-header-content">
                              <div className="nutrition-title-section">
                                <h3 className="nutrition-card-title-mobile">{dieta.nombre}</h3>
                                <div className="nutrition-card-subtitle">
                                  {is30Days ? "📅 Plan Mensual Completo" : 
                                   is15Days ? "📋 Plan Quincenal Intensivo" : 
                                   "⚡ Plan Semanal Base"}
                                </div>
                              </div>
                              
                              {/* Badge de duración optimizado para móvil */}
                              <div className="nutrition-duration-badge-mobile">
                                <div className="nutrition-duration-number">
                                  {dieta.duracionDias || 7}
                                </div>
                                <div className="nutrition-duration-label">
                                  días
                                </div>
                              </div>
                            </div>

                            {/* Estadísticas principales en el header */}
                            <div className="nutrition-stats-mobile">
                              <div className="nutrition-stat-mobile">
                                <div className="nutrition-stat-value">{dieta.objetivoCaloriasdiarias}</div>
                                <div className="nutrition-stat-label">cal/día</div>
                              </div>
                              <div className="nutrition-stat-mobile">
                                <div className="nutrition-stat-value">{totalComidas}</div>
                                <div className="nutrition-stat-label">comidas</div>
                              </div>
                              <div className="nutrition-stat-mobile">
                                <div className="nutrition-stat-value">{diasConComidas}/7</div>
                                <div className="nutrition-stat-label">días base</div>
                              </div>
                              <div className="nutrition-stat-mobile">
                                <div className="nutrition-stat-value">
                                  {Math.round((diasConComidas / 7) * 100)}%
                                </div>
                                <div className="nutrition-stat-label">completo</div>
                              </div>
                            </div>
                          </div>

                          {/* Contenido del cuerpo optimizado para móvil */}
                          <div className="nutrition-card-body-mobile">
                            {/* Descripción truncada con tooltip */}
                            <div className="nutrition-description-mobile group relative">
                              <div className="line-clamp-2 text-sm text-gray-600 leading-relaxed">
                                {dieta.descripcion}
                              </div>
                              {dieta.descripcion && dieta.descripcion.length > 80 && (
                                <div className="absolute bottom-full left-0 right-0 mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-normal z-10 shadow-lg pointer-events-none">
                                  <div className="max-h-32 overflow-y-auto">
                                    {dieta.descripcion}
                                  </div>
                                  <div className="absolute top-full left-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                </div>
                              )}
                            </div>

                            {/* Métricas compactas */}
                            <div className="nutrition-metrics-mobile">
                              <div className="nutrition-metric-mobile">
                                <div className="nutrition-metric-value">{promedioDiario}</div>
                                <div className="nutrition-metric-label">cal promedio</div>
                              </div>
                              <div className="nutrition-metric-mobile">
                                <div className="nutrition-metric-value">
                                  {Math.round((diasConComidas / 7) * 100)}%
                                </div>
                                <div className="nutrition-metric-label">completitud</div>
                              </div>
                              <div className="nutrition-metric-mobile">
                                <div className="nutrition-metric-value">{totalComidas}</div>
                                <div className="nutrition-metric-label">comidas</div>
                              </div>
                              <div className="nutrition-metric-mobile">
                                <div className="nutrition-metric-value">
                                  {is30Days ? "4 sem" : is15Days ? "2 sem" : "1 sem"}
                                </div>
                                <div className="nutrition-metric-label">duración</div>
                              </div>
                            </div>

                            {/* Distribución semanal compacta */}
                            <div className="mb-3">
                              <div className="flex gap-1 mb-2">
                                {[1, 2, 3, 4, 5, 6, 7].map((dia) => {
                                  const comidasDelDia = comidas.filter((c: any) => c.dia === dia).length;
                                  const intensity = comidasDelDia > 0 ? Math.min(comidasDelDia / 4, 1) : 0;
                                  const colorClass = is15Days ? '#8B5CF6' : is30Days ? '#10B981' : '#6366F1';
                                  return (
                                    <div key={dia} className="flex-1">
                                      <div 
                                        className="h-1.5 rounded-full transition-all duration-300"
                                        style={{
                                          backgroundColor: intensity > 0 
                                            ? `${colorClass}${Math.round((0.3 + intensity * 0.7) * 255).toString(16).padStart(2, '0')}`
                                            : '#e5e7eb'
                                        }}
                                      ></div>
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="flex justify-between text-xs text-gray-400">
                                <span>L</span><span>M</span><span>X</span><span>J</span><span>V</span><span>S</span><span>D</span>
                              </div>
                            </div>

                            {/* Miembros asignados */}
                            <div className="mb-3">
                              <div className="members-assigned-section">
                                <span className="members-assigned-label">Miembros asignados:</span>
                                <span className="members-count">
                                  {asignaciones.filter((a: any) => a.dietaId === dieta.id && a.activa).length} usuarios
                                </span>
                              </div>
                              <MembersAssigned dietaId={dieta.id} asignaciones={asignaciones} usuarios={usuarios} />
                            </div>

                            

                            {/* Badges diferenciados por duración */}
                            <div className="nutrition-badges-mobile">
                              <div className={`nutrition-badge-mobile ${is15Days ? 'nutrition-badge-15' : is30Days ? 'nutrition-badge-30' : 'nutrition-badge-15'}`}>
                                {is30Days ? "📅 Plan Mensual (30d)" : 
                                 is15Days ? "📋 Plan Quincenal (15d)" : 
                                 "⚡ Plan Semanal (7d)"}
                              </div>
                              <div className={`nutrition-badge-mobile ${
                                totalComidas > 0 
                                  ? (is15Days ? 'nutrition-badge-15' : is30Days ? 'nutrition-badge-30' : 'nutrition-badge-15')
                                  : "border-orange-200 text-orange-700 bg-orange-50"
                              }`}>
                                {totalComidas > 0 ? "Lista" : "🔄 En desarrollo"}
                              </div>
                              {dieta.duracionDias && dieta.duracionDias > 7 && (
                                <div className={`nutrition-badge-mobile ${is15Days ? 'nutrition-badge-15' : 'nutrition-badge-30'}`}>
                                  {is30Days ? "4 semanas completas" : "2 semanas + 1 día"}
                                </div>
                              )}
                            </div>

                            {/* Acciones optimizadas para móvil */}
                            <div className="nutrition-actions-mobile">
                              <button
                                className="nutrition-action-btn-mobile"
                                onClick={() => {
                                  setSelectedDiet(dieta);
                                  setShowDetailsDialog(true);
                                }}
                              >
                                <Eye className="h-3 w-3 mr-1 inline" />
                                Ver
                              </button>
                              <button
                                className="nutrition-action-btn-mobile"
                                onClick={() => startEditDiet(dieta)}
                              >
                                <Edit className="h-3 w-3 mr-1 inline" />
                                Editar
                              </button>
                              <button
                                className="nutrition-action-btn-mobile"
                                onClick={() => {
                                  setSelectedDiet(dieta);
                                  setShowDeleteDialog(true);
                                }}
                              >
                                <Trash2 className="h-3 w-3 mr-1 inline" />
                                Borrar
                              </button>
                            </div>

                            {/* Botón de asignar con color diferenciado */}
                            <button
                              className={`nutrition-assign-btn-mobile ${is15Days ? 'nutrition-assign-btn-15' : is30Days ? 'nutrition-assign-btn-30' : 'nutrition-assign-btn-15'}`}
                              onClick={() => {
                                setSelectedDiet(dieta);
                                setSelectedUsers([]);
                                assignForm.reset();
                                setShowAssignDialog(true);
                              }}
                            >
                              <Users className="h-3 w-3 mr-2 inline" />
                              Asignar a Usuarios
                            </button>
                          </div>

                          {/* Footer con información mínima */}
                          <div className="nutrition-footer-mobile">
                            <div className="nutrition-footer-date">
                              {new Date(dieta.createdAt).toLocaleDateString('es-ES', {
                                day: 'numeric',
                                month: 'short'
                              })}
                            </div>
                            <div className="nutrition-footer-id">ID: {dieta.id}</div>
                          </div>

                            </Card>
                      );
                    })}
                  </div>

                  {/* Indicador de scroll */}
                  {dietas.length > 3 && (
                    <div className="text-center py-2">
                      <div className="text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full inline-block">
                        📱 Desliza para ver más dietas
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <ChefHat className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">No hay dietas creadas</h3>
                  <p className="text-muted-foreground mb-4">
                    Crea tu primera dieta semanal para comenzar a asignarla a tus clientes
                  </p>
                  <Button onClick={() => setShowCreateDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Crear Primera Dieta
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Dialog para crear dieta - Mobile Optimized */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="p-0 gap-0 max-w-full h-screen max-h-screen" hideCloseButton={true}>
            <div className="flex flex-col h-full bg-gray-50 w-full">
              {/* Header móvil con diseño inspirado en la imagen */}
              <div className="bg-gradient-to-br from-purple-600 via-purple-500 to-teal-400 p-4 pt-10 flex-shrink-0">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-full flex items-center justify-center">
                      <ChefHat className="h-5 w-5 text-white" />
                    </div>
                    <span className="text-white font-medium text-lg">
                      {isEditMode ? "Editar Dieta Semanal" : "Crear Nueva Dieta Semanal"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => resetForm()}
                    className="w-10 h-10 bg-white/10 backdrop-blur hover:bg-white/20 rounded-full flex items-center justify-center transition-all duration-200"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>

                <div className="text-white/90 text-sm mb-4">
                  Paso {currentStep} de {totalSteps} - {isEditMode ? "Modifica el plan nutricional" : "Diseña un plan nutricional completo para tus clientes"}
                </div>

                {/* Indicador de progreso con diseño moderno */}
                <div className="relative mb-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="flex-1 bg-white/20 rounded-full h-1.5 overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-white to-teal-200 transition-all duration-500 ease-out"
                        style={{ width: `${(currentStep / totalSteps) * 100}%` }}
                      />
                    </div>
                    <div className="w-6 h-6 bg-gradient-to-br from-white to-teal-100 rounded-full flex items-center justify-center">
                      <span className="text-purple-600 text-xs font-bold">{currentStep}</span>
                    </div>
                  </div>

                  {/* Títulos de pasos */}
                  <div className="flex justify-between text-white/80 text-xs">
                    <span className={currentStep >= 1 ? "text-white font-medium" : ""}>Información</span>
                    <span className={currentStep >= 2 ? "text-white font-medium" : ""}>Plan Semanal</span>
                    <span className={currentStep >= 3 ? "text-white font-medium" : ""}>Notas</span>
                    <span className={currentStep >= 4 ? "text-white font-medium" : ""}>Resumen</span>
                  </div>
                </div>

                {/* Botones de navegación en el header - SIEMPRE VISIBLES */}
                <div className="flex gap-3 mt-4">
                  {/* Botón Anterior - OPTIMIZADO PARA MÓVIL */}
                  {currentStep > 1 && (
                    <button
                      type="button"
                      onTouchStart={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onTouchEnd={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setCurrentStep(prev => prev - 1);
                      }}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        // Fallback para desktop
                        setCurrentStep(prev => prev - 1);
                      }}
                      className="flex-1 py-2.5 px-4 bg-white/10 backdrop-blur border border-white/20 text-white rounded-lg font-medium hover:bg-white/20 transition-all duration-200 flex items-center justify-center gap-2 min-h-[44px] active:scale-95"
                      style={{ 
                        WebkitTapHighlightColor: 'transparent',
                        WebkitUserSelect: 'none',
                        userSelect: 'none',
                        touchAction: 'manipulation'
                      }}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Anterior
                    </button>
                  )}

                  {/* Botón Siguiente/Crear - OPTIMIZADO PARA MÓVIL */}
                  <button
                    type="button"
                    onTouchStart={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log("Touch start - botón siguiente/crear");
                    }}
                    onTouchEnd={async (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      
                      console.log("Touch end - currentStep:", currentStep, "isEditMode:", isEditMode);
                      
                      if (currentStep < totalSteps) {
                        // Validaciones por step antes de avanzar
                        if (currentStep === 1) {
                          console.log("Validando paso 1...");
                          
                          // Obtener valores actuales del formulario
                          const formValues = dietForm.getValues();
                          console.log("Form values:", formValues);
                          
                          // Validar campos requeridos del paso 1 (calorías ahora opcional)
                          const isValid = await dietForm.trigger(['nombre', 'duracionDias', 'descripcion']);
                          
                          if (!isValid) {
                            const errors = dietForm.formState.errors;
                            console.log("Validation errors step 1:", errors);
                            
                            // Mostrar errores específicos
                            if (errors.nombre) {
                              toast({
                                title: "⚠️ Nombre requerido",
                                description: "Por favor ingresa un nombre para la dieta",
                                variant: "destructive"
                              });
                              return;
                            }
                            
                            if (errors.duracionDias) {
                              toast({
                                title: "⚠️ Duración requerida",
                                description: "Por favor selecciona la duración del plan (15 o 30 días)",
                                variant: "destructive"
                              });
                              return;
                            }
                            

                            
                            if (errors.descripcion) {
                              toast({
                                title: "⚠️ Descripción requerida",
                                description: "Por favor agrega una descripción del plan",
                                variant: "destructive"
                              });
                              return;
                            }
                            
                            return;
                          }
                          
                          console.log("Step 1 validation passed, proceeding to step 2");
                        }
                        
                        if (currentStep === 2) {
                          console.log("Validando paso 2 (plan semanal)...");
                          
                          if (planSemanal.size === 0) {
                            toast({
                              title: "⚠️ Plan semanal vacío",
                              description: "Por favor agrega al menos una comida al plan semanal",
                              variant: "destructive"
                            });
                            return;
                          }
                          
                          console.log("Step 2 validation passed, proceeding to step 3");
                        }
                        
                        if (currentStep === 3) {
                          console.log("Validando paso 3 (notas adicionales)...");
                          // Las notas adicionales son opcionales, no hay validación requerida
                          console.log("Step 3 validation passed, proceeding to step 4");
                        }
                        
                        console.log("Avanzando al siguiente paso:", currentStep + 1);
                        setCurrentStep(prev => prev + 1);
                      } else {
                        console.log("Último paso - procesando dieta...");
                        
                        // Último paso - crear/actualizar dieta
                        if (planSemanal.size === 0) {
                          toast({
                            title: "⚠️ Plan incompleto",
                            description: "Por favor agrega al menos una comida al plan semanal",
                            variant: "destructive"
                          });
                          return;
                        }

                        // Verificar que el formulario sea válido
                        const isFormValid = await dietForm.trigger();
                        if (!isFormValid) {
                          console.log("Form validation failed on submit");
                          toast({
                            title: "⚠️ Formulario incompleto",
                            description: "Por favor completa todos los campos requeridos",
                            variant: "destructive"
                          });
                          return;
                        }

                        // Obtener datos del formulario y crear/actualizar la dieta
                        const formData = dietForm.getValues();
                        console.log("=== DATOS DEL FORMULARIO ANTES DE ENVIAR ===");
                        console.log("Datos completos:", formData);
                        console.log("Duración específica:", formData.duracionDias);
                        console.log("Nombre:", formData.nombre);
                        console.log("Objetivo calorías:", formData.objetivoCaloriasdiarias);
                        console.log("Descripción:", formData.descripcion);
                        console.log("Modo edición:", isEditMode);
                        
                        try {
                          // Crear el objeto con todos los datos necesarios
                          const dietaCompleta = {
                            ...formData,
                            creadoPor: user.id,
                            duracionDias: formData.duracionDias || 15, // Asegurar que siempre tenga un valor
                            comidas: Array.from(planSemanal.values()).map(comida => ({
                              ...comida,
                              instrucciones: comida.instrucciones || ""
                            }))
                          };
                          
                          console.log("=== DIETA COMPLETA ANTES DE ENVIAR ===");
                          console.log("Duración final:", dietaCompleta.duracionDias);
                          console.log("Objeto completo:", dietaCompleta);
                          
                          if (isEditMode && editingDiet) {
                            updateDietMutation.mutate({
                              ...dietaCompleta,
                              id: editingDiet.id
                            });
                          } else {
                            createDietMutation.mutate(dietaCompleta);
                          }
                        } catch (error) {
                          console.error("Error al procesar dieta:", error);
                          toast({
                            title: "❌ Error",
                            description: "Hubo un problema al procesar la dieta",
                            variant: "destructive"
                          });
                        }
                      }
                    }}
                    onClick={async (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      
                      console.log("Click fallback - currentStep:", currentStep, "isEditMode:", isEditMode);
                      
                      // DUPLICAR LA MISMA LÓGICA DEL TOUCH PARA DESKTOP
                      if (currentStep < totalSteps) {
                        // Validaciones por step antes de avanzar
                        if (currentStep === 1) {
                          const formValues = dietForm.getValues();
                          const isValid = await dietForm.trigger(['nombre', 'duracionDias', 'objetivoCaloriasdiarias', 'descripcion']);
                          
                          if (!isValid) {
                            const errors = dietForm.formState.errors;
                            if (errors.nombre) {
                              toast({ title: "⚠️ Nombre requerido", description: "Por favor ingresa un nombre para la dieta", variant: "destructive" });
                              return;
                            }
                            if (errors.duracionDias) {
                              toast({ title: "⚠️ Duración requerida", description: "Por favor selecciona la duración del plan (15 o 30 días)", variant: "destructive" });
                              return;
                            }
                            if (errors.objetivoCaloriasdiarias) {
                              toast({ title: "⚠️ Objetivo calórico requerido", description: "Por favor define el objetivo calórico diario", variant: "destructive" });
                              return;
                            }
                            return;
                          }
                        }
                        
                        if (currentStep === 2) {
                          if (planSemanal.size === 0) {
                            toast({ title: "⚠️ Plan semanal vacío", description: "Por favor agrega al menos una comida al plan semanal", variant: "destructive" });
                            return;
                          }
                        }
                        
                        setCurrentStep(prev => prev + 1);
                        toast({ title: `✅ Paso ${currentStep} completado`, description: `Avanzando al paso ${currentStep + 1}` });
                      } else {
                        // Procesar dieta final
                        const formData = dietForm.getValues();
                        try {
                          const dietaCompleta = {
                            ...formData,
                            creadoPor: user.id,
                            duracionDias: formData.duracionDias || 15,
                            comidas: Array.from(planSemanal.values()).map(comida => ({ ...comida, instrucciones: comida.instrucciones || "" }))
                          };
                          
                          if (isEditMode && editingDiet) {
                            updateDietMutation.mutate({ ...dietaCompleta, id: editingDiet.id });
                          } else {
                            createDietMutation.mutate(dietaCompleta);
                          }
                        } catch (error) {
                          console.error("Error al procesar dieta:", error);
                          toast({ title: "❌ Error", description: "Hubo un problema al procesar la dieta", variant: "destructive" });
                        }
                      }
                    }}
                    disabled={(createDietMutation.isPending || updateDietMutation.isPending) && currentStep === totalSteps}
                    className={`${currentStep > 1 ? 'flex-1' : 'flex-[2]'} py-2.5 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2 min-h-[44px] active:scale-95 ${
                      currentStep < totalSteps
                        ? "bg-white/90 text-purple-600 hover:bg-white"
                        : "bg-white/90 text-green-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                    }`}
                    style={{ 
                      WebkitTapHighlightColor: 'transparent',
                      WebkitUserSelect: 'none',
                      userSelect: 'none',
                      touchAction: 'manipulation'
                    }}
                  >
                    {currentStep < totalSteps ? (
                      <>
                        Siguiente
                        <ArrowRight className="h-4 w-4" />
                      </>
                    ) : (
                      (createDietMutation.isPending || updateDietMutation.isPending) ? (
                        <>
                          <div className="animate-spin w-4 h-4 border-2 border-green-700 border-t-transparent rounded-full"></div>
                          {isEditMode ? "Actualizando..." : "Creando..."}
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4" />
                          {isEditMode ? "Actualizar" : "Crear Dieta"}
                        </>
                      )
                    )}
                  </button>
                </div>
              </div>

              {/* Contenido con scroll móvil optimizado */}
              <div className="flex-1 bg-white relative overflow-y-auto" style={{
                WebkitOverflowScrolling: 'touch',
                overscrollBehavior: 'contain'
              }}>
                <div className="p-4 pb-32">
                  <Form {...dietForm}>
                    <form onSubmit={dietForm.handleSubmit(onSubmit)}>
                      {/* Step 1: Información básica con diseño móvil moderno */}
                      {currentStep === 1 && (
                        <div className="space-y-6">
                          {/* Icono central y título */}
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Target className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Información Básica de la Dieta</h3>
                            <p className="text-gray-600 text-sm">Define los parámetros principales de tu plan nutricional</p>
                          </div>

                          {/* Formulario con diseño moderno */}
                          <div className="space-y-6">
                            <FormField
                              control={dietForm.control}
                              name="nombre"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                                    <Apple className="h-4 w-4 text-purple-500" />
                                    Nombre de la Dieta
                                  </FormLabel>
                                  <FormControl>
                                    <Input 
                                      placeholder="Ej: Plan de Pérdida de Peso - Semana 1" 
                                      className="h-12 border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg text-base"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={dietForm.control}
                              name="duracionDias"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                                    <Calendar className="h-4 w-4 text-purple-500" />
                                    Duración del Plan
                                  </FormLabel>
                                  <FormControl>
                                    <div className="grid grid-cols-2 gap-3">
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          console.log("Seleccionando 15 días...");
                                          // Cambiar el valor en el field y en el form
                                          field.onChange(15);
                                          dietForm.setValue("duracionDias", 15, { 
                                            shouldValidate: true, 
                                            shouldDirty: true,
                                            shouldTouch: true 
                                          });
                                          // Limpiar errores y validar
                                          dietForm.clearErrors("duracionDias");
                                          setTimeout(async () => {
                                            await dietForm.trigger("duracionDias");
                                            console.log("Duración establecida a 15 días. Valor actual:", dietForm.getValues().duracionDias);
                                            console.log("Field state:", dietForm.getFieldState("duracionDias"));
                                          }, 100);
                                        }}
                                        className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                                          field.value === 15
                                            ? "border-purple-500 bg-purple-50 text-purple-700"
                                            : "border-gray-200 bg-white text-gray-700 hover:border-purple-300"
                                        }`}
                                      >
                                        <div className="text-center">
                                          <div className="text-2xl font-bold mb-1">15</div>
                                          <div className="text-sm font-medium">días</div>
                                          <div className="text-xs mt-1 opacity-75">2 semanas + 1 día</div>
                                        </div>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          console.log("Seleccionando 30 días...");
                                          // Cambiar el valor en el field y en el form
                                          field.onChange(30);
                                          dietForm.setValue("duracionDias", 30, { 
                                            shouldValidate: true, 
                                            shouldDirty: true,
                                            shouldTouch: true 
                                          });
                                          // Limpiar errores y validar
                                          dietForm.clearErrors("duracionDias");
                                          setTimeout(async () => {
                                            await dietForm.trigger("duracionDias");
                                            console.log("Duración establecida a 30 días. Valor actual:", dietForm.getValues().duracionDias);
                                            console.log("Field state:", dietForm.getFieldState("duracionDias"));
                                          }, 100);
                                        }}
                                        className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                                          field.value === 30
                                            ? "border-purple-500 bg-purple-50 text-purple-700"
                                            : "border-gray-200 bg-white text-gray-700 hover:border-purple-300"
                                        }`}
                                      >
                                        <div className="text-center">
                                          <div className="text-2xl font-bold mb-1">30</div>
                                          <div className="text-sm font-medium">días</div>
                                          <div className="text-xs mt-1 opacity-75">4 semanas completas</div>
                                        </div>
                                      </button>
                                    </div>
                                  </FormControl>
                                  <div className="text-sm text-gray-600 mt-2">
                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                      <div className="font-medium text-blue-900 mb-1">¿Cómo funciona?</div>
                                      <ul className="text-xs text-blue-800 space-y-1">
                                        <li>• <span className="font-medium">15 días:</span> Tu plan semanal se duplica automáticamente por 2 semanas completas + 1 día</li>
                                        <li>• <span className="font-medium">30 días:</span> Tu plan semanal se repite 4 semanas completas (todos los días)</li>
                                        <li>• <span className="font-medium">Sin fechas específicas:</span> El plan se puede reutilizar en cualquier mes</li>
                                      </ul>
                                    </div>
                                  </div>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={dietForm.control}
                              name="objetivoCaloriasdiarias"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                                    <Target className="h-4 w-4 text-purple-500" />
                                    Objetivo Calórico Diario
                                  </FormLabel>
                                  <FormControl>
                                    <div className="relative">
                                      <Input 
                                        type="number" 
                                        placeholder="2000" 
                                        className="h-12 border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg pr-16 text-base"
                                        {...field}
                                        value={field.value || ""}
                                        onChange={(e) => {
                                          const value = e.target.value === "" ? 0 : Number(e.target.value);
                                          field.onChange(value);
                                        }}
                                      />
                                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm font-medium">
                                        cal/día
                                      </span>
                                    </div>
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={dietForm.control}
                              name="descripcion"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                                    <Utensils className="h-4 w-4 text-purple-500" />
                                    Descripción del Plan
                                  </FormLabel>
                                  <FormControl>
                                    <Textarea 
                                      placeholder="Describe los objetivos, características especiales y beneficios de esta dieta semanal..."
                                      className="min-h-[120px] border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg resize-none text-base"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            
                          </div>

                          {/* Plantillas rápidas con diseño moderno */}
                          <div className="bg-gradient-to-br from-gray-50 to-purple-50 rounded-xl p-6 border border-gray-200">
                            <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                              <Clock className="h-5 w-5 text-purple-500" />
                              Plantillas Profesionales
                            </h4>
                            <div className="grid gap-3">
                              {[
                                { 
                                  nombre: "Plan Hipocalórico Moderado", 
                                  calorias: 1600, 
                                  desc: "Reducción de peso controlada - Déficit 20-25%", 
                                  color: "from-red-100 to-red-50 border-red-200",
                                  descripcion: "Plan nutricional hipocalórico diseñado para la reducción gradual de peso corporal. Incluye distribución balanceada de macronutrientes con énfasis en proteínas de alto valor biológico y micronutrientes esenciales."
                                },
                                { 
                                  nombre: "Dieta Normocalórica Equilibrada", 
                                  calorias: 2000, 
                                  desc: "Mantenimiento nutricional - Balance energético", 
                                  color: "from-blue-100 to-blue-50 border-blue-200",
                                  descripcion: "Régimen alimentario normocalórico para mantenimiento del peso corporal ideal. Distribución: 50-60% carbohidratos complejos, 15-20% proteínas, 25-30% lípidos. Incluye fibra dietética y antioxidantes naturales."
                                },
                                { 
                                  nombre: "Plan Hipercalórico para Ganancia", 
                                  calorias: 2600, 
                                  desc: "Desarrollo muscular - Superávit nutricional", 
                                  color: "from-green-100 to-green-50 border-green-200",
                                  descripcion: "Protocolo nutricional hipercalórico para aumento de masa muscular magra. Alta densidad proteica (1.8-2.2g/kg), carbohidratos complejos periworkout y ácidos grasos esenciales para síntesis proteica óptima."
                                },
                                { 
                                  nombre: "Dieta Mediterránea Adaptada", 
                                  calorias: 1900, 
                                  desc: "Cardioprotectora - Rico en Omega-3", 
                                  color: "from-teal-100 to-teal-50 border-teal-200",
                                  descripcion: "Plan basado en la dieta mediterránea con modificaciones clínicas. Rico en ácidos grasos monoinsaturados, antioxidantes naturales, fibra soluble e insoluble. Diseñado para salud cardiovascular y control glucémico."
                                },
                                { 
                                  nombre: "Protocolo Anti-Inflamatorio", 
                                  calorias: 1800,
                                  desc: "Modulación inmune - Alimentos funcionales",
                                  color: "from-orange-100 to-orange-50 border-orange-200",
                                  descripcion: "Régimen nutricional diseñado para reducir marcadores inflamatorios. Incluye alimentos ricos en omega-3, polifenoles, curcumina y otros compuestos bioactivos con propiedades antiinflamatorias demostradas científicamente."
                                },
                                {
                                  nombre: "Plan Cetogénico Terapéutico",
                                  calorias: 1700,
                                  desc: "Alto en grasas - Cetosis controlada",
                                  color: "from-purple-100 to-purple-50 border-purple-200",
                                  descripcion: "Dieta cetogénica muy baja en carbohidratos (<50g/día) para inducción de cetosis nutricional. Distribución: 70-75% grasas, 20-25% proteínas, 5-10% carbohidratos. Monitoreo de cetonas recomendado."
                                }
                              ].map((plantilla) => (
                                <button
                                  key={plantilla.nombre}
                                  type="button"
                                  className={`w-full p-4 bg-gradient-to-r ${plantilla.color} border rounded-lg text-left hover:scale-[1.02] transition-all duration-200 shadow-sm hover:shadow-md`}
                                  onClick={async () => {
                                    console.log("Aplicando plantilla:", plantilla.nombre);
                                    dietForm.setValue("nombre", plantilla.nombre, { shouldValidate: true });
                                    dietForm.setValue("objetivoCaloriasdiarias", plantilla.calorias, { shouldValidate: true });
                                    dietForm.setValue("descripcion", plantilla.descripcion, { shouldValidate: true });
                                    // Asegurar que la duración esté establecida
                                    if (!dietForm.getValues().duracionDias) {
                                      dietForm.setValue("duracionDias", 15, { shouldValidate: true });
                                    }
                                    // Trigger form validation
                                    await dietForm.trigger();
                                    console.log("Plantilla aplicada. Valores actuales:", dietForm.getValues());
                                  }}
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex-1 mr-3">
                                      <p className="font-semibold text-gray-900 mb-1 text-sm leading-tight">{plantilla.nombre}</p>
                                      <p className="text-xs text-gray-600 mb-2 leading-snug">{plantilla.desc}</p>
                                      <div className="flex items-center gap-3">
                                        <span className="text-xs text-gray-500 font-medium bg-white/70 px-2 py-1 rounded-full">
                                          {plantilla.calorias} kcal/día
                                        </span>
                                        <span className="text-xs text-gray-500">Plan profesional</span>
                                      </div>
                                    </div>
                                    <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                                  </div>
                                </button>
                              ))}
                            </div>

                            {/* Nota profesional */}
                            <div className="mt-4 p-3 bg-white/70 rounded-lg border border-gray-300">
                              <p className="text-xs text-gray-600 leading-relaxed">
                                <span className="font-medium">💡 Nota clínica:</span> Estas plantillas están basadas en evidencia científica y deben adaptarse según evaluación nutricional individual, antropometría, bioquímica sanguínea y condiciones médicas específicas del paciente.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 2: Plan Semanal con diseño moderno */}
                      {currentStep === 2 && (
                        <div className="space-y-6">
                          {/* Icono central y título */}
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Calendar className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">
                              {isEditMode ? "Editar Plan Nutricional" : `Plan Nutricional de ${dietForm.watch("duracionDias") || 15} Días`}
                            </h3>
                            <p className="text-gray-600 text-sm">
                              {isEditMode 
                                ? "Modifica el plan existente o agrega nuevos días" 
                                : dietForm.watch("duracionDias") === 30 
                                  ? "Crea un plan completo para 4 semanas (30 días). Tu plan semanal se repetirá automáticamente."
                                  : "Crea un plan semanal que se aplicará por 2 semanas completas + 1 día (15 días totales, L-D)."
                              }
                            </p>
                          </div>

                          {/* Información sobre la duración seleccionada */}
                          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 mb-6">
                            <div className="flex items-start gap-3">
                              <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                                <span className="text-white text-xs font-bold">📅</span>
                              </div>
                              <div className="flex-1">
                                <h5 className="font-bold text-blue-900 mb-2">Plan de {dietForm.watch("duracionDias") || 15} días seleccionado</h5>
                                <div className="text-blue-800 text-sm space-y-1">
                                  {dietForm.watch("duracionDias") === 30 ? (
                                    <>
                                      <div>• <span className="font-medium">4 semanas completas:</span> Tu plan semanal se repetirá 4 veces</div>
                                      <div>• <span className="font-medium">30 días total:</span> Incluye fines de semana</div>
                                      <div>• <span className="font-medium">Cobertura completa:</span> Lunes a Domingo durante todo el mes</div>
                                    </>
                                  ) : (
                                    <>
                                      <div>• <span className="font-medium">2 semanas completas:</span> Lunes a Domingo (14 días) + 1 día adicional</div>
                                      <div>• <span className="font-medium">15 días total:</span> Incluyendo fines de semana</div>
                                      <div>• <span className="font-medium">Máxima flexibilidad:</span> Todos los días de la semana disponibles</div>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Distribución de días según duración */}
                          <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm mb-6">
                            <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                              <Target className="h-5 w-5 text-green-500" />
                              Distribución del Plan de {dietForm.watch("duracionDias") || 15} Días
                            </h4>
                            
                            {dietForm.watch("duracionDias") === 30 ? (
                              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                {[1, 2, 3, 4].map((semana) => (
                                  <div key={semana} className="bg-gradient-to-br from-purple-50 to-teal-50 rounded-lg p-3 border border-purple-200">
                                    <div className="text-center">
                                      <div className="text-lg font-bold text-purple-700 mb-1">Semana {semana}</div>
                                      <div className="text-sm text-purple-600 mb-2">Días {(semana-1)*7 + 1}-{semana*7}</div>
                                      <div className="flex justify-center gap-1">
                                        {["L", "M", "X", "J", "V", "S", "D"].map((dia, index) => (
                                          <div key={index} className="w-6 h-6 bg-purple-100 rounded text-xs flex items-center justify-center text-purple-700 font-medium">
                                            {dia}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[1, 2].map((semana) => (
                                  <div key={semana} className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-3 border border-blue-200">
                                    <div className="text-center">
                                      <div className="text-lg font-bold text-blue-700 mb-1">Semana {semana}</div>
                                      <div className="text-sm text-blue-600 mb-2">Días {(semana-1)*7 + 1}-{Math.min(semana*7, 15)}</div>
                                      <div className="flex justify-center gap-1">
                                        {["L", "M", "X", "J", "V", "S", "D"].map((dia, index) => (
                                          <div key={index} className="w-6 h-6 bg-blue-100 rounded text-xs flex items-center justify-center text-blue-700 font-medium">
                                            {dia}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                                {/* Día adicional */}
                                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-3 border border-green-200">
                                  <div className="text-center">
                                    <div className="text-lg font-bold text-green-700 mb-1">Día Extra</div>
                                    <div className="text-sm text-green-600 mb-2">Día 15</div>
                                    <div className="flex justify-center gap-1">
                                      <div className="w-6 h-6 bg-green-100 rounded text-xs flex items-center justify-center text-green-700 font-medium">
                                        L
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                            
                            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                              <p className="text-sm text-gray-700">
                                <span className="font-medium">📋 Resumen:</span> Tu plan semanal base se aplicará automáticamente a {dietForm.watch("duracionDias") === 30 ? "las 4 semanas completas" : "las 2 semanas completas + 1 día"}. 
                                Solo necesitas crear el plan de una semana y el sistema lo extenderá según la duración seleccionada.
                              </p>
                            </div>
                          </div>

                          {/* Selector de días mejorado para modo edición */}
                          <div className="bg-gray-50 rounded-xl p-4">
                            <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                              <Calendar className="h-5 w-5 text-purple-500" />
                              {isEditMode ? "Calendario de Edición" : "Crear Plan Semanal Base"}
                            </h4>
                            <p className="text-gray-600 text-sm mb-4">
                              {isEditMode 
                                ? "Los días marcados en azul ya tienen comidas programadas. Haz clic en ellos para editar o selecciona días vacíos para crear nuevas comidas."
                                : `Diseña tu plan semanal base. Este patrón se repetirá automáticamente durante los ${dietForm.getValues().duracionDias || 15} días del plan.`
                              }
                            </p>
                            <div className="grid grid-cols-7 gap-2">
                              {diasSemana.map((dia) => {
                                const tieneComidas = tiposComida.some(tipo => getComidaFromPlan(dia.id, tipo));
                                const comidasDelDia = tiposComida.filter(tipo => getComidaFromPlan(dia.id, tipo));
                                const totalCalorias = comidasDelDia.reduce((total, tipo) => {
                                  const comida = getComidaFromPlan(dia.id, tipo);
                                  return total + (comida?.calorias || 0);
                                }, 0);

                                return (
                                  <button
                                    key={dia.id}
                                    type="button"
                                    onClick={() => {
                                      // Nuevo comportamiento: siempre permitir toggle, pero con lógica diferente
                                      
                                      // Si el día ya está seleccionado, deseleccionarlo
                                      if (selectedDays.includes(dia.id)) {
                                        setSelectedDays(prev => prev.filter(d => d !== dia.id));
                                        
                                        // Limpiar formulario si era el único día seleccionado
                                        if (selectedDays.length === 1) {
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
                                        }
                                        
                                        toast({
                                          title: "❌ Día deseleccionado",
                                          description: `${dia.nombre} ha sido removido de la selección`,
                                        });
                                        return;
                                      }
                                      
                                      // Si el día tiene comidas, cargar para editar Y seleccionar
                                      if (tieneComidas) {
                                        setActiveDay(dia.id);
                                        toggleDaySelection(dia.id); // Agregarlo a la selección
                                        
                                        // Cargar datos existentes para edición
                                        const resetFields: any = {};
                                        tiposComida.forEach(tipo => {
                                          const comida = getComidaFromPlan(dia.id, tipo);
                                          if (comida) {
                                            resetFields[`${tipo}_nombre`] = comida.nombre;
                                            resetFields[`${tipo}_calorias`] = comida.calorias;
                                            resetFields[`${tipo}_proteinas`] = comida.proteinas;
                                            resetFields[`${tipo}_carbohidratos`] = comida.carbohidratos;
                                            resetFields[`${tipo}_grasas`] = comida.grasas;
                                            resetFields[`${tipo}_ingredientes`] = Array.isArray(comida.ingredientes) 
                                              ? comida.ingredientes.join(", ") 
                                              : comida.ingredientes || "";
                                            resetFields[`${tipo}_instrucciones`] = comida.instrucciones || "";
                                          }
                                        });
                                        setCurrentComida({ ...currentComida, ...resetFields });
                                        toast({
                                          title: "📝 Día seleccionado para edición",
                                          description: `${dia.nombre} seleccionado. Comidas cargadas para editar. Puedes seleccionar más días o aplicar cambios.`,
                                        });
                                      } else {
                                        // Comportamiento normal de selección para días vacíos
                                        toggleDaySelection(dia.id);
                                        toast({
                                          title: "✅ Día seleccionado",
                                          description: `${dia.nombre} agregado para crear nuevas comidas`,
                                        });
                                      }
                                    }}
                                    className={`relative p-3 rounded-lg text-center transition-all group ${
                                      selectedDays.includes(dia.id)
                                        ? "bg-purple-500 text-white shadow-lg transform scale-105"
                                        : tieneComidas
                                        ? "bg-gradient-to-br from-blue-100 to-blue-200 border-2 border-blue-400 text-blue-800 hover:border-blue-500 hover:shadow-md cursor-pointer"
                                        : "bg-white border border-gray-200 text-gray-700 hover:border-purple-300 hover:bg-purple-50"
                                    }`}
                                  >
                                    {/* Indicador de día con comidas - visible siempre */}
                                    {tieneComidas && (
                                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white flex items-center justify-center">
                                        <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                                      </div>
                                    )}

                                    <div className="text-xs font-medium">{dia.nombre.slice(0, 3)}</div>
                                    <div className="text-[10px] opacity-75">{dia.id}</div>

                                    {/* Estado visual según el contexto */}
                                    {selectedDays.includes(dia.id) && (
                                      <div className="mt-1">
                                        <Check className="h-3 w-3 mx-auto" />
                                      </div>
                                    )}

                                    {/* Info adicional para días con comidas */}
                                    {tieneComidas && !selectedDays.includes(dia.id) && (
                                      <div className="mt-1 space-y-1">
                                        <div className="w-2 h-2 bg-blue-600 rounded-full mx-auto"></div>
                                        <div className="text-[8px] text-blue-700 font-medium">{comidasDelDia.length}</div>
                                      </div>
                                    )}

                                    {/* Tooltip hover para días con comidas */}
                                    {tieneComidas && (
                                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap z-10">
                                        {comidasDelDia.length} comidas • {totalCalorias} cal
                                        <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-2 border-r-2 border-t-2 border-transparent border-t-gray-900"></div>
                                      </div>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Leyenda mejorada con nueva funcionalidad */}
                            <div className="mt-4 p-3 bg-white rounded-lg border border-gray-200">
                              <div className="space-y-3">
                                <h6 className="font-medium text-gray-800 text-sm">Cómo usar el calendario:</h6>
                                <div className="flex items-center gap-6 text-xs text-gray-600 flex-wrap">
                                  <div className="flex items-center gap-2">
                                    <div className="relative">
                                      <div className="w-4 h-4 bg-gradient-to-br from-blue-100 to-blue-200 border border-blue-400 rounded"></div>
                                      <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-green-500 rounded-full border border-white"></div>
                                    </div>
                                    <span>Día con comidas (clic para seleccionar/editar)</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 bg-purple-500 rounded flex items-center justify-center">
                                      <Check className="h-2 w-2 text-white" />
                                    </div>
                                    <span>Día seleccionado (clic para deseleccionar)</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 border border-gray-300 rounded bg-white"></div>
                                    <span>Día vacío (clic para crear)</span>
                                  </div>
                                </div>
                                
                                <div className="bg-blue-50 border border-blue-200 rounded p-2 text-xs text-blue-800">
                                  <div className="font-medium mb-1">💡 Funcionalidades:</div>
                                  <ul className="space-y-1">
                                    <li>• <span className="font-medium">Seleccionar:</span> Haz clic en cualquier día para agregarlo a tu selección</li>
                                    <li>• <span className="font-medium">Deseleccionar:</span> Haz clic nuevamente en un día seleccionado para quitarlo</li>
                                    <li>• <span className="font-medium">Editar existente:</span> Selecciona días con comidas para cargar y modificar</li>
                                    <li>• <span className="font-medium">Aplicar cambios:</span> Decide si aplicar solo al día editado o a todos los seleccionados</li>
                                  </ul>
                                </div>
                              </div>
                            </div>

                            {selectedDays.length > 0 && (
                              <div className="mt-4 p-3 bg-purple-50 rounded-lg border border-purple-200">
                                <div className="text-sm mb-3">
                                  <span className="font-medium text-purple-900">
                                    {selectedDays.length} día{selectedDays.length !== 1 ? 's' : ''} seleccionado{selectedDays.length !== 1 ? 's' : ''}:
                                  </span>
                                  <div className="text-purple-700 font-medium mt-2 space-y-1">
                                    {selectedDays.map(id => {
                                      const dia = diasSemana.find(d => d.id === id);
                                      const tieneComidas = tiposComida.some(tipo => getComidaFromPlan(id, tipo));
                                      const numComidas = tiposComida.filter(tipo => getComidaFromPlan(id, tipo)).length;
                                      
                                      return (
                                        <div key={id} className="flex items-center justify-between">
                                          <span>{dia?.nombre}</span>
                                          {tieneComidas && (
                                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                                              {numComidas} comida{numComidas !== 1 ? 's' : ''} existente{numComidas !== 1 ? 's' : ''}
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Advertencia si hay días con comidas existentes */}
                                {selectedDays.some(id => tiposComida.some(tipo => getComidaFromPlan(id, tipo))) && (
                                  <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded-lg">
                                    <div className="text-xs text-amber-800">
                                      <span className="font-medium">⚠️ Aviso:</span> Al crear el plan se te preguntará si quieres sobrescribir las comidas existentes o solo agregar a días vacíos.
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Formulario para plan completo */}
                          {selectedDays.length > 0 && (
                            <div className="space-y-6">
                              <div className="bg-gradient-to-br from-purple-50 to-teal-50 rounded-xl p-6 border border-purple-200">
                                <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                  <Utensils className="h-5 w-5 text-purple-500" />
                                  Crear Plan Nutricional Completo
                                </h4>
                                <p className="text-gray-600 text-sm mb-6">
                                  Diseña las 4 comidas principales que se aplicarán a los días seleccionados: <span className="font-medium text-purple-700">{selectedDays.map(id => diasSemana.find(d => d.id === id)?.nombre).join(", ")}</span>
                                </p>

                                {/* Alerta informativa sobre el scroll */}
                                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 mb-6">
                                  <div className="flex items-start gap-3">
                                    <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                                      <span className="text-white text-xs font-bold">ℹ</span>
                                    </div>
                                    <div>
                                      <h5 className="font-medium text-blue-900 mb-1">Información importante</h5>
                                      <p className="text-blue-800 text-sm leading-relaxed">
                                        A continuación verás el formulario para las 4 comidas del día. <span className="font-medium">Desplázate hacia abajo</span> para completar todos los campos: desayuno, almuerzo, merienda y cena.
                                      </p>
                                      <div className="mt-2 flex items-center gap-2 text-blue-700 text-xs">
                                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                                        <span>Completa todos los campos necesarios</span>
                                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                                        <span>Scroll para ver más comidas</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Formulario para plan completo con scroll mejorado */}
                                <div className="space-y-5 max-h-[60vh] overflow-y-auto" style={{
                                  WebkitOverflowScrolling: 'touch',
                                  overscrollBehavior: 'contain'
                                }}>
                                  {tiposComida.map((tipoComida) => (
                                    <div key={tipoComida} className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                                      <h5 className="font-medium text-gray-900 mb-4 capitalize flex items-center gap-2">
                                        {tipoComida === "desayuno" && "🌅"}
                                        {tipoComida === "almuerzo" && "🌞"}
                                        {tipoComida === "merienda" && "🥨"}
                                        {tipoComida === "cena" && "🌙"}
                                        {tipoComida}
                                      </h5>

                                      <div className="space-y-4">
                                          <div>
                                            <Label className="text-sm text-gray-700 mb-2 block font-medium">Nombre del platillo</Label>
                                            <Input
                                              placeholder={`Ej: ${tipoComida === "desayuno" ? "Avena con frutas y miel" : tipoComida === "almuerzo" ? "Pollo a la plancha con verduras" : tipoComida === "merienda" ? "Yogur griego con frutos secos" : "Salmón con quinoa y brócoli"}`}
                                              className="h-11 border-gray-200 focus:border-purple-500 rounded-lg"
                                              value={currentComida[`${tipoComida}_nombre`] || ""}
                                              onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipoComida}_nombre`]: e.target.value }))}
                                            />
                                          </div>

                                          <div>
                                            <Label className="text-sm text-gray-700 mb-2 block font-medium">Información Nutricional</Label>
                                            <div className="grid grid-cols-4 gap-3">
                                              <div>
                                                <Label className="text-xs text-gray-600 mb-1 block">Calorías</Label>
                                                <Input
                                                  type="number"
                                                  placeholder="0"
                                                  className="h-9 text-sm border-gray-200 focus:border-purple-500 rounded"
                                                  value={currentComida[`${tipoComida}_calorias`] || ""}
                                                  onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipoComida}_calorias`]: Number(e.target.value) }))}
                                                />
                                              </div>
                                              <div>
                                                <Label className="text-xs text-gray-600 mb-1 block">Proteínas (g)</Label>
                                                <Input
                                                  type="number"
                                                  placeholder="0"
                                                  className="h-9 text-sm border-gray-200 focus:border-purple-500 rounded"
                                                  value={currentComida[`${tipoComida}_proteinas`] || ""}
                                                  onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipoComida}_proteinas`]: Number(e.target.value) }))}
                                                />
                                              </div>
                                              <div>
                                                <Label className="text-xs text-gray-600 mb-1 block">Carbohidratos (g)</Label>
                                                <Input
                                                  type="number"
                                                  placeholder="0"
                                                  className="h-9 text-sm border-gray-200 focus:border-purple-500 rounded"
                                                  value={currentComida[`${tipoComida}_carbohidratos`] || ""}
                                                  onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipoComida}_carbohidratos`]: Number(e.target.value) }))}
                                                />
                                              </div>
                                              <div>
                                                <Label className="text-xs text-gray-600 mb-1 block">Grasas (g)</Label>
                                                <Input
                                                  type="number"
                                                  placeholder="0"
                                                  className="h-9 text-sm border-gray-200 focus:border-purple-500 rounded"
                                                  value={currentComida[`${tipoComida}_grasas`] || ""}
                                                  onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipoComida}_grasas`]: Number(e.target.value) }))}
                                                />
                                              </div>
                                            </div>
                                          </div>

                                          <div>
                                            <Label className="text-sm text-gray-700 mb-2 block font-medium">Ingredientes principales</Label>
                                            <Input
                                              placeholder="Ej: Pollo, brócoli, arroz integral, aceite de oliva"
                                              className="h-10 text-sm border-gray-200 focus:border-purple-500 rounded-lg"
                                              value={currentComida[`${tipoComida}_ingredientes`] || ""}
                                              onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipoComida}_ingredientes`]: e.target.value }))}
                                            />
                                          </div>

                                          <div>
                                            <Label className="text-sm text-gray-700 mb-2 block font-medium">Instrucciones de preparación (opcional)</Label>
                                            <Textarea
                                              placeholder="Instrucciones paso a paso para preparar esta comida..."
                                              className="h-20 text-sm border-gray-200 focus:border-purple-500 rounded-lg resize-none"
                                              value={currentComida[`${tipoComida}_instrucciones`] || ""}
                                              onChange={(e) => setCurrentComida(prev => ({ ...prev, [`${tipoComida}_instrucciones`]: e.target.value }))}
                                            />
                                          </div>
                                        </div>
                                    </div>
                                  ))}
                                </div>

                                <div className="mt-6 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                                  <h5 className="font-medium text-green-900 mb-2 flex items-center gap-2">
                                    <CheckCircle className="h-5 w-5" />
                                    Resumen del Plan
                                  </h5>
                                  <div className="text-sm text-green-800 space-y-1">
                                    <div>• Se crearán <span className="font-medium">4 comidas completas</span> (desayuno, almuerzo, merienda, cena)</div>
                                    <div>• Se aplicarán a <span className="font-medium">{selectedDays.length} días</span> seleccionados</div>
                                    <div>• Total de comidas generadas: <span className="font-medium">{selectedDays.length * 4}</span></div>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={assignToSelectedDays}
                                  className="w-full mt-6 bg-gradient-to-r from-green-500 to-emerald-500 text-white py-4 px-6 rounded-lg font-medium hover:from-green-600 hover:to-emerald-600 transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
                                >
                                  <CheckCircle className="h-5 w-5" />
                                  {(() => {
                                    const diasConComidas = selectedDays.filter(id => 
                                      tiposComida.some(tipo => getComidaFromPlan(id, tipo))
                                    );
                                    const diasVacios = selectedDays.length - diasConComidas.length;
                                    
                                    if (diasConComidas.length > 0 && diasVacios > 0) {
                                      return `Crear/Actualizar Plan para ${selectedDays.length} Días (${diasConComidas.length} con comidas existentes)`;
                                    } else if (diasConComidas.length > 0) {
                                      return `Actualizar Plan para ${selectedDays.length} Días (${selectedDays.length * 4} comidas)`;
                                    } else {
                                      return `Crear Plan para ${selectedDays.length} Días (${selectedDays.length * 4} comidas)`;
                                    }
                                  })()}
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Plan summary cuando hay comidas creadas - Mejorado con gestión de días */}
                          {selectedDays.length === 0 && planSemanal.size > 0 && (
                            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200">
                              <h4 className="font-semibold text-green-900 mb-4 flex items-center gap-2">
                                <CheckCircle className="h-5 w-5" />
                                Plan Nutricional Creado - Previsualización
                              </h4>
                              
                              <div className="grid grid-cols-2 gap-4 mb-4">
                                <div className="text-center p-3 bg-white rounded-lg">
                                  <div className="text-2xl font-bold text-green-600">{planSemanal.size}</div>
                                  <div className="text-sm text-green-700">Comidas programadas</div>
                                </div>
                                <div className="text-center p-3 bg-white rounded-lg">
                                  <div className="text-2xl font-bold text-green-600">
                                    {new Set(Array.from(planSemanal.values()).map(c => c.dia)).size}
                                  </div>
                                  <div className="text-sm text-green-700">Días con comidas</div>
                                </div>
                              </div>

                              {/* Vista detallada de días con comidas y controles */}
                              <div className="space-y-4">
                                <div className="bg-white rounded-lg p-4 border border-green-200">
                                  <h5 className="font-medium text-green-900 mb-3 flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    Días con Comidas Programadas
                                  </h5>
                                  
                                  <div className="space-y-3">
                                    {Array.from(new Set(Array.from(planSemanal.values()).map(c => c.dia)))
                                      .sort((a, b) => a - b)
                                      .map(dia => {
                                        const diaInfo = diasSemana.find(d => d.id === dia);
                                        const comidasDelDia = tiposComida.filter(tipo => getComidaFromPlan(dia, tipo));
                                        const totalCalorias = comidasDelDia.reduce((total, tipo) => {
                                          const comida = getComidaFromPlan(dia, tipo);
                                          return total + (comida?.calorias || 0);
                                        }, 0);

                                        return (
                                          <div key={dia} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                                            <div className="flex items-center gap-3">
                                              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                                                {dia}
                                              </div>
                                              <div>
                                                <div className="font-medium text-gray-900">{diaInfo?.nombre}</div>
                                                <div className="text-sm text-gray-600">
                                                  {comidasDelDia.length} comidas • {totalCalorias} cal
                                                </div>
                                              </div>
                                            </div>
                                            
                                            <div className="flex items-center gap-2">
                                              {/* Botón para editar día específico */}
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setActiveDay(dia);
                                                  setSelectedDays([dia]);
                                                  // Cargar datos existentes para edición
                                                  const resetFields: any = {};
                                                  tiposComida.forEach(tipo => {
                                                    const comida = getComidaFromPlan(dia, tipo);
                                                    if (comida) {
                                                      resetFields[`${tipo}_nombre`] = comida.nombre;
                                                      resetFields[`${tipo}_calorias`] = comida.calorias;
                                                      resetFields[`${tipo}_proteinas`] = comida.proteinas;
                                                      resetFields[`${tipo}_carbohidratos`] = comida.carbohidratos;
                                                      resetFields[`${tipo}_grasas`] = comida.grasas;
                                                      resetFields[`${tipo}_ingredientes`] = Array.isArray(comida.ingredientes) 
                                                        ? comida.ingredientes.join(", ") 
                                                        : comida.ingredientes || "";
                                                      resetFields[`${tipo}_instrucciones`] = comida.instrucciones || "";
                                                    }
                                                  });
                                                  setCurrentComida({ ...currentComida, ...resetFields });
                                                  toast({
                                                    title: "📝 Editando día específico",
                                                    description: `Editando ${diaInfo?.nombre}. Puedes seleccionar más días o aplicar cambios solo a este día.`,
                                                  });
                                                }}
                                                className="px-3 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600 transition-colors"
                                              >
                                                Editar
                                              </button>
                                              
                                              {/* Botón para eliminar todas las comidas del día */}
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const confirmar = window.confirm(
                                                    `¿Estás seguro de que quieres eliminar todas las comidas del ${diaInfo?.nombre}?\n\n` +
                                                    `Se eliminarán ${comidasDelDia.length} comidas (${totalCalorias} calorías total).`
                                                  );
                                                  
                                                  if (confirmar) {
                                                    const newPlan = new Map(planSemanal);
                                                    tiposComida.forEach(tipo => {
                                                      const key = `${dia}-${tipo}`;
                                                      newPlan.delete(key);
                                                    });
                                                    setPlanSemanal(newPlan);
                                                    
                                                    toast({
                                                      title: "🗑️ Día eliminado",
                                                      description: `Se eliminaron todas las comidas del ${diaInfo?.nombre}`,
                                                    });
                                                  }
                                                }}
                                                className="px-3 py-1 bg-red-500 text-white rounded text-xs hover:bg-red-600 transition-colors"
                                              >
                                                Eliminar
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                  </div>
                                </div>
                                
                                <div className="text-sm text-green-800 space-y-2 bg-green-100 rounded-lg p-3">
                                  <p className="font-medium">💡 Opciones disponibles:</p>
                                  <ul className="space-y-1 ml-4">
                                    <li>• <span className="font-medium">Editar:</span> Modifica las comidas del día específico</li>
                                    <li>• <span className="font-medium">Eliminar:</span> Borra todas las comidas del día</li>
                                    <li>• <span className="font-medium">Agregar días:</span> Selecciona días vacíos arriba para crear nuevas comidas</li>
                                    <li>• <span className="font-medium">Continuar:</span> Procede al siguiente paso cuando estés satisfecho</li>
                                  </ul>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Mensaje cuando no hay días seleccionados ni comidas creadas */}
                          {selectedDays.length === 0 && planSemanal.size === 0 && (
                            <div className="text-center py-12">
                              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Calendar className="h-8 w-8 text-gray-400" />
                              </div>
                              <h4 className="font-semibold text-gray-900 mb-2">Selecciona los días</h4>
                              <p className="text-gray-600 text-sm">
                                Elige uno o más días de la semana para crear el plan nutricional
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Step 3: Notas Adicionales */}
                      {currentStep === 3 && (
                        <div className="space-y-6">
                          {/* Icono central y título */}
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-orange-400 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Target className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Notas Adicionales del Entrenador</h3>
                            <p className="text-gray-600 text-sm">
                              Agrega información importante sobre suplementos, timing de entrenos y recomendaciones especiales
                            </p>
                          </div>

                          {/* Formulario de notas adicionales */}
                          <div className="space-y-6">
                            <FormField
                              control={dietForm.control}
                              name="notasAdicionales"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                                    <Target className="h-4 w-4 text-amber-500" />
                                    Notas Adicionales para los Clientes
                                  </FormLabel>
                                  <FormControl>
                                    <Textarea 
                                      placeholder="Escribe aquí las notas adicionales para tus clientes..."
                                      className="min-h-[200px] border-gray-200 focus:border-amber-500 focus:ring-amber-500 rounded-lg resize-none text-base"
                                      {...field}
                                    />
                                  </FormControl>
                                  <div className="text-sm text-gray-600 mt-2">
                                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                                      <div className="font-medium text-amber-900 mb-3">💡 Ejemplos de notas útiles:</div>
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                          <h6 className="font-semibold text-amber-800 mb-2">🥤 Suplementación:</h6>
                                          <ul className="text-xs text-amber-700 space-y-1">
                                            <li>• Proteína whey: 30g post-entreno</li>
                                            <li>• Creatina: 5g diarios</li>
                                            <li>• Vitamina D: 2000 UI/día</li>
                                            <li>• Omega-3: 1g con las comidas</li>
                                          </ul>
                                        </div>
                                        <div>
                                          <h6 className="font-semibold text-amber-800 mb-2">⏰ Timing de Entreno:</h6>
                                          <ul className="text-xs text-amber-700 space-y-1">
                                            <li>• <span className="font-medium">Pre-entreno:</span> Café + banana 30-60 min antes</li>
                                            <li>• <span className="font-medium">Post-entreno:</span> Batido de proteínas inmediatamente</li>
                                            <li>• <span className="font-medium">Comida completa:</span> 1-2 horas después</li>
                                          </ul>
                                        </div>
                                        <div>
                                          <h6 className="font-semibold text-amber-800 mb-2">💧 Hidratación:</h6>
                                          <ul className="text-xs text-amber-700 space-y-1">
                                            <li>• 2-3 litros de agua al día</li>
                                            <li>• +500ml durante el entreno</li>
                                            <li>• Electrolitos en entrenamientos largos</li>
                                          </ul>
                                        </div>
                                        <div>
                                          <h6 className="font-semibold text-amber-800 mb-2">⚠️ Restricciones:</h6>
                                          <ul className="text-xs text-amber-700 space-y-1">
                                            <li>• Sin lácteos si hay intolerancia</li>
                                            <li>• Bajo en sodio para hipertensos</li>
                                            <li>• Sin gluten si es celíaco</li>
                                            <li>• Adaptar porciones según peso</li>
                                          </ul>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            {/* Plantillas rápidas para notas */}
                            <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-6 border border-orange-200">
                              <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                <Clock className="h-5 w-5 text-orange-500" />
                                Plantillas de Notas Profesionales
                              </h4>
                              <div className="grid gap-3">
                                {[
                                  { 
                                    titulo: "Plan de Pérdida de Peso",
                                    contenido: `SUPLEMENTACIÓN RECOMENDADA:
• Proteína whey: 25-30g post-entreno para preservar masa muscular
• L-Carnitina: 2g antes del cardio para optimizar la quema de grasas
• Multivitamínico completo para cubrir déficits nutricionales

TIMING NUTRICIONAL:
• Pre-entreno (30-45 min antes): Café negro + 1 manzana pequeña
• Post-entreno (inmediato): Batido de proteínas con agua
• Comida completa: 1-2 horas después del entreno

HIDRATACIÓN:
• Mínimo 2.5 litros de agua al día
• +500ml durante cada sesión de entrenamiento
• Agregar limón y sal marina para mejor absorción

RECOMENDACIONES ESPECIALES:
• Evitar carbohidratos simples después de las 18:00h
• Realizar 2-3 comidas trampa controladas por semana
• Priorizar el descanso: 7-8 horas de sueño diarias`,
                                    color: "from-red-100 to-pink-50 border-red-200"
                                  },
                                  { 
                                    titulo: "Plan de Ganancia Muscular",
                                    contenido: `SUPLEMENTACIÓN PARA MASA MUSCULAR:
• Proteína whey: 30-40g post-entreno + 25g antes de dormir
• Creatina monohidrato: 5g diarios (cualquier momento)
• BCAA: 10g durante entrenamientos largos (>90 min)
• ZMA: Zinc, Magnesio y B6 antes de dormir

TIMING ANABÓLICO:
• Pre-entreno (60-90 min): Avena + plátano + proteína
• Durante entreno: BCAA si la sesión supera 90 minutos
• Post-entreno (ventana anabólica): Batido + carbohidratos simples
• Antes de dormir: Caseína o proteína de absorción lenta

ESTRATEGIAS NUTRICIONALES:
• Surplus calórico de 300-500 calorías diarias
• 6-7 comidas pequeñas para mantener anabolismo
• Carbohidratos periworkout para máximo rendimiento

HIDRATACIÓN Y RECUPERACIÓN:
• 3-4 litros de agua diarios
• Electrolitos durante entrenamientos intensos
• Descanso activo en días libres`,
                                    color: "from-green-100 to-emerald-50 border-green-200"
                                  },
                                  { 
                                    titulo: "Plan de Mantenimiento Saludable",
                                    contenido: `SUPLEMENTACIÓN BÁSICA:
• Multivitamínico de alta calidad diario
• Omega-3: 1-2g con las comidas principales
• Vitamina D: 2000-4000 UI según exposición solar
• Probióticos para salud intestinal

TIMING EQUILIBRADO:
• Pre-entreno: Alimentación 2-3 horas antes o snack ligero 30 min antes
• Post-entreno: Comida balanceada dentro de las 2 horas siguientes
• Distribución: 4-5 comidas equilibradas a lo largo del día

PRINCIPIOS NUTRICIONALES:
• Balance energético para mantener peso estable
• Enfoque en alimentos integrales y mínimamente procesados
• Flexibilidad para ocasiones sociales (regla 80/20)

ESTILO DE VIDA:
• Hidratación constante: 2-3 litros según actividad
• Sueño reparador: 7-9 horas por noche
• Gestión del estrés: técnicas de relajación
• Actividad física regular: mínimo 150 min/semana`,
                                    color: "from-blue-100 to-indigo-50 border-blue-200"
                                  }
                                ].map((plantilla) => (
                                  <button
                                    key={plantilla.titulo}
                                    type="button"
                                    className={`w-full p-4 bg-gradient-to-r ${plantilla.color} border rounded-lg text-left hover:scale-[1.02] transition-all duration-200 shadow-sm hover:shadow-md`}
                                    onClick={() => {
                                      dietForm.setValue("notasAdicionales", plantilla.contenido, { shouldValidate: true });
                                      toast({
                                        title: "✅ Plantilla aplicada",
                                        description: `Se ha cargado la plantilla: ${plantilla.titulo}`
                                      });
                                    }}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex-1 mr-3">
                                        <p className="font-semibold text-gray-900 mb-1 text-sm leading-tight">{plantilla.titulo}</p>
                                        <p className="text-xs text-gray-600 mb-2 leading-snug line-clamp-2">
                                          {plantilla.contenido.substring(0, 100)}...
                                        </p>
                                        <div className="flex items-center gap-3">
                                          <span className="text-xs text-gray-500 font-medium bg-white/70 px-2 py-1 rounded-full">
                                            Plantilla profesional
                                          </span>
                                        </div>
                                      </div>
                                      <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Preview de las notas actuales */}
                            {dietForm.watch("notasAdicionales") && (
                              <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
                                <h5 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                                  <Eye className="h-4 w-4 text-gray-600" />
                                  Vista Previa de las Notas
                                </h5>
                                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 max-h-40 overflow-y-auto">
                                  <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
                                    {dietForm.watch("notasAdicionales")}
                                  </pre>
                                </div>
                                <div className="mt-3 text-xs text-gray-500">
                                  {dietForm.watch("notasAdicionales").length} caracteres • Esta información será visible para todos los clientes asignados a esta dieta
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Step 4: Resumen con diseño moderno */}
                      {currentStep === 4 && (
                        <div className="space-y-6">
                          {/* Icono central y título */}
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Eye className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Resumen del Plan de {dietForm.watch("duracionDias") || 15} Días</h3>
                            <p className="text-gray-600 text-sm">
                              Revisa tu plan nutricional antes de crearlo. 
                              {dietForm.watch("duracionDias") === 30 ? 
                                " Este plan se aplicará durante 4 semanas completas (30 días)." : 
                                " Este plan se aplicará durante 2 semanas completas + 1 día (15 días totales)."
                              }
                            </p>
                          </div>

                          {/* Alerta informativa sobre la funcionalidad del resumen */}
                          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg p-4 mb-6">
                            <div className="flex items-start gap-3">
                              <div className="w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                                <span className="text-white text-xs font-bold">💡</span>
                              </div>
                              <div>
                                <h5 className="font-medium text-amber-900 mb-1">¿Para qué sirve esta sección?</h5>
                                <p className="text-amber-800 text-sm leading-relaxed mb-2">
                                  Esta es tu <span className="font-medium">última oportunidad para revisar</span> toda la información antes de crear la dieta. Aquí puedes:
                                </p>
                                <ul className="text-amber-800 text-sm space-y-1 ml-4">
                                  <li className="flex items-start gap-2">
                                    <span className="w-1 h-1 bg-amber-600 rounded-full mt-2 flex-shrink-0"></span>
                                    <span>Verificar que todas las comidas estén completas</span>
                                  </li>
                                  <li className="flex items-start gap-2">
                                    <span className="w-1 h-1 bg-amber-600 rounded-full mt-2 flex-shrink-0"></span>
                                    <span>Confirmar las calorías totales del plan semanal</span>
                                  </li>
                                  <li className="flex items-start gap-2">
                                    <span className="w-1 h-1 bg-amber-600 rounded-full mt-2 flex-shrink-0"></span>
                                    <span>Asegurar que cada día tenga las comidas necesarias</span>
                                  </li>
                                </ul>
                                <div className="mt-3 p-2 bg-amber-100 rounded text-xs text-amber-700">
                                  <span className="font-medium">💼 Tip profesional:</span> Una vez creada, la dieta estará lista para asignar a tus clientes inmediatamente.
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Estadísticas del plan */}
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-purple-50 rounded-xl p-4 text-center border border-purple-200">
                              <div className="text-2xl font-bold text-purple-600">{planSemanal.size}</div>
                              <div className="text-purple-700 text-sm font-medium">Comidas base/semana</div>
                              <div className="text-xs text-purple-600 mt-1">
                                = {planSemanal.size * (dietForm.getValues().duracionDias === 30 ? 4 : 3)} comidas totales
                              </div>
                            </div>
                            <div className="bg-teal-50 rounded-xl p-4 text-center border border-teal-200">
                              <div className="text-2xl font-bold text-teal-600">{getTotalCaloriasSemana()}</div>
                              <div className="text-teal-700 text-sm font-medium">Cal/semana base</div>
                              <div className="text-xs text-teal-600 mt-1">
                                ≈ {Math.round(getTotalCaloriasSemana() * (dietForm.watch("duracionDias") === 30 ? 4 : 3))} cal totales
                              </div>
                            </div>
                          </div>

                          {/* Validación específica del plan de 15 días */}
                          {planSemanal.size > 0 && dietForm.watch("duracionDias") === 15 && (
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
                              <div className="flex items-start gap-3">
                                <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                                  <span className="text-white text-xs font-bold">📋</span>
                                </div>
                                <div className="flex-1">
                                  <h5 className="font-bold text-blue-900 mb-2">Validación Plan de 15 Días</h5>
                                  <div className="space-y-2 text-blue-800 text-sm">
                                    <div className="flex items-center justify-between">
                                      <span>Comidas en plan base:</span>
                                      <span className="font-bold">{planSemanal.size}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <span>Días totales (L-D):</span>
                                      <span className="font-bold">15 días</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <span>Comidas totales generadas:</span>
                                      <span className="font-bold text-green-700">{planSemanal.size * (dietForm.watch("duracionDias") === 30 ? 4 : 3)}</span>
                                    </div>
                                    <div className="mt-3 p-2 bg-blue-100 rounded-lg">
                                      <div className="text-xs text-blue-700">
                                        <span className="font-medium">✓ Patrón semanal:</span> Se aplicará por 2 semanas completas + 1 día adicional
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {planSemanal.size > 0 ? (
                            <div className="space-y-4">
                              <h4 className="font-semibold text-gray-900">Plan Detallado</h4>
                              <div className="space-y-3 max-h-[60vh] overflow-y-auto" style={{
                                WebkitOverflowScrolling: 'touch',
                                overscrollBehavior: 'contain'
                              }}>
                                {diasSemana.map((dia) => {
                                  const comidasDelDia = tiposComida.filter(tipo => getComidaFromPlan(dia.id, tipo));
                                  if (comidasDelDia.length === 0) return null;

                                  return (
                                    <div key={dia.id} className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                                      <div className="flex justify-between items-center mb-3">
                                        <h5 className="font-semibold text-gray-900">{dia.nombre}</h5>
                                        <div className="bg-gray-200 text-gray-700 px-2 py-1 rounded-full text-xs font-medium">
                                          {getTotalCaloriasDia(dia.id)} cal
                                        </div>
                                      </div>
                                      <div className="grid grid-cols-2 gap-2">
                                        {comidasDelDia.map((tipo) => {
                                          const comida = getComidaFromPlan(dia.id, tipo);
                                          return (
                                            <div key={tipo} className="bg-white p-3 rounded-lg border border-gray-200">
                                              <div className="font-medium text-gray-900 capitalize text-sm">{tipo}</div>
                                              <div className="text-gray-600 text-xs truncate">{comida?.nombre}</div>
                                              <div className="text-gray-500 text-xs">{comida?.calorias} cal</div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <div className="text-center py-12">
                              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle className="h-8 w-8 text-gray-400" />
                              </div>
                              <h4 className="font-semibold text-gray-900 mb-2">No hay comidas programadas</h4>
                              <p className="text-gray-600 text-sm">
                                Regresa al paso anterior para agregar comidas al plan
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </form>
                  </Form>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog mejorado para asignación de dietas */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent className="w-full max-w-[100vw] h-full max-h-[100vh] sm:w-[95vw] sm:max-w-4xl sm:h-auto sm:max-h-[90vh] p-0 gap-0 overflow-hidden border-0 shadow-2xl rounded-none sm:rounded-2xl m-0" hideCloseButton={true}>
            <ProfessionalAssignmentModal 
              selectedDiet={selectedDiet}
              usuarios={usuarios}
              asignaciones={asignaciones}
              selectedUsers={selectedUsers}
              setSelectedUsers={setSelectedUsers}
              onClose={() => {
                setShowAssignDialog(false);
                setSelectedUsers([]);
              }}
              onAssign={async (userIds) => {
                try {
                  const promises = userIds.map(usuarioId =>
                    fetch("/api/dietas/asignar", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ usuarioId, dietaId: selectedDiet?.id })
                    })
                  );
                  await Promise.all(promises);
                  
                  toast({
                    title: "✅ Dieta asignada exitosamente",
                    description: `La dieta "${selectedDiet?.nombre}" fue asignada a ${userIds.length} usuario(s)`
                  });
                  
                  // Refrescar datos
                  queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
                  queryClient.invalidateQueries({ queryKey: ["/api/dietas/asignaciones"] });
                  queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
                  
                  setSelectedUsers([]);
                  setShowAssignDialog(false);
                } catch (error) {
                  toast({
                    title: "❌ Error al asignar dieta",
                    description: "No se pudo completar la asignación. Intenta nuevamente.",
                    variant: "destructive"
                  });
                }
              }}
              onUnassign={async (userIds) => {
                try {
                  const promises = userIds.map(usuarioId =>
                    fetch("/api/dietas/desasignar", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ usuarioId, dietaId: selectedDiet?.id })
                    })
                  );
                  await Promise.all(promises);
                  
                  toast({
                    title: "✅ Usuarios desasignados",
                    description: `${userIds.length} usuario(s) desasignado(s) de la dieta`
                  });
                  
                  // Refrescar datos
                  queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
                  queryClient.invalidateQueries({ queryKey: ["/api/dietas/asignaciones"] });
                  queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
                  
                  setSelectedUsers([]);
                } catch (error) {
                  toast({
                    title: "❌ Error al desasignar",
                    description: "No se pudo completar la desasignación.",
                    variant: "destructive"
                  });
                }
              }}
            />
          </DialogContent>
        </Dialog>

        {/* Dialog de confirmación profesional para edición de días - Decisión obligatoria */}
        <Dialog open={showEditConfirmDialog} onOpenChange={() => {
          // Prevenir el cierre del modal - decisión obligatoria
        }}>
          <DialogContent className="w-full max-w-[100vw] h-full max-h-[100vh] sm:w-[95vw] sm:max-w-2xl sm:h-auto sm:max-h-[95vh] p-0 gap-0 overflow-hidden border-0 shadow-2xl rounded-none sm:rounded-3xl m-0" hideCloseButton={true}>
            <div className="flex flex-col h-full w-full bg-white">
              {/* Header con gradiente profesional optimizado para móviles */}
              <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 p-4 pt-8 sm:p-6 sm:pt-6 text-white relative overflow-hidden flex-shrink-0">
                {/* Efectos decorativos de fondo */}
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-4 right-4 w-16 h-16 sm:w-24 sm:h-24 bg-white rounded-full blur-3xl"></div>
                  <div className="absolute bottom-2 left-2 w-12 h-12 sm:w-16 sm:h-16 bg-pink-200 rounded-full blur-2xl"></div>
                  <div className="absolute top-1/2 left-1/3 w-6 h-6 sm:w-8 sm:h-8 bg-indigo-200 rounded-full blur-xl"></div>
                </div>

                {/* Contenido del header - Sin botón de cerrar */}
                <div className="relative z-10">
                  <div className="flex items-start gap-3 sm:gap-4 mb-3 sm:mb-4">
                    <div className="w-10 h-10 sm:w-14 sm:h-14 bg-white/20 backdrop-blur-sm rounded-xl sm:rounded-2xl flex items-center justify-center flex-shrink-0">
                      <AlertCircle className="h-5 w-5 sm:h-7 sm:w-7 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg sm:text-xl font-bold mb-1 leading-tight">🎯 Decisión Inteligente Requerida</h3>
                      <p className="text-white/90 text-xs sm:text-sm">Sistema de edición avanzada detectado</p>
                    </div>
                  </div>

                  <div className="bg-white/15 backdrop-blur-sm rounded-lg sm:rounded-xl p-3 sm:p-4 border border-white/20">
                    <p className="text-white/95 text-xs sm:text-sm leading-relaxed">
                      <span className="font-semibold">Situación detectada:</span> Estás editando un día que ya contiene comidas programadas y existen otros días con planes nutricionales activos en el sistema.
                    </p>
                  </div>
                </div>
              </div>

              {editConfirmData && (
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-gray-50 min-h-0" style={{
                  WebkitOverflowScrolling: 'touch',
                  overscrollBehavior: 'contain'
                }}>
                  <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto">
                    {/* Análisis de la situación actual - Stack en móvil */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      {/* Día en edición */}
                      <div className="bg-white rounded-xl p-4 border border-blue-200 shadow-sm">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-md flex-shrink-0">
                            <span className="text-white font-bold text-sm">{editConfirmData.diaEditado}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-gray-900 text-base truncate">
                              {diasSemana.find(d => d.id === editConfirmData.diaEditado)?.nombre}
                            </h4>
                            <p className="text-blue-600 text-xs font-medium">📝 Día en edición activa</p>
                          </div>
                        </div>
                        <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
                          <p className="text-blue-800 text-xs font-medium mb-1">Estado actual:</p>
                          <p className="text-blue-700 text-xs leading-relaxed">Este día contiene comidas que estás modificando ahora mismo</p>
                        </div>
                      </div>

                      {/* Otros días afectados */}
                      <div className="bg-white rounded-xl p-4 border border-purple-200 shadow-sm">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center shadow-md flex-shrink-0">
                            <Calendar className="h-5 w-5 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-gray-900 text-base">Otros días activos</h4>
                            <p className="text-purple-600 text-xs font-medium">⚡ {editConfirmData.otrosDiasConComidas.length} días con comidas</p>
                          </div>
                        </div>
                        <div className="bg-purple-50 rounded-lg p-3 border border-purple-100">
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {editConfirmData.otrosDiasConComidas.map(diaId => {
                              const dia = diasSemana.find(d => d.id === diaId);
                              return (
                                <span key={diaId} className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-semibold border border-purple-200">
                                  {dia?.nombre?.slice(0, 3)}
                                </span>
                              );
                            })}
                          </div>
                          <p className="text-purple-700 text-xs leading-relaxed">Días que también tienen comidas programadas</p>
                        </div>
                      </div>
                    </div>

                    {/* Mensaje de decisión obligatoria */}
                    <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-xl p-4 mb-6">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-xs font-bold">⚠</span>
                        </div>
                        <div>
                          <h5 className="font-bold text-amber-900 mb-1">Decisión Obligatoria</h5>
                          <p className="text-amber-800 text-sm leading-relaxed">
                            Debes seleccionar una de las dos opciones para continuar. Esta decisión determinará cómo se aplicarán los cambios que has realizado.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Opciones de acción con diseño premium móvil - Selección única */}
                    <div className="space-y-4">
                      <div className="text-center mb-4">
                        <h4 className="font-bold text-gray-900 text-lg mb-1">🎛️ Selecciona UNA opción</h4>
                        <p className="text-gray-600 text-sm">Elige cómo quieres que el sistema aplique tus cambios nutricionales</p>
                      </div>
                      
                      <div className="space-y-4">
                        {/* Opción 1: Aplicar solo al día específico */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            try {
                              console.log('=== BOTÓN EDICIÓN ESPECÍFICA PRESIONADO ===');
                              if (editConfirmData && editConfirmData.onConfirm) {
                                console.log('Ejecutando onConfirm con false (edición específica)');
                                setShowEditConfirmDialog(false);
                                setEditConfirmData(null);
                                // Ejecutar después de cerrar el modal
                                setTimeout(() => {
                                  editConfirmData.onConfirm(false);
                                }, 100);
                              } else {
                                console.error('editConfirmData o onConfirm no disponible');
                              }
                            } catch (error) {
                              console.error('Error al aplicar cambios específicos:', error);
                              toast({
                                title: "❌ Error",
                                description: "Hubo un problema al aplicar los cambios",
                                variant: "destructive"
                              });
                            }
                          }}
                          className="w-full p-4 bg-gradient-to-r from-emerald-50 via-green-50 to-teal-50 border-2 border-emerald-200 hover:border-emerald-400 active:border-emerald-500 rounded-xl text-left transition-all duration-200 hover:shadow-md active:shadow-lg touch-manipulation hover:scale-[1.02]"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                              <Check className="h-5 w-5 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-col gap-1 mb-2">
                                <h5 className="font-bold text-emerald-900 text-base">✅ Edición precisa y controlada</h5>
                                <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold border border-emerald-200 self-start">
                                  RECOMENDADO
                                </span>
                              </div>
                              <p className="text-emerald-800 text-sm mb-2 leading-relaxed">
                                Solo aplicar cambios al <span className="font-semibold">{diasSemana.find(d => d.id === editConfirmData.diaEditado)?.nombre}</span>. Los otros días mantendrán sus comidas actuales intactas.
                              </p>
                              <div className="flex items-center gap-2 text-emerald-700">
                                <div className="w-2 h-2 bg-emerald-500 rounded-full flex-shrink-0"></div>
                                <span className="text-xs font-semibold">Edición específica del día seleccionado</span>
                              </div>
                            </div>
                          </div>
                        </button>

                        {/* Opción 2: Aplicar a todos los días */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            try {
                              console.log('=== BOTÓN APLICACIÓN MASIVA PRESIONADO ===');
                              if (editConfirmData && editConfirmData.onConfirm) {
                                console.log('Ejecutando onConfirm con true (aplicación masiva)');
                                setShowEditConfirmDialog(false);
                                setEditConfirmData(null);
                                // Ejecutar después de cerrar el modal
                                setTimeout(() => {
                                  editConfirmData.onConfirm(true);
                                }, 100);
                              } else {
                                console.error('editConfirmData o onConfirm no disponible');
                              }
                            } catch (error) {
                              console.error('Error al aplicar cambios masivos:', error);
                              toast({
                                title: "❌ Error",
                                description: "Hubo un problema al aplicar los cambios",
                                variant: "destructive"
                              });
                            }
                          }}
                          className="w-full p-4 bg-gradient-to-r from-orange-50 via-red-50 to-pink-50 border-2 border-orange-200 hover:border-orange-400 active:border-orange-500 rounded-xl text-left transition-all duration-200 hover:shadow-md active:shadow-lg touch-manipulation hover:scale-[1.02]"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                              <Users className="h-5 w-5 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-col gap-1 mb-2">
                                <h5 className="font-bold text-orange-900 text-base">⚠️ Aplicación Masiva</h5>
                                <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-bold border border-orange-200 self-start">
                                  CUIDADO
                                </span>
                              </div>
                              <p className="text-orange-800 text-sm mb-2 leading-relaxed">
                                Aplicar a <span className="font-semibold">TODOS los días con comidas</span>: {diasSemana.find(d => d.id === editConfirmData.diaEditado)?.nombre} + {editConfirmData.otrosDiasConComidas.map(d => diasSemana.find(ds => ds.id === d)?.nombre).join(", ")}
                              </p>
                              <div className="flex items-center gap-2 text-orange-700">
                                <div className="w-2 h-2 bg-orange-500 rounded-full flex-shrink-0"></div>
                                <span className="text-xs font-semibold">Sobrescribirá {editConfirmData.otrosDiasConComidas.length + 1} días completos</span>
                              </div>
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Panel informativo mejorado */}
                    <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-xs font-bold">💡</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h6 className="font-bold text-gray-900 mb-2 text-sm">Información del Sistema Inteligente</h6>
                          <div className="space-y-1.5 text-xs text-gray-700">
                            <div className="flex items-start gap-2">
                              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                              <span className="leading-relaxed">Esta decisión <span className="font-medium">solo afecta la aplicación actual</span> de tus cambios</span>
                            </div>
                            <div className="flex items-start gap-2">
                              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                              <span className="leading-relaxed">Puedes <span className="font-medium">seguir editando días individuales</span> en cualquier momento</span>
                            </div>
                            <div className="flex items-start gap-2">
                              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                              <span className="leading-relaxed">Los cambios <span className="font-medium">se pueden revertir</span> editando cada día por separado</span>
                            </div>
                            <div className="flex items-start gap-2">
                              <div className="w-1.5 h-1.5 bg-red-500 rounded-full mt-1.5 flex-shrink-0"></div>
                              <span className="leading-relaxed font-medium text-red-700">Debes seleccionar una opción para continuar</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de reasignación de fechas */}
        <Dialog open={showDateReassignmentDialog} onOpenChange={setShowDateReassignmentDialog}>
          <DialogContent className="w-full max-w-[100vw] h-full max-h-[100vh] sm:w-[95vw] sm:max-w-md sm:h-auto sm:max-h-[95vh] p-0 gap-0 overflow-hidden border-0 shadow-2xl rounded-none sm:rounded-3xl m-0">
            <div className="flex flex-col h-full w-full bg-white">
              {/* Header con gradiente */}
              <div className="bg-gradient-to-br from-orange-600 via-orange-500 to-red-500 p-4 pt-8 sm:p-6 sm:pt-6 text-white relative overflow-hidden flex-shrink-0">
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-4 right-4 w-16 h-16 bg-white rounded-full blur-3xl"></div>
                  <div className="absolute bottom-2 left-2 w-12 h-12 bg-orange-200 rounded-full blur-2xl"></div>
                </div>

                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center flex-shrink-0">
                        <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg sm:text-xl font-bold mb-1 leading-tight">Reasignar Fechas</h3>
                        <p className="text-white/90 text-xs sm:text-sm">
                          {dateReassignmentData?.usuarioNombre}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setShowDateReassignmentDialog(false);
                        setDateReassignmentData(null);
                      }}
                      className="w-8 h-8 sm:w-10 sm:h-10 bg-white/10 backdrop-blur hover:bg-white/20 rounded-full flex items-center justify-center transition-all duration-200 flex-shrink-0 ml-2"
                    >
                      <X className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    </button>
                  </div>

                  <div className="bg-white/15 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                    <p className="text-white/95 text-xs sm:text-sm leading-relaxed">
                      Actualiza las fechas de inicio y fin para este usuario. El plan mantendrá su duración original.
                    </p>
                  </div>
                </div>
              </div>

              {/* Contenido del modal */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-gray-50 min-h-0">
                {dateReassignmentData && (
                  <div className="space-y-4 max-w-4xl mx-auto">
                    {/* Información actual */}
                    <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-600" />
                        Fechas Actuales
                      </h4>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                          <div className="text-blue-600 font-medium">Fecha Inicio</div>
                          <div className="text-blue-800 font-bold">
                            {dateReassignmentData.fechaInicio.toLocaleDateString('es-ES')}
                          </div>
                        </div>
                        <div className="bg-red-50 rounded-lg p-3 border border-red-200">
                          <div className="text-red-600 font-medium">Fecha Fin</div>
                          <div className="text-red-800 font-bold">
                            {dateReassignmentData.fechaFin.toLocaleDateString('es-ES')}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 text-xs text-gray-600 bg-gray-100 rounded-lg p-2">
                        Duración del plan: {dateReassignmentData.duracionDias} días
                      </div>
                    </div>

                    {/* Formulario de nuevas fechas */}
                    <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-green-600" />
                        Nuevas Fechas
                      </h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Nueva fecha de inicio
                          </label>
                          <input
                            type="date"
                            value={dateReassignmentData.fechaInicio.toISOString().split('T')[0]}
                            onChange={(e) => {
                              const newStartDate = new Date(e.target.value);
                              const newEndDate = new Date(newStartDate);
                              newEndDate.setDate(newStartDate.getDate() + dateReassignmentData.duracionDias);
                              
                              setDateReassignmentData({
                                ...dateReassignmentData,
                                fechaInicio: newStartDate,
                                fechaFin: newEndDate
                              });
                            }}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Nueva fecha de fin (calculada automáticamente)
                          </label>
                          <input
                            type="date"
                            value={dateReassignmentData.fechaFin.toISOString().split('T')[0]}
                            disabled
                            className="w-full p-3 border border-gray-300 rounded-lg bg-gray-100 text-gray-600"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Se calcula automáticamente manteniendo la duración original de {dateReassignmentData.duracionDias} días
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer con botones */}
              <div className="flex-shrink-0 p-4 sm:p-6 bg-white border-t border-gray-200">
                <div className="flex flex-col sm:flex-row gap-3 max-w-4xl mx-auto">
                  <button
                    onClick={() => {
                      setShowDateReassignmentDialog(false);
                      setDateReassignmentData(null);
                    }}
                    className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-all duration-200"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={async () => {
                      if (!dateReassignmentData) return;
                      
                      try {
                        const response = await fetch(`/api/dietas/asignaciones/${dateReassignmentData.asignacionId}/fechas`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            fechaInicio: dateReassignmentData.fechaInicio.toISOString(),
                            fechaFin: dateReassignmentData.fechaFin.toISOString()
                          })
                        });

                        if (response.ok) {
                          toast({
                            title: "✅ Fechas actualizadas",
                            description: `Las fechas han sido reasignadas para ${dateReassignmentData.usuarioNombre}`,
                          });
                          
                          // Invalidar consultas para refrescar datos
                          queryClient.invalidateQueries({ queryKey: ['/api/dietas/asignaciones'] });
                          
                          setShowDateReassignmentDialog(false);
                          setDateReassignmentData(null);
                        } else {
                          throw new Error('Error al actualizar fechas');
                        }
                      } catch (error) {
                        toast({
                          title: "❌ Error",
                          description: "No se pudieron actualizar las fechas",
                          variant: "destructive"
                        });
                      }
                    }}
                    className="flex-1 py-3 px-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2"
                  >
                    <Calendar className="h-4 w-4" />
                    Reasignar Fechas
                  </button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog de confirmación para eliminar dieta - Diseño profesional mejorado */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent className="w-full max-w-[100vw] h-full max-h-[100vh] sm:w-[95vw] sm:max-w-lg sm:h-auto sm:max-h-[90vh] p-0 gap-0 overflow-hidden border-0 shadow-2xl rounded-none sm:rounded-2xl m-0" hideCloseButton={true}>
            <div className="flex flex-col h-full w-full bg-white">
              {/* Header profesional con gradiente sutil */}
              <div className="bg-gradient-to-r from-red-500 to-red-600 p-4 pt-8 sm:p-6 sm:pt-6 text-white relative overflow-hidden flex-shrink-0">
                {/* Efectos decorativos minimalistas */}
                <div className="absolute inset-0 opacity-10">
                  <div className="absolute top-4 right-4 w-20 h-20 bg-white rounded-full blur-2xl"></div>
                  <div className="absolute bottom-0 left-0 w-16 h-16 bg-red-200 rounded-full blur-xl"></div>
                </div>

                {/* Header limpio y profesional */}
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-12 h-12 bg-white/15 backdrop-blur rounded-xl flex items-center justify-center">
                        <Trash2 className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold">Eliminar Dieta</h3>
                        <p className="text-red-100 text-sm opacity-90">Confirmar eliminación permanente</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setShowDeleteDialog(false);
                        setSelectedDiet(null);
                      }}
                      className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
                    >
                      <X className="w-5 h-5 text-white" />
                    </button>
                  </div>
                </div>
              </div>

              {selectedDiet && (
                <div className="flex-1 overflow-y-auto bg-white" style={{
                  WebkitOverflowScrolling: 'touch',
                  overscrollBehavior: 'contain'
                }}>
                  <div className="p-6">
                    {/* Alerta de advertencia sobre las consecuencias */}
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center flex-shrink-0">
                          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-amber-800 text-sm mb-1">Atención: Eliminación permanente</h4>
                          <p className="text-amber-700 text-xs leading-relaxed">
                            Al eliminar esta dieta se realizarán las siguientes acciones <strong>irreversibles</strong>:
                          </p>
                          <ul className="text-amber-700 text-xs mt-2 space-y-1 ml-2">
                            <li>• Se eliminarán <strong>todas las asignaciones</strong> a usuarios</li>
                            <li>• Se perderán <strong>todos los registros de progreso</strong> relacionados</li>
                            <li>• Los usuarios <strong>no podrán acceder</strong> a esta dieta</li>
                            <li>• La información <strong>no se puede recuperar</strong></li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Información principal de la dieta */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                      {/* Header de la dieta con icono */}
                      <div className="bg-gradient-to-r from-red-50 to-red-100 p-4 border-b border-red-200">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center">
                            <ChefHat className="h-6 w-6 text-white" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-bold text-gray-900 text-lg">{selectedDiet.nombre}</h4>
                            <p className="text-red-600 text-sm">Dieta seleccionada para eliminación</p>
                          </div>
                        </div>
                      </div>

                      {/* Descripción */}
                      <div className="p-4 border-b border-gray-100">
                        <p className="text-gray-600 text-sm leading-relaxed">{selectedDiet.descripcion}</p>
                      </div>

                      {/* Métricas principales */}
                      <div className="p-4">
                        <div className="grid grid-cols-3 gap-4 mb-4">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-red-600">{selectedDiet.objetivoCaloriasdiarias}</div>
                            <div className="text-red-500 text-xs font-medium">cal/día objetivo</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-orange-600">
                              {selectedDiet.comidas ? 
                                (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas.length :
                                 JSON.parse(selectedDiet.comidas || '[]').length) : 0}
                            </div>
                            <div className="text-orange-500 text-xs font-medium">comidas programadas</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-purple-600">
                              {new Set(
                                selectedDiet.comidas ?
                                  (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
                                   JSON.parse(selectedDiet.comidas || '[]')).map((c: any) => c.dia) : []
                              ).size}
                            </div>
                            <div className="text-purple-500 text-xs font-medium">días programados</div>
                          </div>
                        </div>

                        {/* Información del sistema */}
                        <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600 space-y-1">
                          <div className="flex justify-between">
                            <span>ID de la dieta:</span>
                            <span className="font-medium">#{selectedDiet.id}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Fecha de creación:</span>
                            <span className="font-medium">
                              {new Date(selectedDiet.createdAt).toLocaleDateString('es-ES', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Footer con botones de acción profesionales */}
              <div className="bg-gray-50 border-t border-gray-200 p-6 flex-shrink-0">
                <div className="flex gap-3">
                  {/* Botón Cancelar */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteDialog(false);
                      setSelectedDiet(null);
                    }}
                    className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-colors flex items-center justify-center gap-2"
                  >
                    <X className="h-4 w-4" />
                    <span>Cancelar Operación</span>
                  </button>

                  {/* Botón Eliminar */}
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedDiet) {
                        deleteDietMutation.mutate(selectedDiet.id);
                      }
                    }}
                    disabled={deleteDietMutation.isPending}
                    className="flex-1 py-3 px-4 bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    {deleteDietMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                        <span>Eliminando...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-4 w-4" />
                        <span>Eliminar Definitivamente</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para ver detalles - Completamente optimizado para móviles */}
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="w-full h-full max-w-none max-h-none p-0 gap-0 overflow-hidden border-0 rounded-none sm:max-w-7xl sm:max-h-[95vh] sm:border sm:rounded-lg" hideCloseButton={true}>
            {selectedDiet && (
              <div className="flex flex-col h-full bg-white">
                {/* Header móvil optimizado */}
                <div className="bg-gradient-to-br from-purple-600 via-purple-500 to-teal-400 text-white relative overflow-hidden flex-shrink-0">
                  {/* Patrón de fondo decorativo */}
                  <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-2 left-2 w-20 h-20 sm:w-32 sm:h-32 bg-white rounded-full blur-3xl"></div>
                    <div className="absolute bottom-4 right-4 w-16 h-16 sm:w-24 sm:h-24 bg-teal-200 rounded-full blur-2xl"></div>
                    <div className="absolute top-1/2 left-1/3 w-12 h-12 sm:w-16 sm:h-16 bg-purple-200 rounded-full blur-xl"></div>
                  </div>

                  <div className="relative z-10 p-3 pt-10 sm:p-4 sm:pt-6">
                    {/* Header con botón de cerrar prominente en móvil */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0 pr-4">
                        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center flex-shrink-0">
                          <ChefHat className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h2 className="text-base sm:text-xl font-bold mb-1 leading-tight truncate">
                            {selectedDiet.nombre}
                          </h2>
                          <p className="text-white/90 text-xs sm:text-sm leading-tight break-words pr-2 line-clamp-2">
                            {selectedDiet.descripcion && selectedDiet.descripcion.length > 80 
                              ? selectedDiet.descripcion.substring(0, 80) + "..." 
                              : selectedDiet.descripcion
                            }
                          </p>
                        </div>
                      </div>
                      {/* Botón de cerrar más grande y visible en móvil */}
                      <button
                        onClick={() => setShowDetailsDialog(false)}
                        className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 backdrop-blur hover:bg-white/30 rounded-full flex items-center justify-center transition-all duration-200 flex-shrink-0 shadow-lg"
                      >
                        <X className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                      </button>
                    </div>

                    {/* Badges informativos móvil */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      <div className="bg-white/20 backdrop-blur px-2 py-1 rounded-full text-xs font-medium border border-white/20">
                        📅 {selectedDiet.duracionDias || 7}d
                      </div>
                      <div className="bg-white/20 backdrop-blur px-2 py-1 rounded-full text-xs font-medium border border-white/20">
                        {selectedDiet.duracionDias === 30 ? "Mensual" : 
                         selectedDiet.duracionDias === 15 ? "Quincenal" : 
                         "Semanal"}
                      </div>
                      <div className="bg-white/20 backdrop-blur px-2 py-1 rounded-full text-xs font-medium border border-white/20">
                        🍽️ {selectedDiet.comidas ?
                          (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas.length :
                           JSON.parse(selectedDiet.comidas || '[]').length) : 0}
                      </div>
                    </div>

                    {/* Métricas principales compactas */}
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                      <div className="bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                        <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                          <Target className="h-3 w-3 text-white" />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {selectedDiet.objetivoCaloriasdiarias}
                        </div>
                        <div className="text-white/80 text-xs">Cal/día</div>
                      </div>

                      <div className="bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                        <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                          <Activity className="h-3 w-3 text-white" />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {new Set(
                            selectedDiet.comidas ?
                              (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
                               JSON.parse(selectedDiet.comidas || '[]')).map((c: any) => c.dia) : []
                          ).size}
                        </div>
                        <div className="text-white/80 text-xs">Días únicos</div>
                      </div>

                      <div className="bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                        <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                          <TrendingUp className="h-3 w-3 text-white" />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {(() => {
                            const comidas = selectedDiet.comidas ?
                              (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas :
                               JSON.parse(selectedDiet.comidas || '[]')) : [];
                            const duracion = selectedDiet.duracionDias || 7;
                            return comidas.length * (duracion === 30 ? 4 : duracion === 15 ? 3 : 1);
                          })()}
                        </div>
                        <div className="text-white/80 text-xs">Total</div>
                      </div>

                      {/* Métricas adicionales solo en desktop */}
                      <div className="hidden sm:block bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                        <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                          <Calendar className="h-3 w-3 text-white" />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {selectedDiet.duracionDias || 7}
                        </div>
                        <div className="text-white/80 text-xs">Días totales</div>
                      </div>

                      <div className="hidden sm:block bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                        <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                          <Utensils className="h-3 w-3 text-white" />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {selectedDiet.comidas ?
                            (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas.length :
                             JSON.parse(selectedDiet.comidas || '[]').length) : 0}
                        </div>
                        <div className="text-white/80 text-xs">Comidas base</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contenido principal adaptado para móvil */}
                <div className="flex-1 overflow-hidden bg-gray-50">
                  <Tabs defaultValue="weekly" className="h-full flex flex-col">
                    {/* Navegación de pestañas optimizada para móvil */}
                    <div className="border-b bg-white px-4 py-3 flex-shrink-0">
                      <TabsList className="grid w-full grid-cols-3 h-12">
                        <TabsTrigger value="weekly" className="flex flex-col items-center gap-1 text-xs font-medium px-2">
                          <Activity className="h-4 w-4" />
                          <span>Semanal</span>
                        </TabsTrigger>
                        <TabsTrigger value="calendar" className="flex flex-col items-center gap-1 text-xs font-medium px-2">
                          <Calendar className="h-4 w-4" />
                          <span>Calendario</span>
                        </TabsTrigger>
                        <TabsTrigger value="detailed" className="flex flex-col items-center gap-1 text-xs font-medium px-2">
                          <Eye className="h-4 w-4" />
                          <span>Detallado</span>
                        </TabsTrigger>
                      </TabsList>
                    </div>

                    {/* Contenido de pestañas con scroll optimizado para móvil */}
                    <div className="flex-1 overflow-y-auto" style={{
                      WebkitOverflowScrolling: 'touch',
                      overscrollBehavior: 'contain'
                    }}>
                      {/* Vista Semanal - Vista principal para móvil */}
                      <TabsContent value="weekly" className="p-4 pb-6 mt-0 h-full">
                        <WeeklyView selectedDiet={selectedDiet} />
                      </TabsContent>

                      {/* Vista Calendario */}
                      <TabsContent value="calendar" className="p-4 pb-6 mt-0 h-full">
                        <CalendarView selectedDiet={selectedDiet} />
                      </TabsContent>

                      {/* Vista Detallada */}
                      <TabsContent value="detailed" className="p-4 pb-6 mt-0 h-full">
                        <DetailedView selectedDiet={selectedDiet} />
                      </TabsContent>
                    </div>
                  </Tabs>
                </div>

                
              </div>
            )}
          </DialogContent>
        </Dialog>


      </main>

      <TrainerBottomNavigation currentPath="/trainer/nutrition" />
    </div>
  );
}