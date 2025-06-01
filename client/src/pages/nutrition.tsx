
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight, Apple, Target, Clock, ChefHat } from "lucide-react";
import { useState } from "react";

export default function Nutrition() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (!user.registroCompleto) {
    setLocation("/complete-registration");
    return null;
  }

  if (user.rol === "entrenador") {
    setLocation("/trainer");
    return null;
  }

  const { data: dietas, isLoading, error } = useQuery({
    queryKey: ["/api/dietas/usuario", user.id],
    enabled: !!user.id,
    retry: 1,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  });

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Días del mes anterior para completar la primera semana
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const prevDay = new Date(year, month, -i);
      days.push({
        date: prevDay,
        isCurrentMonth: false,
        hasDiet: false
      });
    }

    // Días del mes actual
    for (let day = 1; day <= daysInMonth; day++) {
      const currentDay = new Date(year, month, day);
      const dateString = currentDay.toISOString().split('T')[0];
      
      // Verificar si hay dieta asignada para este día
      const hasDiet = dietas?.some((dietaAsignada: any) => {
        const fechaInicio = new Date(dietaAsignada.fechaInicio);
        const fechaFin = dietaAsignada.fechaFin ? new Date(dietaAsignada.fechaFin) : null;
        
        return currentDay >= fechaInicio && (!fechaFin || currentDay <= fechaFin);
      });

      days.push({
        date: currentDay,
        isCurrentMonth: true,
        hasDiet: !!hasDiet,
        dateString
      });
    }

    // Días del siguiente mes para completar la última semana
    const remainingDays = 42 - days.length; // 6 semanas x 7 días
    for (let day = 1; day <= remainingDays; day++) {
      const nextDay = new Date(year, month + 1, day);
      days.push({
        date: nextDay,
        isCurrentMonth: false,
        hasDiet: false
      });
    }

    return days;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + (direction === 'next' ? 1 : -1));
      return newDate;
    });
  };

  const formatMonthYear = (date: Date) => {
    return new Intl.DateTimeFormat('es-ES', {
      month: 'long',
      year: 'numeric'
    }).format(date);
  };

  const getDietForDate = (dateString: string) => {
    return dietas?.find((dietaAsignada: any) => {
      const fechaInicio = new Date(dietaAsignada.fechaInicio);
      const fechaFin = dietaAsignada.fechaFin ? new Date(dietaAsignada.fechaFin) : null;
      const selectedDay = new Date(dateString);
      
      return selectedDay >= fechaInicio && (!fechaFin || selectedDay <= fechaFin);
    });
  };

  const days = getDaysInMonth(currentDate);
  const weekDays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900">
        <MobileHeader user={user} />
        <main className="pb-20 px-4 py-4">
          <Skeleton className="h-8 w-48 mb-6" />
          <Card>
            <CardContent className="p-4">
              <div className="grid grid-cols-7 gap-2 mb-4">
                {Array.from({ length: 42 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            </CardContent>
          </Card>
        </main>
        <BottomNavigation currentPath="/nutrition" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900">
        <MobileHeader user={user} />
        <main className="pb-20 px-4 py-4">
          <Card>
            <CardContent className="p-8 text-center">
              <Apple className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-foreground mb-2">
                Error al cargar los planes nutricionales
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Hubo un problema al conectar con el servidor. Intenta recargar la página.
              </p>
              <Button 
                variant="outline"
                onClick={() => window.location.reload()}
              >
                Recargar página
              </Button>
            </CardContent>
          </Card>
        </main>
        <BottomNavigation currentPath="/nutrition" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <MobileHeader user={user} />
      
      <main className="pb-20 px-4 py-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">Plan Nutricional</h1>
          <Apple className="w-6 h-6 text-accent" />
        </div>

        {/* Calendario */}
        <Card className="mb-6">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigateMonth('prev')}
                className="text-foreground"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <CardTitle className="text-lg capitalize">
                {formatMonthYear(currentDate)}
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigateMonth('next')}
                className="text-foreground"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Días de la semana */}
            <div className="grid grid-cols-7 gap-2 mb-2">
              {weekDays.map(day => (
                <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2">
                  {day}
                </div>
              ))}
            </div>
            
            {/* Días del mes */}
            <div className="grid grid-cols-7 gap-2">
              {days.map((day, index) => {
                const isToday = day.date.toDateString() === new Date().toDateString();
                const isSelected = selectedDate === day.dateString;
                
                return (
                  <button
                    key={index}
                    onClick={() => day.isCurrentMonth && day.hasDiet && setSelectedDate(day.dateString!)}
                    disabled={!day.isCurrentMonth || !day.hasDiet}
                    className={`
                      relative h-12 text-sm rounded-lg transition-colors
                      ${!day.isCurrentMonth ? 'text-muted-foreground/50' : ''}
                      ${day.hasDiet ? 'cursor-pointer hover:bg-accent/20' : 'cursor-not-allowed'}
                      ${isToday ? 'ring-2 ring-primary' : ''}
                      ${isSelected ? 'bg-accent text-white' : ''}
                      ${day.isCurrentMonth && !day.hasDiet ? 'text-muted-foreground' : ''}
                      ${day.isCurrentMonth && day.hasDiet && !isSelected ? 'text-foreground hover:bg-gray-800' : ''}
                    `}
                  >
                    {day.date.getDate()}
                    {day.hasDiet && (
                      <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-accent rounded-full"></div>
                    )}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Información de la dieta seleccionada */}
        {selectedDate && (
          <DietDetails 
            diet={getDietForDate(selectedDate)} 
            date={selectedDate}
          />
        )}

        {/* Estado cuando no hay dietas asignadas */}
        {(!dietas || dietas.length === 0) && (
          <Card>
            <CardContent className="p-8 text-center">
              <ChefHat className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-foreground mb-2">
                No tienes planes nutricionales asignados
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Tu entrenador aún no te ha asignado ningún plan nutricional. Contacta con tu entrenador para obtener una dieta personalizada.
              </p>
              <Button variant="outline">
                Contactar entrenador
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Resumen de dietas activas */}
        {dietas && dietas.length > 0 && !selectedDate && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Planes Nutricionales Activos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {dietas.map((dietaAsignada: any, index: number) => {
                const fechaInicio = new Date(dietaAsignada.fechaInicio);
                const fechaFin = dietaAsignada.fechaFin ? new Date(dietaAsignada.fechaFin) : null;
                const isActive = new Date() >= fechaInicio && (!fechaFin || new Date() <= fechaFin);
                
                return (
                  <div key={index} className="border border-border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-foreground">
                        {dietaAsignada.dieta?.nombre || 'Plan Nutricional'}
                      </h4>
                      <Badge variant={isActive ? "default" : "secondary"}>
                        {isActive ? 'Activo' : 'Programado'}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4" />
                        <span>
                          Desde {fechaInicio.toLocaleDateString('es-ES')}
                          {fechaFin && ` hasta ${fechaFin.toLocaleDateString('es-ES')}`}
                        </span>
                      </div>
                      {dietaAsignada.dieta?.objetivoCaloriasdiarias && (
                        <div className="flex items-center space-x-2">
                          <Target className="w-4 h-4" />
                          <span>
                            Objetivo: {dietaAsignada.dieta.objetivoCaloriasdiarias} calorías/día
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </main>

      <BottomNavigation currentPath="/nutrition" />
    </div>
  );
}

interface DietDetailsProps {
  diet: any;
  date: string;
}

function DietDetails({ diet, date }: DietDetailsProps) {
  if (!diet) return null;

  const selectedDate = new Date(date);
  const formattedDate = selectedDate.toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Datos simulados de comidas para el día (en una implementación real vendrían del backend)
  const mealPlan = {
    desayuno: {
      nombre: "Desayuno Proteico",
      calorias: 450,
      items: ["2 huevos revueltos", "1 tostada integral", "1/2 aguacate", "1 vaso de leche"]
    },
    almuerzo: {
      nombre: "Almuerzo Balanceado",
      calorias: 650,
      items: ["150g pechuga de pollo", "100g arroz integral", "Ensalada mixta", "1 cdta aceite de oliva"]
    },
    merienda: {
      nombre: "Snack Saludable",
      calorias: 200,
      items: ["1 manzana", "30g almendras", "Yogur griego natural"]
    },
    cena: {
      nombre: "Cena Ligera",
      calorias: 500,
      items: ["150g salmón", "Verduras al vapor", "1 papa pequeña", "Ensalada verde"]
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg capitalize">
          Plan para {formattedDate}
        </CardTitle>
        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
          <div className="flex items-center space-x-1">
            <Target className="w-4 h-4" />
            <span>{diet.dieta?.objetivoCaloriasdiarias || 1800} cal/día</span>
          </div>
          <Badge variant="outline">{diet.dieta?.nombre}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {Object.entries(mealPlan).map(([mealType, meal]) => (
          <div key={mealType} className="border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-foreground capitalize">
                {mealType}
              </h4>
              <span className="text-sm text-accent font-medium">
                {meal.calorias} cal
              </span>
            </div>
            <h5 className="text-sm font-medium text-foreground mb-2">
              {meal.nombre}
            </h5>
            <ul className="text-sm text-muted-foreground space-y-1">
              {meal.items.map((item, index) => (
                <li key={index} className="flex items-start">
                  <span className="w-2 h-2 bg-accent rounded-full mt-2 mr-2 flex-shrink-0"></span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
        
        <div className="bg-accent/10 rounded-lg p-4 mt-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">
              Total del día
            </span>
            <span className="text-lg font-bold text-accent">
              {Object.values(mealPlan).reduce((total, meal) => total + meal.calorias, 0)} cal
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
