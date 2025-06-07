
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
  
  // Lógica para días activos según duración
  if (duracionDias === 15) {
    // 15 días: solo días laborales (lunes a viernes)
    let dayCount = 0;
    let currentDay = today;
    
    while (dayCount < duracionDias && currentDay <= daysInMonth) {
      const dayOfWeek = new Date(currentYear, currentMonth, currentDay).getDay();
      // 1-5 = lunes a viernes
      if (dayOfWeek >= 1 && dayOfWeek <= 5) {
        activeDays.add(currentDay);
        dayCount++;
      }
      currentDay++;
    }
  } else if (duracionDias === 30) {
    // 30 días: todos los días
    for (let i = 0; i < duracionDias && (today + i) <= daysInMonth; i++) {
      activeDays.add(today + i);
    }
  } else {
    // Duración personalizada
    for (let i = 0; i < duracionDias && (today + i) <= daysInMonth; i++) {
      activeDays.add(today + i);
    }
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
      isPast: true,
      isToday: false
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
      isPast: false,
      isToday: false
    });
  }
  
  // Obtener estadísticas del plan
  const totalComidas = comidas.length;
  const tiposComida = ['desayuno', 'almuerzo', 'merienda', 'cena'];
  const comidasPorTipo = tiposComida.reduce((acc, tipo) => {
    acc[tipo] = comidas.filter(c => c.tipo === tipo).length;
    return acc;
  }, {} as Record<string, number>);
  
  // Calcular días únicos con comidas en el plan semanal
  const diasConComidas = new Set(comidas.map(c => c.dia)).size;
  
  return (
    <div className="space-y-6">
      {/* Header del calendario */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
            <Calendar className="h-5 w-5 text-white" />
          </div>
          <div>
            <h4 className="text-lg font-bold text-gray-900">
              {monthNames[currentMonth]} {currentYear}
            </h4>
            <p className="text-sm text-gray-600">
              Plan de {duracionDias} días {duracionDias === 15 ? '(días laborales)' : duracionDias === 30 ? '(mes completo)' : ''} comenzando hoy
            </p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
            <p className="text-sm text-blue-600 font-medium">Días activos</p>
            <p className="text-2xl font-bold text-blue-700">{activeDays.size}</p>
          </div>
          <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
            <p className="text-sm text-purple-600 font-medium">Patrón semanal</p>
            <p className="text-2xl font-bold text-purple-700">{diasConComidas}/7</p>
          </div>
        </div>
      </div>
      
      {/* Información sobre el tipo de plan */}
      <div className={`p-4 rounded-lg border-2 ${
        duracionDias === 15 ? 'bg-blue-50 border-blue-200' : 
        duracionDias === 30 ? 'bg-green-50 border-green-200' : 
        'bg-purple-50 border-purple-200'
      }`}>
        <div className="flex items-start gap-3">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
            duracionDias === 15 ? 'bg-blue-500' : 
            duracionDias === 30 ? 'bg-green-500' : 
            'bg-purple-500'
          }`}>
            <span className="text-white text-xs font-bold">📋</span>
          </div>
          <div className="flex-1">
            <h5 className={`font-bold mb-1 ${
              duracionDias === 15 ? 'text-blue-900' : 
              duracionDias === 30 ? 'text-green-900' : 
              'text-purple-900'
            }`}>
              {duracionDias === 15 ? '📅 Plan Quincenal (15 días laborales)' : 
               duracionDias === 30 ? '📅 Plan Mensual (30 días completos)' : 
               `📅 Plan Personalizado (${duracionDias} días)`}
            </h5>
            <p className={`text-sm ${
              duracionDias === 15 ? 'text-blue-800' : 
              duracionDias === 30 ? 'text-green-800' : 
              'text-purple-800'
            }`}>
              {duracionDias === 15 ? 
                'Tu plan semanal se repetirá durante 3 semanas, aplicándose solo en días laborales (Lunes a Viernes).' :
               duracionDias === 30 ? 
                'Tu plan semanal se repetirá durante 4 semanas completas, aplicándose todos los días incluidos fines de semana.' :
                'Tu plan semanal se repetirá según la duración configurada.'}
            </p>
          </div>
        </div>
      </div>
      
      {/* Calendario */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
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
            let dayClasses = "h-12 flex items-center justify-center text-sm relative transition-all duration-200 border-r border-b border-gray-100 last:border-r-0";
            
            if (!dayInfo.isCurrentMonth) {
              dayClasses += " text-gray-300 bg-gray-50";
            } else if (dayInfo.isPast && !dayInfo.isToday) {
              dayClasses += " text-gray-400";
            } else if (dayInfo.isToday) {
              dayClasses += " bg-blue-100 text-blue-900 font-bold ring-2 ring-blue-300";
            } else if (dayInfo.isActive) {
              if (duracionDias === 15) {
                dayClasses += " bg-blue-100 text-blue-900 font-semibold hover:bg-blue-200";
              } else if (duracionDias === 30) {
                dayClasses += " bg-green-100 text-green-900 font-semibold hover:bg-green-200";
              } else {
                dayClasses += " bg-purple-100 text-purple-900 font-semibold hover:bg-purple-200";
              }
            } else {
              dayClasses += " text-gray-700 hover:bg-gray-50";
            }
            
            return (
              <div key={index} className={dayClasses}>
                <span>{dayInfo.day}</span>
                
                {/* Indicador de plan activo */}
                {dayInfo.isActive && dayInfo.isCurrentMonth && (
                  <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      duracionDias === 15 ? 'bg-blue-500' : 
                      duracionDias === 30 ? 'bg-green-500' : 
                      'bg-purple-500'
                    }`}></div>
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
          <h5 className="font-semibold text-gray-900">Leyenda del Calendario</h5>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-blue-100 rounded flex items-center justify-center ring-2 ring-blue-300">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              </div>
              <span className="text-sm text-gray-600">Hoy</span>
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-6 h-6 rounded flex items-center justify-center ${
                duracionDias === 15 ? 'bg-blue-100' : 
                duracionDias === 30 ? 'bg-green-100' : 
                'bg-purple-100'
              }`}>
                <div className={`w-1.5 h-1.5 rounded-full ${
                  duracionDias === 15 ? 'bg-blue-500' : 
                  duracionDias === 30 ? 'bg-green-500' : 
                  'bg-purple-500'
                }`}></div>
              </div>
              <span className="text-sm text-gray-600">Días del plan ({duracionDias} días)</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-gray-100 rounded"></div>
              <span className="text-sm text-gray-600">Días pasados</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-gray-50 rounded border border-gray-200"></div>
              <span className="text-sm text-gray-600">Otros meses</span>
            </div>
          </div>
        </div>
        
        {/* Estadísticas del plan */}
        <div className="space-y-3">
          <h5 className="font-semibold text-gray-900">Resumen del Plan</h5>
          <div className="space-y-2">
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span className="text-sm text-gray-600">Total de comidas base:</span>
              <span className="text-sm font-medium text-gray-900">{totalComidas}</span>
            </div>
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span className="text-sm text-gray-600">Días únicos programados:</span>
              <span className="text-sm font-medium text-gray-900">{diasConComidas}/7</span>
            </div>
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span className="text-sm text-gray-600">Comidas por tipo:</span>
              <span className="text-sm font-medium text-gray-900">
                {Object.values(comidasPorTipo).filter(v => v > 0).length} tipos
              </span>
            </div>
            {tiposComida.filter(tipo => comidasPorTipo[tipo] > 0).map(tipo => (
              <div key={tipo} className="flex justify-between items-center text-xs pl-4">
                <span className="text-gray-500 capitalize">• {tipo}:</span>
                <span className="font-medium text-gray-700">{comidasPorTipo[tipo] || 0}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Información adicional mejorada */}
      <div className={`rounded-lg p-4 border ${
        duracionDias === 15 ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200' : 
        duracionDias === 30 ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200' : 
        'bg-gradient-to-r from-purple-50 to-violet-50 border-purple-200'
      }`}>
        <div className="space-y-2">
          <p className={`text-sm font-medium ${
            duracionDias === 15 ? 'text-blue-900' : 
            duracionDias === 30 ? 'text-green-900' : 
            'text-purple-900'
          }`}>
            📅 Vista informativa del calendario
          </p>
          <p className={`text-sm leading-relaxed ${
            duracionDias === 15 ? 'text-blue-800' : 
            duracionDias === 30 ? 'text-green-800' : 
            'text-purple-800'
          }`}>
            Este calendario muestra una previsualización de cómo se aplicaría tu plan nutricional al mes actual. 
            Los días marcados indican cuando estaría activo el plan de {duracionDias} días.
            {duracionDias === 15 && ' Solo se muestran días laborales (Lunes a Viernes).'}
            {duracionDias === 30 && ' Se incluyen todos los días de la semana.'}
          </p>
          <div className={`text-xs ${
            duracionDias === 15 ? 'text-blue-700' : 
            duracionDias === 30 ? 'text-green-700' : 
            'text-purple-700'
          }`}>
            <span className="font-medium">💡 Nota:</span> El patrón semanal base se repetirá automáticamente durante toda la duración del plan.
          </div>
        </div>
      </div>
    </div>
  );
}
