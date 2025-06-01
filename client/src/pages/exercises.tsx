import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dumbbell, Clock, Zap, Target, Search } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import type { Ejercicio } from "@shared/schema";

export default function ExercisesPage() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterParte, setFilterParte] = useState("");
  const [filterDificultad, setFilterDificultad] = useState("");
  const [filterEquipamiento, setFilterEquipamiento] = useState("");

  const { data: ejercicios = [], isLoading } = useQuery<Ejercicio[]>({
    queryKey: ["/api/ejercicios", { parteCuerpo: filterParte, dificultad: filterDificultad, equipamiento: filterEquipamiento }],
    enabled: !!user,
  });

  const filteredEjercicios = ejercicios.filter((ejercicio: Ejercicio) =>
    ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (ejercicio.descripcion && ejercicio.descripcion.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getDificultadColor = (dificultad: string) => {
    switch (dificultad) {
      case "principiante": return "bg-green-100 text-green-800";
      case "intermedio": return "bg-yellow-100 text-yellow-800";
      case "avanzado": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-96">
          <CardHeader>
            <CardTitle>Acceso Requerido</CardTitle>
            <CardDescription>Inicia sesión para ver los ejercicios</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 text-white">
            <h1 className="text-3xl font-bold mb-2">Biblioteca de Ejercicios</h1>
            <p className="text-blue-100">Descubre ejercicios para tu rutina</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar ejercicios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={filterParte} onValueChange={setFilterParte}>
              <SelectTrigger>
                <SelectValue placeholder="Parte del cuerpo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Todas las partes</SelectItem>
                <SelectItem value="pecho">Pecho</SelectItem>
                <SelectItem value="espalda">Espalda</SelectItem>
                <SelectItem value="brazos">Brazos</SelectItem>
                <SelectItem value="hombros">Hombros</SelectItem>
                <SelectItem value="piernas">Piernas</SelectItem>
                <SelectItem value="core">Core</SelectItem>
                <SelectItem value="cardio">Cardio</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterDificultad} onValueChange={setFilterDificultad}>
              <SelectTrigger>
                <SelectValue placeholder="Dificultad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Todas</SelectItem>
                <SelectItem value="principiante">Principiante</SelectItem>
                <SelectItem value="intermedio">Intermedio</SelectItem>
                <SelectItem value="avanzado">Avanzado</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterEquipamiento} onValueChange={setFilterEquipamiento}>
              <SelectTrigger>
                <SelectValue placeholder="Equipamiento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Todos</SelectItem>
                <SelectItem value="casa">En casa</SelectItem>
                <SelectItem value="gimnasio">Gimnasio</SelectItem>
                <SelectItem value="pesas">Pesas</SelectItem>
                <SelectItem value="maquinas">Máquinas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Exercise Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <div className="h-48 bg-gray-200 rounded-t-lg"></div>
                <CardHeader>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </CardHeader>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEjercicios.map((ejercicio: Ejercicio) => (
              <Card key={ejercicio.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                {ejercicio.imagenUrl && (
                  <div className="h-48 overflow-hidden">
                    <img
                      src={ejercicio.imagenUrl}
                      alt={ejercicio.nombre}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{ejercicio.nombre}</CardTitle>
                    <Badge className={getDificultadColor(ejercicio.dificultad)}>
                      {ejercicio.dificultad}
                    </Badge>
                  </div>
                  <CardDescription>{ejercicio.descripcion}</CardDescription>
                </CardHeader>

                <CardContent>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{ejercicio.duracion}min</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Dumbbell className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{ejercicio.series}x{ejercicio.repeticiones}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-gray-500" />
                      <span className="text-sm capitalize">{ejercicio.parteCuerpo}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{ejercicio.calorias} cal</span>
                    </div>
                  </div>

                  <Button className="w-full" size="sm">
                    Ver Detalles
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {filteredEjercicios.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <Dumbbell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No se encontraron ejercicios</h3>
            <p className="text-gray-500">Prueba ajustando los filtros de búsqueda</p>
          </div>
        )}
      </div>
    </div>
  );
}