import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, TrendingUp, Calendar, Activity, CreditCard } from 'lucide-react';

interface StripeStats {
  totalIngresos: number;
  ingresosMesActual: number;
  ingresosSemanales: number;
  ingresosDiarios: number;
  balanceDisponible: number;
  balancePendiente: number;
  // Métricas del mes actual
  comisionesMesActual: number;
  saldoNetoMesActual: number;
  // Métricas totales
  comisionesTotales: number;
  saldoNetoTotal: number;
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
    <section className="px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <CreditCard className="w-5 h-5 mr-2 text-purple-600" />
          Estadísticas de Ingresos
        </h3>
        <Badge variant="outline" className="text-xs">
          <Activity className="w-3 h-3 mr-1" />
          {new Date(stats.ultimaActualizacion).toLocaleTimeString()}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Total de Ingresos */}
        <Card className="bg-white shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <span className="text-xs text-green-600 font-medium">Total</span>
            </div>
            <h4 className="text-sm text-gray-600 mb-1">Ingresos Totales</h4>
            <p className="text-2xl font-bold text-gray-900">
              ${stats.totalIngresos.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">todos los tiempos</p>
          </CardContent>
        </Card>

        {/* Ingresos Mensuales */}
        <Card className="bg-white shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-xs text-blue-600 font-medium">Mes</span>
            </div>
            <h4 className="text-sm text-gray-600 mb-1">Este Mes</h4>
            <p className="text-2xl font-bold text-gray-900">
              ${stats.ingresosMesActual.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {new Date().toLocaleDateString('es-MX', { month: 'long' })}
            </p>
          </CardContent>
        </Card>

        {/* Ingresos Semanales */}
        <Card className="bg-white shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
              <span className="text-xs text-purple-600 font-medium">Semana</span>
            </div>
            <h4 className="text-sm text-gray-600 mb-1">Esta Semana</h4>
            <p className="text-2xl font-bold text-gray-900">
              ${stats.ingresosSemanales.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">últimos 7 días</p>
          </CardContent>
        </Card>

        {/* Ingresos Diarios */}
        <Card className="bg-white shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Activity className="w-5 h-5 text-orange-600" />
              </div>
              <span className="text-xs text-orange-600 font-medium">Hoy</span>
            </div>
            <h4 className="text-sm text-gray-600 mb-1">Ingresos Hoy</h4>
            <p className="text-2xl font-bold text-gray-900">
              ${stats.ingresosDiarios.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {new Date().toLocaleDateString('es-MX', { weekday: 'long' })}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Balance de Stripe */}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <Card className="bg-gradient-to-r from-emerald-50 to-green-50 border-emerald-200">
          <CardContent className="p-3">
            <div className="text-center">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xs text-emerald-700 font-medium mb-1">Disponible</p>
              <p className="text-lg font-bold text-emerald-700">
                ${stats.balanceDisponible.toLocaleString()}
              </p>
              <p className="text-xs text-emerald-600">Listo para retirar</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-200">
          <CardContent className="p-3">
            <div className="text-center">
              <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                <Activity className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-xs text-amber-700 font-medium mb-1">Pendiente</p>
              <p className="text-lg font-bold text-amber-700">
                ${stats.balancePendiente.toLocaleString()}
              </p>
              <p className="text-xs text-amber-600">En liquidación</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Métricas del Mes Actual */}
      <div className="grid grid-cols-3 gap-3 mt-4">
        <Card className="bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200">
          <CardContent className="p-3">
            <div className="text-center">
              <p className="text-xs text-blue-700 font-medium mb-1">Ingresos Mes</p>
              <p className="text-lg font-bold text-blue-700">
                ${stats.ingresosMesActual.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-red-50 to-rose-50 border-red-200">
          <CardContent className="p-3">
            <div className="text-center">
              <p className="text-xs text-red-700 font-medium mb-1">Comisiones Mes</p>
              <p className="text-lg font-bold text-red-700">
                -${stats.comisionesMesActual.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
          <CardContent className="p-3">
            <div className="text-center">
              <p className="text-xs text-green-700 font-medium mb-1">Ganancia Mes</p>
              <p className="text-lg font-bold text-green-700">
                ${stats.saldoNetoMesActual.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Métricas Totales */}
      <div className="grid grid-cols-3 gap-3 mt-3">
        <Card className="bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200">
          <CardContent className="p-3">
            <div className="text-center">
              <p className="text-xs text-purple-700 font-medium mb-1">Ingresos Total</p>
              <p className="text-lg font-bold text-purple-700">
                ${stats.totalIngresos.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-orange-50 to-red-50 border-orange-200">
          <CardContent className="p-3">
            <div className="text-center">
              <p className="text-xs text-orange-700 font-medium mb-1">Comisiones Total</p>
              <p className="text-lg font-bold text-orange-700">
                -${stats.comisionesTotales.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-teal-50 to-cyan-50 border-teal-200">
          <CardContent className="p-3">
            <div className="text-center">
              <p className="text-xs text-teal-700 font-medium mb-1">Ganancia Total</p>
              <p className="text-lg font-bold text-teal-700">
                ${stats.saldoNetoTotal.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}