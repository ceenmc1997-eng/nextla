import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, TrendingUp, Calendar, Activity, CreditCard } from 'lucide-react';

interface StripeStats {
  totalIngresos: number;
  ingresosMesActual: number;
  ingresosSemanales: number;
  ingresosDiarios: number;
  ultimaActualizacion: string;
}

export function StripeIncomeStats() {
  const { data: stats, isLoading, error } = useQuery<StripeStats>({
    queryKey: ['/api/stripe/stats'],
    refetchInterval: 30000, // Actualizar cada 30 segundos
    retry: 1
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 flex items-center">
            <CreditCard className="w-5 h-5 mr-2 text-purple-600" />
            Estadísticas de Ingresos
          </h3>
          <div className="animate-pulse bg-gray-300 h-4 w-20 rounded"></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="space-y-0 pb-2">
                <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                <div className="h-8 bg-gray-300 rounded w-1/2 mt-2"></div>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-yellow-200 bg-yellow-50">
        <CardHeader>
          <CardTitle className="text-yellow-800 flex items-center">
            <Activity className="w-5 h-5 mr-2" />
            Estadísticas de Ingresos - Stripe
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm text-yellow-700">
            <p>• Las estadísticas de Stripe requieren autenticación válida como entrenador</p>
            <p>• Verifica que las claves de Stripe estén configuradas correctamente</p>
            <p>• Error: {error.message}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!stats) {
    return (
      <Card className="border-gray-200 bg-gray-50">
        <CardContent className="p-8 text-center">
          <CreditCard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Datos no disponibles
          </h3>
          <p className="text-gray-500">
            No se pudieron cargar las estadísticas de ingresos
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900 flex items-center">
          <CreditCard className="w-5 h-5 mr-2 text-purple-600" />
          Estadísticas de Ingresos
        </h3>
        <Badge variant="outline" className="text-xs">
          <Activity className="w-3 h-3 mr-1" />
          Actualizado: {new Date(stats.ultimaActualizacion).toLocaleTimeString()}
        </Badge>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total de Ingresos */}
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-800">
              Total Ingresos
            </CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-900">
              ${stats.totalIngresos.toLocaleString()}
            </div>
            <p className="text-xs text-green-600 mt-1">
              Todos los tiempos
            </p>
          </CardContent>
        </Card>

        {/* Ingresos Mensuales */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-800">
              Este Mes
            </CardTitle>
            <Calendar className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900">
              ${stats.ingresosMesActual.toLocaleString()}
            </div>
            <p className="text-xs text-blue-600 mt-1">
              {new Date().toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}
            </p>
          </CardContent>
        </Card>

        {/* Ingresos Semanales */}
        <Card className="border-purple-200 bg-purple-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-purple-800">
              Esta Semana
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-900">
              ${stats.ingresosSemanales.toLocaleString()}
            </div>
            <p className="text-xs text-purple-600 mt-1">
              Últimos 7 días
            </p>
          </CardContent>
        </Card>

        {/* Ingresos Diarios */}
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-orange-800">
              Hoy
            </CardTitle>
            <Activity className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-900">
              ${stats.ingresosDiarios.toLocaleString()}
            </div>
            <p className="text-xs text-orange-600 mt-1">
              {new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric' })}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}