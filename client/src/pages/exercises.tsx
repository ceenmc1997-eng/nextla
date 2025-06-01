import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Search, 
  Filter, 
  Play, 
  Clock, 
  Flame, 
  Target, 
  Star, 
  ChevronRight, 
  Zap, 
  Repeat, 
  Trophy, 
  Heart, 
  Activity,
  Dumbbell,
  Timer,
  TrendingUp
} from "lucide-react";
import { useState } from "react";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";

interface ExercisesPageProps {
  embedded?: boolean;
}

export default function Exercises({ embedded = false }: ExercisesPageProps) {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all");
  const [selectedEquipment, setSelectedEquipment] = useState<string>("all");
  const [selectedExercise, setSelectedExercise] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("categories");

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (user.rol === "entrenador") {
    setLocation("/trainer");
    return null;
  }

  // Obtener categorías
  const { data: categorias = [] } = useQuery({
    queryKey: ["/api/categorias"],
  });

  // Obtener ejercicios con filtros
  const { data: ejercicios = [] } = useQuery({
    queryKey: ["/api/ejercicios", selectedCategory, selectedDifficulty, selectedEquipment],
    queryFn: () => {
      const params = new URLSearchParams();
      if (selectedCategory !== "all") params.append("categoriaId", selectedCategory);
      if (selectedDifficulty !== "all") params.append("dificultad", selectedDifficulty);
      if (selectedEquipment !== "all") params.append("equipamiento", selectedEquipment);
      
      return fetch(`/api/ejercicios?${params.toString()}`).then(res => res.json());
    }
  });

  // Filtrar por término de búsqueda
  const filteredEjercicios = ejercicios.filter((ejercicio: any) =>
    ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ejercicio.descripcion?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ejercicio.parteCuerpo?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getDifficultyColor = (dificultad: string) => {
    switch (dificultad) {
      case "principiante": return "bg-emerald-100 text-emerald-700 border-emerald-200";
      case "intermedio": return "bg-amber-100 text-amber-700 border-amber-200";
      case "avanzado": return "bg-red-100 text-red-700 border-red-200";
      default: return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getCategoryGradient = (categoria: any) => {
    const gradients = {
      'Cardio': 'from-red-500 to-pink-500',
      'Fuerza': 'from-blue-500 to-indigo-600',
      'Flexibilidad': 'from-green-500 to-emerald-600',
      'Funcional': 'from-purple-500 to-violet-600',
      'HIIT': 'from-orange-500 to-red-500',
      'Yoga': 'from-teal-500 to-cyan-600'
    };
    return gradients[categoria.nombre as keyof typeof gradients] || 'from-gray-500 to-gray-600';
  };

  const getCategoryIcon = (categoria: any) => {
    const iconMap: { [key: string]: JSX.Element } = {
      'Cardio': <Heart className="w-6 h-6" />,
      'Fuerza': <Dumbbell className="w-6 h-6" />,
      'Flexibilidad': <Activity className="w-6 h-6" />,
      'Funcional': <Target className="w-6 h-6" />,
      'HIIT': <Zap className="w-6 h-6" />,
      'Yoga': <Heart className="w-6 h-6" />
    };
    
    return iconMap[categoria.nombre] || <Activity className="w-6 h-6" />;
  };

  const ExerciseModal = () => (
    <Dialog open={!!selectedExercise} onOpenChange={() => setSelectedExercise(null)}>
      <DialogContent className="max-w-md max-h-[90vh] p-0 overflow-hidden">
        {selectedExercise && (
          <>
            {/* Header con gradiente */}
            <div className="bg-gradient-to-br from-blue-600 to-purple-700 text-white p-6 pb-8">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <Play className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xl">{selectedExercise.nombre}</div>
                    <div className="text-blue-100 text-sm font-normal mt-1">
                      {selectedExercise.parteCuerpo}
                    </div>
                  </div>
                </DialogTitle>
              </DialogHeader>
              
              <div className="flex items-center gap-2 mt-4">
                <Badge className={`${getDifficultyColor(selectedExercise.dificultad)} bg-white/20 text-white border-white/30`}>
                  {selectedExercise.dificultad}
                </Badge>
                {selectedExercise.equipamiento && (
                  <Badge variant="outline" className="text-white border-white/30 bg-white/10">
                    {selectedExercise.equipamiento}
                  </Badge>
                )}
              </div>
            </div>
            
            <ScrollArea className="max-h-[60vh] p-6">
              <div className="space-y-6">
                {/* Estadísticas del ejercicio */}
                <div className="grid grid-cols-3 gap-3">
                  {selectedExercise.duracion && (
                    <div className="text-center p-4 bg-blue-50 rounded-2xl">
                      <Clock className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                      <div className="text-lg font-bold text-blue-700">
                        {Math.round(selectedExercise.duracion / 60)}
                      </div>
                      <div className="text-xs text-blue-500 font-medium">minutos</div>
                    </div>
                  )}
                  
                  {selectedExercise.calorias && (
                    <div className="text-center p-4 bg-orange-50 rounded-2xl">
                      <Flame className="w-6 h-6 text-orange-600 mx-auto mb-2" />
                      <div className="text-lg font-bold text-orange-700">
                        {selectedExercise.calorias}
                      </div>
                      <div className="text-xs text-orange-500 font-medium">calorías</div>
                    </div>
                  )}
                  
                  {selectedExercise.series && (
                    <div className="text-center p-4 bg-green-50 rounded-2xl">
                      <Repeat className="w-6 h-6 text-green-600 mx-auto mb-2" />
                      <div className="text-lg font-bold text-green-700">
                        {selectedExercise.series}
                      </div>
                      <div className="text-xs text-green-500 font-medium">series</div>
                    </div>
                  )}
                </div>

                {selectedExercise.descripcion && (
                  <div>
                    <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <Target className="w-5 h-5 text-blue-600" />
                      Descripción
                    </h4>
                    <p className="text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-xl">
                      {selectedExercise.descripcion}
                    </p>
                  </div>
                )}

                {selectedExercise.instrucciones && (
                  <div>
                    <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-blue-600" />
                      Instrucciones
                    </h4>
                    <div className="space-y-3">
                      {selectedExercise.instrucciones.split('\n').map((step: string, index: number) => (
                        step.trim() && (
                          <div key={index} className="flex items-start gap-3 bg-gray-50 p-3 rounded-xl">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                              {index + 1}
                            </div>
                            <p className="text-gray-700 font-medium">{step.trim()}</p>
                          </div>
                        )
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Footer con botones */}
            <div className="p-6 bg-gray-50 border-t">
              <div className="flex gap-3">
                <Button className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-3 rounded-xl shadow-lg">
                  <Play className="w-5 h-5 mr-2" />
                  Iniciar Ejercicio
                </Button>
                <Button variant="outline" size="icon" className="rounded-xl p-3">
                  <Star className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );

  if (embedded) {
    return (
      <div className="space-y-6">
        {/* Barra de búsqueda moderna */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 z-10" />
            <Input
              type="text"
              placeholder="Buscar ejercicios..."
              className="pl-12 h-14 bg-white border-gray-200 rounded-2xl shadow-sm focus:shadow-lg transition-all text-base"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex gap-3 overflow-x-auto pb-2">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="min-w-[140px] rounded-xl h-12 border-gray-200">
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {categorias.map((categoria: any) => (
                  <SelectItem key={categoria.id} value={categoria.id.toString()}>
                    {categoria.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
              <SelectTrigger className="min-w-[140px] rounded-xl h-12 border-gray-200">
                <SelectValue placeholder="Dificultad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="principiante">Principiante</SelectItem>
                <SelectItem value="intermedio">Intermedio</SelectItem>
                <SelectItem value="avanzado">Avanzado</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedEquipment} onValueChange={setSelectedEquipment}>
              <SelectTrigger className="min-w-[140px] rounded-xl h-12 border-gray-200">
                <SelectValue placeholder="Equipamiento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="ninguno">Sin equipo</SelectItem>
                <SelectItem value="mancuernas">Mancuernas</SelectItem>
                <SelectItem value="barra">Barra</SelectItem>
                <SelectItem value="maquina">Máquina</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Lista de ejercicios moderna */}
        <div className="space-y-4">
          {filteredEjercicios.map((ejercicio: any) => {
            const categoria = categorias.find((c: any) => c.id === ejercicio.categoriaId);
            return (
              <Card 
                key={ejercicio.id} 
                className="hover:shadow-xl transition-all duration-300 cursor-pointer border-0 shadow-md hover:scale-[1.02] overflow-hidden"
                onClick={() => setSelectedExercise(ejercicio)}
              >
                <CardContent className="p-0">
                  <div className="flex items-center">
                    {/* Icono del ejercicio con gradiente */}
                    <div className={`w-20 h-20 bg-gradient-to-br ${getCategoryGradient(categoria)} flex items-center justify-center text-white flex-shrink-0`}>
                      <Play className="w-8 h-8" />
                    </div>
                    
                    {/* Información del ejercicio */}
                    <div className="flex-1 p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-bold text-gray-900 text-lg leading-tight pr-2">
                          {ejercicio.nombre}
                        </h3>
                        <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
                      </div>
                      
                      <div className="flex items-center gap-2 mb-3">
                        <Badge className={`${getDifficultyColor(ejercicio.dificultad)} border text-xs font-medium`}>
                          {ejercicio.dificultad}
                        </Badge>
                        {categoria && (
                          <Badge variant="outline" className="text-xs">
                            {categoria.nombre}
                          </Badge>
                        )}
                        {ejercicio.parteCuerpo && (
                          <Badge variant="outline" className="text-xs text-gray-500">
                            {ejercicio.parteCuerpo}
                          </Badge>
                        )}
                      </div>
                      
                      {/* Estadísticas del ejercicio */}
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        {ejercicio.duracion && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span className="font-medium">{Math.round(ejercicio.duracion / 60)} min</span>
                          </div>
                        )}
                        {ejercicio.calorias && (
                          <div className="flex items-center gap-1">
                            <Flame className="w-4 h-4" />
                            <span className="font-medium">{ejercicio.calorias} cal</span>
                          </div>
                        )}
                        {ejercicio.series && (
                          <div className="flex items-center gap-1">
                            <Repeat className="w-4 h-4" />
                            <span className="font-medium">{ejercicio.series} series</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {filteredEjercicios.length === 0 && (
            <div className="text-center py-12">
              <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-500 mb-2">No se encontraron ejercicios</h3>
              <p className="text-gray-400">Intenta ajustar los filtros de búsqueda</p>
            </div>
          )}
        </div>

        <ExerciseModal />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <MobileHeader user={user} />
      
      <main className="pb-20 pt-4">
        <div className="px-4 space-y-6">
          {/* Header inspirado en fitness apps */}
          <div className="text-center py-8">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-3">
              Entrena Inteligente
            </h1>
            <p className="text-gray-600 text-lg">Descubre ejercicios personalizados para ti</p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 h-14 bg-white rounded-2xl shadow-sm border-0">
              <TabsTrigger 
                value="categories" 
                className="rounded-xl font-semibold text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
              >
                Categorías
              </TabsTrigger>
              <TabsTrigger 
                value="all" 
                className="rounded-xl font-semibold text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
              >
                Explorar Todo
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="categories" className="space-y-6 mt-6">
              {/* Grid de categorías estilo fitness premium */}
              <div className="grid grid-cols-2 gap-4">
                {categorias.map((categoria: any) => (
                  <Card 
                    key={categoria.id}
                    className="cursor-pointer hover:shadow-2xl transition-all duration-500 border-0 shadow-lg hover:scale-105 overflow-hidden group"
                    onClick={() => {
                      setSelectedCategory(categoria.id.toString());
                      setActiveTab("all");
                    }}
                  >
                    <CardContent className="p-0 relative h-32">
                      <div className={`absolute inset-0 bg-gradient-to-br ${getCategoryGradient(categoria)} opacity-90 group-hover:opacity-100 transition-opacity`}></div>
                      <div className="absolute inset-0 bg-black/10 group-hover:bg-black/5 transition-colors"></div>
                      <div className="relative z-10 p-6 h-full flex flex-col justify-between text-white">
                        <div className="text-right">
                          <div className="text-3xl mb-2">{categoria.icono}</div>
                        </div>
                        <div>
                          <h3 className="font-bold text-lg mb-1">{categoria.nombre}</h3>
                          <p className="text-white/80 text-sm font-medium">
                            {ejercicios.filter((e: any) => e.categoriaId === categoria.id).length} ejercicios
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              
              {/* Sección de ejercicios destacados */}
              <div className="mt-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Ejercicios Populares</h2>
                    <p className="text-gray-500 text-sm">Los más efectivos de la semana</p>
                  </div>
                </div>
                <div className="space-y-3">
                  {ejercicios.slice(0, 3).map((ejercicio: any, index: number) => {
                    const categoria = categorias.find((c: any) => c.id === ejercicio.categoriaId);
                    return (
                      <Card 
                        key={ejercicio.id}
                        className="cursor-pointer hover:shadow-lg transition-all duration-300 border-0 shadow-sm group"
                        onClick={() => setSelectedExercise(ejercicio)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center gap-4">
                            <div className="relative">
                              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
                                <Trophy className="w-8 h-8 text-white" />
                              </div>
                              <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                {index + 1}
                              </div>
                            </div>
                            <div className="flex-1">
                              <h4 className="font-bold text-gray-900 text-lg">{ejercicio.nombre}</h4>
                              <div className="flex items-center gap-2 mt-2">
                                <Badge className={`${getDifficultyColor(ejercicio.dificultad)} text-xs font-medium`}>
                                  {ejercicio.dificultad}
                                </Badge>
                                {categoria && (
                                  <span className="text-sm text-gray-500 font-medium">{categoria.nombre}</span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 mt-2 text-sm text-gray-600">
                                {ejercicio.duracion && (
                                  <div className="flex items-center gap-1">
                                    <Timer className="w-4 h-4" />
                                    <span>{Math.round(ejercicio.duracion / 60)} min</span>
                                  </div>
                                )}
                                {ejercicio.calorias && (
                                  <div className="flex items-center gap-1">
                                    <TrendingUp className="w-4 h-4" />
                                    <span>{ejercicio.calorias} cal</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            <ChevronRight className="w-6 h-6 text-gray-400 group-hover:text-gray-600 transition-colors" />
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="all" className="space-y-6 mt-6">
              <Exercises embedded={true} />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <BottomNavigation currentPath="/user/exercises" />
      <ExerciseModal />
    </div>
  );
}