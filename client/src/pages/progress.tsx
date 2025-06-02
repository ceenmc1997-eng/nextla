import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import ProgressChart from "@/components/progress-chart";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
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
import { BarChart3, Calendar, TrendingUp, TrendingDown, Activity } from "lucide-react";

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

interface ProgresoData {
  id: number;
  usuarioId: number;
  fecha: string;
  peso: string;
  porcentajeGrasa?: string | null;
  masa_muscular?: string | null;
  notas?: string | null;
  medidas?: {
    brazo?: number | null;
    pecho?: number | null;
    cintura?: number | null;
    cadera?: number | null;
    muslo?: number | null;
  } | null;
}

export default function Progress() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [currentPath] = useLocation();

  if (!user) {
    setLocation("/auth");
    return null;
  }

  // Obtener progreso del usuario
  const { data: progreso = [], isLoading: loadingProgreso } = useQuery<ProgresoData[]>({
    queryKey: [`/api/progreso/${user.id}`],
    enabled: !!user.id
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 pb-20">
      <MobileHeader user={user} />

      {/* Content */}
      <div className="px-0">
        {user && <ProgressChart userId={user.id} />}

        {/* Historial completo de progreso */}
        {progreso.length > 0 && (
          <div className="px-4 mt-6">
            <Card className="bg-white/95 backdrop-blur border-0 shadow-xl">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 text-white" />
                  </div>
                  Historial Completo de Progreso
                </CardTitle>
                <p className="text-slate-600 text-sm">
                  Evolución detallada de todas tus métricas corporales
                </p>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {/* Gráfica de evolución completa del progreso */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <h4 className="font-semibold text-slate-900 mb-4 text-sm flex items-center">
                    <BarChart3 className="w-4 h-4 mr-2 text-blue-600" />
                    Evolución Completa de tu Progreso
                  </h4>
                  
                  <div className="h-64 bg-white rounded-lg p-3 border border-slate-200 shadow-sm">
                    {(() => {
                      const sortedData = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
                      
                      // Verificar qué tipos de datos están disponibles
                      const hasPeso = sortedData.some(p => p.peso);
                      const hasGrasa = sortedData.some(p => p.porcentajeGrasa);
                      const hasMusculo = sortedData.some(p => p.masa_muscular);
                      const hasMedidas = sortedData.some(p => p.medidas && Object.values(p.medidas).some(v => v !== null));

                      const datasets = [];
                      const labels = sortedData.map(p => new Date(p.fecha).toLocaleDateString('es-ES', { 
                        day: 'numeric',
                        month: 'short'
                      }));

                      // Dataset para peso
                      if (hasPeso) {
                        datasets.push({
                          label: 'Peso (kg)',
                          data: sortedData.map(p => parseFloat(p.peso.toString())),
                          borderColor: '#3B82F6',
                          backgroundColor: 'rgba(59, 130, 246, 0.1)',
                          borderWidth: 3,
                          pointBackgroundColor: '#3B82F6',
                          pointBorderColor: '#FFFFFF',
                          pointBorderWidth: 2,
                          pointRadius: 5,
                          pointHoverRadius: 7,
                          tension: 0.4,
                          fill: false,
                          yAxisID: 'y'
                        });
                      }

                      // Dataset para masa muscular
                      if (hasMusculo) {
                        datasets.push({
                          label: 'Masa Muscular (kg)',
                          data: sortedData.map(p => p.masa_muscular ? parseFloat(p.masa_muscular.toString()) : null),
                          borderColor: '#10B981',
                          backgroundColor: 'rgba(16, 185, 129, 0.1)',
                          borderWidth: 3,
                          pointBackgroundColor: '#10B981',
                          pointBorderColor: '#FFFFFF',
                          pointBorderWidth: 2,
                          pointRadius: 5,
                          pointHoverRadius: 7,
                          tension: 0.4,
                          fill: false,
                          yAxisID: 'y'
                        });
                      }

                      // Dataset para porcentaje de grasa
                      if (hasGrasa) {
                        datasets.push({
                          label: '% Grasa Corporal',
                          data: sortedData.map(p => p.porcentajeGrasa ? parseFloat(p.porcentajeGrasa.toString()) : null),
                          borderColor: '#F59E0B',
                          backgroundColor: 'rgba(245, 158, 11, 0.1)',
                          borderWidth: 3,
                          pointBackgroundColor: '#F59E0B',
                          pointBorderColor: '#FFFFFF',
                          pointBorderWidth: 2,
                          pointRadius: 5,
                          pointHoverRadius: 7,
                          tension: 0.4,
                          fill: false,
                          yAxisID: 'y1'
                        });
                      }

                      // Datasets para medidas corporales
                      if (hasMedidas) {
                        const medidaColors = {
                          brazo: '#8B5CF6',
                          pecho: '#EF4444',
                          cintura: '#F97316',
                          cadera: '#EC4899',
                          muslo: '#06B6D4'
                        };

                        Object.entries(medidaColors).forEach(([medida, color]) => {
                          const hasMedida = sortedData.some(p => p.medidas && p.medidas[medida as keyof typeof p.medidas]);
                          if (hasMedida) {
                            datasets.push({
                              label: `${medida.charAt(0).toUpperCase() + medida.slice(1)} (cm)`,
                              data: sortedData.map(p => {
                                if (p.medidas && p.medidas[medida as keyof typeof p.medidas]) {
                                  return p.medidas[medida as keyof typeof p.medidas];
                                }
                                return null;
                              }),
                              borderColor: color,
                              backgroundColor: `${color}1A`,
                              borderWidth: 2,
                              pointBackgroundColor: color,
                              pointBorderColor: '#FFFFFF',
                              pointBorderWidth: 2,
                              pointRadius: 4,
                              pointHoverRadius: 6,
                              tension: 0.4,
                              fill: false,
                              yAxisID: 'y2'
                            });
                          }
                        });
                      }

                      const chartData = {
                        labels,
                        datasets
                      };

                      const chartOptions = {
                        responsive: true,
                        maintainAspectRatio: false,
                        interaction: {
                          mode: 'index' as const,
                          intersect: false,
                        },
                        plugins: {
                          legend: {
                            display: false
                          },
                          tooltip: {
                            backgroundColor: '#1F2937',
                            titleColor: '#F9FAFB',
                            bodyColor: '#F9FAFB',
                            borderColor: '#3B82F6',
                            borderWidth: 1,
                            cornerRadius: 12,
                            displayColors: true,
                            titleFont: { size: 14 },
                            bodyFont: { size: 13 },
                            padding: 12,
                            filter: function(tooltipItem: any) {
                              return tooltipItem.parsed.y !== null;
                            }
                          }
                        },
                        scales: {
                          x: {
                            display: true,
                            grid: { display: false },
                            ticks: {
                              color: '#64748B',
                              font: { size: 11 },
                              padding: 8
                            },
                            border: { display: false }
                          },
                          y: {
                            type: 'linear' as const,
                            display: hasPeso || hasMusculo,
                            position: 'left' as const,
                            grid: {
                              color: '#E2E8F0',
                              lineWidth: 1
                            },
                            ticks: {
                              color: '#64748B',
                              font: { size: 11 },
                              padding: 8,
                              callback: function(value: any) {
                                return value + ' kg';
                              }
                            },
                            border: { display: false },
                            title: {
                              display: true,
                              text: 'Peso / Masa Muscular (kg)',
                              color: '#64748B',
                              font: { size: 12 }
                            }
                          },
                          y1: {
                            type: 'linear' as const,
                            display: hasGrasa,
                            position: 'right' as const,
                            grid: { display: false },
                            ticks: {
                              color: '#64748B',
                              font: { size: 11 },
                              padding: 8,
                              callback: function(value: any) {
                                return value + '%';
                              }
                            },
                            border: { display: false },
                            title: {
                              display: true,
                              text: '% Grasa Corporal',
                              color: '#64748B',
                              font: { size: 12 }
                            }
                          },
                          y2: {
                            type: 'linear' as const,
                            display: false,
                            position: 'right' as const,
                            grid: { display: false },
                            ticks: {
                              color: '#64748B',
                              font: { size: 11 },
                              padding: 8,
                              callback: function(value: any) {
                                return value + ' cm';
                              }
                            },
                            border: { display: false }
                          }
                        }
                      };

                      return <Line data={chartData} options={chartOptions} />;
                    })()}
                  </div>
                  
                  {/* Leyenda personalizada y estadísticas */}
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap gap-3 justify-center text-xs">
                      {(() => {
                        const sortedData = [...progreso];
                        const indicators = [];
                        
                        if (sortedData.some(p => p.peso)) {
                          indicators.push(
                            <div key="peso" className="flex items-center space-x-2 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                              <span className="text-blue-700 font-medium">Peso</span>
                            </div>
                          );
                        }
                        
                        if (sortedData.some(p => p.masa_muscular)) {
                          indicators.push(
                            <div key="musculo" className="flex items-center space-x-2 bg-green-50 px-3 py-1 rounded-full border border-green-200">
                              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                              <span className="text-green-700 font-medium">Masa Muscular</span>
                            </div>
                          );
                        }
                        
                        if (sortedData.some(p => p.porcentajeGrasa)) {
                          indicators.push(
                            <div key="grasa" className="flex items-center space-x-2 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                              <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                              <span className="text-amber-700 font-medium">% Grasa</span>
                            </div>
                          );
                        }
                        
                        if (sortedData.some(p => p.medidas && Object.values(p.medidas).some(v => v !== null))) {
                          const medidaColors = {
                            brazo: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', dot: 'bg-purple-500' },
                            pecho: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', dot: 'bg-red-500' },
                            cintura: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', dot: 'bg-orange-500' },
                            cadera: { bg: 'bg-pink-50', border: 'border-pink-200', text: 'text-pink-700', dot: 'bg-pink-500' },
                            muslo: { bg: 'bg-cyan-50', border: 'border-cyan-200', text: 'text-cyan-700', dot: 'bg-cyan-500' }
                          };
                          
                          Object.entries(medidaColors).forEach(([medida, colors]) => {
                            const hasMedida = sortedData.some(p => p.medidas && p.medidas[medida as keyof typeof p.medidas]);
                            if (hasMedida) {
                              indicators.push(
                                <div key={medida} className={`flex items-center space-x-2 ${colors.bg} px-3 py-1 rounded-full border ${colors.border}`}>
                                  <div className={`w-3 h-3 ${colors.dot} rounded-full`}></div>
                                  <span className={`${colors.text} font-medium capitalize`}>{medida}</span>
                                </div>
                              );
                            }
                          });
                        }
                        
                        return indicators;
                      })()}
                    </div>
                    
                    <div className="bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg p-4 border border-slate-200">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="text-center">
                          <div className="flex items-center justify-center gap-2 mb-2">
                            <Calendar className="w-4 h-4 text-slate-500" />
                            <p className="text-slate-600 font-medium">Total de registros</p>
                          </div>
                          <p className="text-2xl font-bold text-slate-900">{progreso.length}</p>
                        </div>
                        <div className="text-center">
                          <div className="flex items-center justify-center gap-2 mb-2">
                            <Activity className="w-4 h-4 text-slate-500" />
                            <p className="text-slate-600 font-medium">Período de seguimiento</p>
                          </div>
                          <p className="text-2xl font-bold text-slate-900">
                            {(() => {
                              const sorted = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
                              const firstDate = new Date(sorted[0].fecha);
                              const lastDate = new Date(sorted[sorted.length - 1].fecha);
                              const diffTime = Math.abs(lastDate.getTime() - firstDate.getTime());
                              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                              return diffDays > 0 ? `${diffDays} días` : 'Mismo día';
                            })()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Historial de registros detallado */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <h4 className="font-semibold text-slate-900 mb-4 text-sm flex items-center">
                    <svg className="w-4 h-4 mr-2 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                    </svg>
                    Historial Detallado de Registros
                  </h4>
                  
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {progreso
                      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                      .map((registro, index) => (
                        <div key={index} className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                                <span className="text-white font-bold text-sm">{index + 1}</span>
                              </div>
                              <div>
                                <span className="text-lg font-bold text-slate-900">{registro.peso}kg</span>
                                <span className="text-sm text-slate-500 ml-2">
                                  {new Date(registro.fecha).toLocaleDateString('es-ES', { 
                                    weekday: 'short',
                                    day: 'numeric', 
                                    month: 'short',
                                    year: 'numeric'
                                  })}
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          {(registro.porcentajeGrasa || registro.masa_muscular || registro.medidas) && (
                            <div className="grid grid-cols-2 gap-3 mb-3">
                              {registro.porcentajeGrasa && (
                                <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
                                  <p className="text-xs font-medium text-amber-700 mb-1">% Grasa Corporal</p>
                                  <p className="text-lg font-bold text-amber-800">{registro.porcentajeGrasa}%</p>
                                </div>
                              )}
                              {registro.masa_muscular && (
                                <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                                  <p className="text-xs font-medium text-green-700 mb-1">Masa Muscular</p>
                                  <p className="text-lg font-bold text-green-800">{registro.masa_muscular}kg</p>
                                </div>
                              )}
                            </div>
                          )}

                          {registro.medidas && Object.values(registro.medidas).some(v => v !== null) && (
                            <div className="mb-3">
                              <p className="text-xs font-medium text-slate-600 mb-2">Medidas corporales</p>
                              <div className="grid grid-cols-3 gap-2">
                                {Object.entries(registro.medidas).map(([medida, valor]) => {
                                  if (valor === null) return null;
                                  return (
                                    <div key={medida} className="bg-slate-100 rounded-lg p-2 text-center">
                                      <p className="text-xs text-slate-600 capitalize mb-1">{medida}</p>
                                      <p className="text-sm font-bold text-slate-900">{valor}cm</p>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {registro.notas && (
                            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                              <p className="text-xs font-medium text-blue-700 mb-1">Notas</p>
                              <p className="text-sm text-blue-800">{registro.notas}</p>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <BottomNavigation currentPath={currentPath} />
    </div>
  );
}