import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, TrendingUp, Users, CreditCard, Calendar, Activity } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface StripeStats {
  totalIngresos: number;
  ingresosMesActual: number;
  suscripcionesActivas: number;
  clientesTotales: number;
  balanceDisponible: number;
  ingresosPorDia: Array<{ fecha: string; ingresos: number }>;
  metodosPago: Record<string, number>;
  ultimaActualizacion: string;
}

interface PaymentRecord {
  id: string;
  monto: number;
  moneda: string;
  estado: string;
  fecha: string;
  cliente: string;
  email: string | null;
  metodoPago: string;
  descripcion: string | null;
}

interface SubscriptionStats {
  estadosSuscripciones: Record<string, number>;
  ingresosRecurrentes: number;
  planesMasPopulares: Record<string, number>;
  totalSuscripciones: number;
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00'];

export function StripeDashboard() {
  // Consultas a las APIs de Stripe con manejo de errores
  const { data: stats, isLoading: statsLoading, error: statsError } = useQuery<StripeStats>({
    queryKey: ['/api/stripe/stats'],
    refetchInterval: 30000, // Actualizar cada 30 segundos
    retry: 1
  });

  const { data: recentPayments, isLoading: paymentsLoading, error: paymentsError } = useQuery<PaymentRecord[]>({
    queryKey: ['/api/stripe/payments/recent'],
    refetchInterval: 10000, // Actualizar cada 10 segundos
    retry: 1
  });

  const { data: subscriptionStats, isLoading: subscriptionsLoading } = useQuery<SubscriptionStats>({
    queryKey: ['/api/stripe/subscriptions/stats'],
    refetchInterval: 60000 // Actualizar cada minuto
  });

  if (statsLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="space-y-0 pb-2">
              <div className="h-4 bg-gray-300 rounded w-3/4"></div>
              <div className="h-8 bg-gray-300 rounded w-1/2 mt-2"></div>
            </CardHeader>
          </Card>
        ))}
      </div>
    );
  }

  // Manejo de errores específicos
  if (statsError || paymentsError) {
    return (
      <div className="space-y-6">
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-800 flex items-center">
              <CreditCard className="w-5 h-5 mr-2" />
              Error de Conexión con Stripe
            </CardTitle>
            <CardDescription className="text-red-600">
              {statsError?.message || paymentsError?.message || 'No se pudo conectar con los servicios de Stripe'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center space-x-2 text-sm text-red-700">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <span>Verificar autenticación como entrenador</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-red-700">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <span>Verificar configuración de Stripe API</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-red-700">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <span>Verificar conexión a internet</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Mostrar estado de desarrollo */}
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-yellow-800 flex items-center">
              <Activity className="w-5 h-5 mr-2" />
              Información de Desarrollo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm text-yellow-700">
              <p>• Las estadísticas de Stripe requieren autenticación válida</p>
              <p>• Asegúrate de estar logueado como entrenador</p>
              <p>• Verifica que las claves de Stripe estén configuradas correctamente</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No se pudieron cargar las estadísticas de Stripe</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header con información de última actualización */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Dashboard de Ingresos - Stripe</h2>
        <Badge variant="outline" className="text-xs">
          <Activity className="w-3 h-3 mr-1" />
          Actualizado: {new Date(stats.ultimaActualizacion).toLocaleTimeString()}
        </Badge>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-800">
              Ingresos Totales (30 días)
            </CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-900">
              ${stats.totalIngresos.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
            </div>
            <p className="text-xs text-green-600 mt-1">
              Últimos 30 días
            </p>
          </CardContent>
        </Card>

        <Card className="border-blue-200 bg-blue-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-800">
              Ingresos del Mes
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900">
              ${stats.ingresosMesActual.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
            </div>
            <p className="text-xs text-blue-600 mt-1">
              Mes actual
            </p>
          </CardContent>
        </Card>

        <Card className="border-purple-200 bg-purple-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-purple-800">
              Suscripciones Activas
            </CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-900">
              {stats.suscripcionesActivas}
            </div>
            <p className="text-xs text-purple-600 mt-1">
              Clientes activos
            </p>
          </CardContent>
        </Card>

        <Card className="border-orange-200 bg-orange-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-orange-800">
              Balance Disponible
            </CardTitle>
            <CreditCard className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-900">
              ${stats.balanceDisponible.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
            </div>
            <p className="text-xs text-orange-600 mt-1">
              Disponible en Stripe
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos y tablas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de ingresos por día */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Ingresos por Día (Últimos 7 días)
            </CardTitle>
            <CardDescription>
              Tendencia de ingresos diarios
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={stats.ingresosPorDia}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="fecha" 
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => new Date(value).toLocaleDateString('es-MX', { 
                    month: 'short', 
                    day: 'numeric' 
                  })}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  labelFormatter={(value) => new Date(value).toLocaleDateString('es-MX')}
                  formatter={(value: number) => [`$${value.toFixed(2)} MXN`, 'Ingresos']}
                />
                <Line 
                  type="monotone" 
                  dataKey="ingresos" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6', r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Métodos de pago más utilizados */}
        <Card>
          <CardHeader>
            <CardTitle>Métodos de Pago</CardTitle>
            <CardDescription>
              Distribución de métodos de pago utilizados
            </CardDescription>
          </CardHeader>
          <CardContent>
            {Object.keys(stats.metodosPago).length > 0 ? (
              <div className="space-y-2">
                {Object.entries(stats.metodosPago)
                  .sort(([,a], [,b]) => b - a)
                  .map(([metodo, cantidad], index) => (
                  <div key={metodo} className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="text-sm font-medium capitalize">
                        {metodo === 'card' ? 'Tarjeta' : metodo}
                      </span>
                    </div>
                    <Badge variant="secondary">{cantidad}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">
                No hay datos de métodos de pago
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Estadísticas de suscripciones */}
      {subscriptionStats && (
        <Card>
          <CardHeader>
            <CardTitle>Estadísticas de Suscripciones</CardTitle>
            <CardDescription>
              Información detallada sobre suscripciones activas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-sm text-gray-600">Ingresos Recurrentes</p>
                <p className="text-xl font-bold text-green-600">
                  ${subscriptionStats.ingresosRecurrentes.toFixed(2)} MXN
                </p>
                <p className="text-xs text-gray-500">Mensual</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Total Suscripciones</p>
                <p className="text-xl font-bold text-blue-600">
                  {subscriptionStats.totalSuscripciones}
                </p>
                <p className="text-xs text-gray-500">Todas las suscripciones</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Activas</p>
                <p className="text-xl font-bold text-purple-600">
                  {subscriptionStats.estadosSuscripciones.active || 0}
                </p>
                <p className="text-xs text-gray-500">En funcionamiento</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pagos recientes */}
      {recentPayments && recentPayments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pagos Recientes</CardTitle>
            <CardDescription>
              Últimas transacciones procesadas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentPayments.slice(0, 10).map((pago) => (
                <div key={pago.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">{pago.cliente}</p>
                    <p className="text-sm text-gray-600">{pago.email}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(pago.fecha).toLocaleString('es-MX')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">
                      ${pago.monto.toFixed(2)} {pago.moneda.toUpperCase()}
                    </p>
                    <Badge 
                      variant={pago.estado === 'succeeded' ? 'default' : 'destructive'}
                      className="text-xs"
                    >
                      {pago.estado === 'succeeded' ? 'Exitoso' : 'Fallido'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}