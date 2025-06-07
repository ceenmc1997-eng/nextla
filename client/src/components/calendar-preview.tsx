
import React from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarPreviewProps {
  duracionDias: number;
  comidas: any[];
}

export default function CalendarPreview({ duracionDias, comidas }: CalendarPreviewProps) {
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  
  // Obtener el primer día del mes y la cantidad de días
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();
  const startingDayOfWeek = firstDayOfMonth.getDay(); // 0 = domingo, 1 = lunes, etc.
  
  // Ajustar para que lunes sea 0
  const adjustedStartingDay = startingDayOfWeek === 0 ? 6 : startingDayOfWeek - 1;
  
  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  
  const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  
  // Calcular qué días estarán activos en el plan
  const today = currentDate.getDate();
  const activeDays = new Set<number>();
  
  for (let i = 0; i < duracionDias && (today + i) <= daysInMonth; i++) {
    activeDays.add(today + i);
  }
  
  // Crear array de días para mostrar en el calendario
  const calendarDays = [];
  
  // Días del mes anterior (grises)
  for (let i = adjustedStartingDay - 1; i >= 0; i--) {
    const prevMonth = new Date(currentYear, currentMonth - 1, 0);
    const dayNumber = prevMonth.getDate() - i;
    calendarDays.push({
      day: dayNumber,
      isCurrentMonth: false,
      isActive: false,
      isPast: true
    });
  }
  
  // Días del mes actual
  for (let day = 1; day <= daysInMonth; day++) {
    const isActive = activeDays.has(day);
    const isPast = day < today;
    const isToday = day === today;
    
    calendarDays.push({
      day,
      isCurrentMonth: true,
      isActive,
      isPast,
      isToday
    });
  }
  
  // Días del siguiente mes para completar la grilla
  const remainingCells = 42 - calendarDays.length; // 6 filas × 7 días
  for (let day = 1; day <= remainingCells; day++) {
    calendarDays.push({
      day,
      isCurrentMonth: false,
      isActive: false,
      isPast: false
    });
  }
  
  // Obtener estadísticas del plan
  const totalComidas = comidas.length;
  const tiposComida = ['desayuno', 'almuerzo', 'merienda', 'cena'];
  const comidasPorTipo = tiposComida.reduce((acc, tipo) => {
    acc[tipo] = comidas.filter(c => c.tipo === tipo).length;
    return acc;
  }, {} as Record<string, number>);
  
  return (
    <div className="space-y-6">
      {/* Header del calendario */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
            <Calendar className="h-5 w-5 text-white" />
          </div>
          <div>
            <h4 className="text-lg font-bold text-gray-900">
              {monthNames[currentMonth]} {currentYear}
            </h4>
            <p className="text-sm text-gray-600">
              Plan de {duracionDias} días comenzando hoy
            </p>
          </div>
        </div>
        
        <div className="text-right">
          <p className="text-sm text-gray-600">Días activos</p>
          <p className="text-2xl font-bold text-purple-600">{activeDays.size}</p>
        </div>
      </div>
      
      {/* Calendario */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Días de la semana */}
        <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
          {dayNames.map(day => (
            <div key={day} className="p-3 text-center text-sm font-medium text-gray-600">
              {day}
            </div>
          ))}
        </div>
        
        {/* Días del mes */}
        <div className="grid grid-cols-7">
          {calendarDays.map((dayInfo, index) => {
            let dayClasses = "h-12 flex items-center justify-center text-sm relative transition-all duration-200";
            
            if (!dayInfo.isCurrentMonth) {
              dayClasses += " text-gray-300";
            } else if (dayInfo.isPast && !dayInfo.isToday) {
              dayClasses += " text-gray-400";
            } else if (dayInfo.isToday) {
              dayClasses += " bg-blue-100 text-blue-900 font-bold";
            } else if (dayInfo.isActive) {
              dayClasses += " bg-purple-100 text-purple-900 font-semibold hover:bg-purple-200";
            } else {
              dayClasses += " text-gray-700 hover:bg-gray-50";
            }
            
            return (
              <div key={index} className={dayClasses}>
                <span>{dayInfo.day}</span>
                
                {/* Indicador de plan activo */}
                {dayInfo.isActive && dayInfo.isCurrentMonth && (
                  <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
                    <div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div>
                  </div>
                )}
                
                {/* Indicador de hoy */}
                {dayInfo.isToday && (
                  <div className="absolute top-1 right-1">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Leyenda y estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Leyenda */}
        <div className="space-y-3">
          <h5 className="font-semibold text-gray-900">Leyenda</h5>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-blue-100 rounded flex items-center justify-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              </div>
              <span className="text-sm text-gray-600">Hoy</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-purple-100 rounded flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div>
              </div>
              <span className="text-sm text-gray-600">Días del plan</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-gray-100 rounded"></div>
              <span className="text-sm text-gray-600">Días pasados</span>
            </div>
          </div>
        </div>
        
        {/* Estadísticas del plan */}
        <div className="space-y-3">
          <h5 className="font-semibold text-gray-900">Resumen del Plan</h5>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Total de comidas:</span>
              <span className="text-sm font-medium text-gray-900">{totalComidas}</span>
            </div>
            {tiposComida.map(tipo => (
              <div key={tipo} className="flex justify-between items-center">
                <span className="text-sm text-gray-600 capitalize">{tipo}:</span>
                <span className="text-sm font-medium text-gray-900">{comidasPorTipo[tipo] || 0}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Información adicional */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-4 border border-purple-200">
        <p className="text-sm text-purple-800">
          <strong>📅 Vista informativa:</strong> Este calendario muestra una previsualización de cómo se vería tu plan nutricional aplicado al mes actual. 
          Los días marcados indican cuando estaría activo el plan de {duracionDias} días.
        </p>
      </div>
    </div>
  );
}
