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
import { useState, useEffect } from "react"; // Import useEffect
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
  const [page, setPage] = useState(1); // Track the current page
  const [exercisesPerPage] = useState(10); // Number of exercises per page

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
  
  // Paginación
  const indexOfLastExercise = page * exercisesPerPage;
  const indexOfFirstExercise = indexOfLastExercise - exercisesPerPage;
  const displayedEjercicios = filteredEjercicios.slice(indexOfFirstExercise, indexOfLastExercise);

  // Load more when scrolling reaches the bottom
  const handleScroll = () => {
    if (
      window.innerHeight + document.documentElement.scrollTop ===
      document.documentElement.offsetHeight
    ) {
      setPage((prevPage) => prevPage + 1);
    }
  };

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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

  

  if (embedded) {
    return (
      <div className="space-y-6">
        {/* Barra de búsqueda */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 z-10" />
            <Input
              type="text"
              placeholder="Buscar ejercicios..."
              className="pl-12 h-12 bg-white border-gray-200 rounded-xl shadow-sm focus:shadow-lg transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="min-w-[120px] rounded-xl h-10 border-gray-200">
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
              <SelectTrigger className="min-w-[120px] rounded-xl h-10 border-gray-200">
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
              <SelectTrigger className="min-w-[120px] rounded-xl h-10 border-gray-200">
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

        {/* Lista de ejercicios */}
        <div className="space-y-3">
          {displayedEjercicios.map((ejercicio: any) => {
            const categoria = categorias.find((c: any) => c.id === ejercicio.categoriaId);
            return (
              <Card 
                key={ejercicio.id} 
                className="hover:shadow-lg transition-all duration-300 cursor-pointer border-0 shadow-sm hover:scale-[1.02] overflow-hidden bg-white"
                onClick={() => setSelectedExercise(ejercicio)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    {/* Imagen circular */}
                    <div className="flex-shrink-0">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white overflow-hidden">
                        <Dumbbell className="w-8 h-8" />
                      </div>
                    </div>

                    {/* Información del ejercicio */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-bold text-gray-900 text-lg leading-tight truncate pr-2">
                          {ejercicio.nombre}
                        </h3>
                        <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
                      </div>

                      {/* Badges */}
                      <div className="flex items-center gap-2 mb-2">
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

                      {/* Descripción */}
                      {ejercicio.descripcion && (
                        <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                          {ejercicio.descripcion}
                        </p>
                      )}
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
      </div>
    );
  }

  return (

<div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
  <MobileHeader user={user} />

  <main className="pb-20 pt-20">
    <div className="px-4 space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center py-6">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-2">
          Biblioteca de Ejercicios
        </h1>
        <p className="text-gray-600">Explora nuestra colección de ejercicios</p>
      </div>

      {/* Barra de búsqueda */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 z-10" />
        <Input
          type="text"
          placeholder="Buscar ejercicios..."
          className="pl-12 h-12 bg-white border-gray-200 rounded-xl shadow-sm focus:shadow-lg transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Filtros */}
      <div className="flex gap-3 overflow-x-auto pb-2">
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="min-w-[120px] rounded-xl h-10 border-gray-200">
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
          <SelectTrigger className="min-w-[120px] rounded-xl h-10 border-gray-200">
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
          <SelectTrigger className="min-w-[120px] rounded-xl h-10 border-gray-200">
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

      {/* Lista de ejercicios */}
      <div className="space-y-3">
        {displayedEjercicios.map((ejercicio: any) => {
          const categoria = categorias.find((c: any) => c.id === ejercicio.categoriaId);
          return (
            <Card 
              key={ejercicio.id} 
              className="hover:shadow-lg transition-all duration-300 cursor-pointer border-0 shadow-sm hover:scale-[1.02] overflow-hidden bg-white"
              onClick={() => setSelectedExercise(ejercicio)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  {/* Imagen circular */}
                  <div className="flex-shrink-0">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white overflow-hidden">
                      <Dumbbell className="w-8 h-8" />
                    </div>
                  </div>

                  {/* Información del ejercicio */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-bold text-gray-900 text-lg leading-tight truncate pr-2">
                        {ejercicio.nombre}
                      </h3>
                      <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
                    </div>

                    {/* Badges */}
                    <div className="flex items-center gap-2 mb-2">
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

                    {/* Descripción */}
                    {ejercicio.descripcion && (
                      <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                        {ejercicio.descripcion}
                      </p>
                    )}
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
    </div>
  </main>

  <BottomNavigation currentPath="/user/exercises" />

  {/* Modal de ejercicio con diseño mejorado */}
  <Dialog open={!!selectedExercise} onOpenChange={() => setSelectedExercise(null)}>
    <DialogContent className="max-w-md max-h-[75vh] p-0 overflow-hidden rounded-xl border-0 shadow-xl">
      {selectedExercise && (
        <>
          {/* Header con gradiente - Sin padding lateral */}
          <div className="bg-gradient-to-br from-blue-600 to-purple-700 text-white relative rounded-t-xl">
            {/* Botón cerrar personalizado */}
            <button
              onClick={() => setSelectedExercise(null)}
              className="absolute top-3 right-3 z-10 w-7 h-7 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white hover:bg-white/30 transition-colors text-sm"
            >
              ✕
            </button>
            
            <div className="p-4 pb-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold">{selectedExercise.nombre}</h2>
                  <p className="text-blue-100 text-xs font-normal mt-1">
                    {selectedExercise.parteCuerpo}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge className={`${getDifficultyColor(selectedExercise.dificultad)} bg-white/20 text-white border-white/30 text-xs`}>
                  {selectedExercise.dificultad}
                </Badge>
                {selectedExercise.equipamiento && (
                  <Badge variant="outline" className="text-white border-white/30 bg-white/10 text-xs">
                    {selectedExercise.equipamiento}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <ScrollArea className="max-h-[40vh] p-4">
            <div className="space-y-4">
              {selectedExercise.descripcion && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2 text-sm">
                    <Target className="w-4 h-4 text-blue-600" />
                    Descripción
                  </h4>
                  <p className="text-gray-700 text-sm leading-relaxed bg-gray-50 p-3 rounded-lg">
                    {selectedExercise.descripcion}
                  </p>
                </div>
              )}

              {selectedExercise.instrucciones && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2 text-sm">
                    <Activity className="w-4 h-4 text-blue-600" />
                    Instrucciones
                  </h4>
                  <div className="space-y-2">
                    {selectedExercise.instrucciones.split('\n').map((step: string, index: number) => (
                      step.trim() && (
                        <div key={index} className="flex items-start gap-2 bg-gray-50 p-2 rounded-lg">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                            {index + 1}
                          </div>
                          <p className="text-gray-700 text-sm font-medium">{step.trim()}</p>
                        </div>
                      )
                    ))}
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Footer con botones */}
          <div className="p-4 bg-gray-50 border-t rounded-b-xl">
            <div className="flex gap-2">
              <Button className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-2 rounded-lg shadow-lg text-sm">
                <Play className="w-4 h-4 mr-2" />
                Ver Detalles
              </Button>
              <Button variant="outline" size="icon" className="rounded-lg p-2 h-auto">
                <Star className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </DialogContent>
  </Dialog>
</div>
  );
}