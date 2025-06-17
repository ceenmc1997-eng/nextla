
import * as React from "react"
import { useState } from "react"
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface DateModificationModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (fechaInicio: string, fechaFin: string) => void
  currentStartDate: string
  currentEndDate: string
  duracionDias: number
}

export function DateModificationModal({
  isOpen,
  onClose,
  onConfirm,
  currentStartDate,
  currentEndDate,
  duracionDias
}: DateModificationModalProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [fechaInicio, setFechaInicio] = useState(currentStartDate)
  const [fechaFin, setFechaFin] = useState(currentEndDate)

  // Calcular fecha fin automáticamente cuando cambia fecha inicio
  const handleStartDateChange = (newStartDate: string) => {
    setFechaInicio(newStartDate)
    if (newStartDate) {
      const startDate = new Date(newStartDate)
      const endDate = new Date(startDate)
      endDate.setDate(startDate.getDate() + duracionDias)
      setFechaFin(endDate.toISOString().split('T')[0])
    }
  }

  const handleNext = () => {
    if (currentStep === 1 && fechaInicio) {
      setCurrentStep(2)
    }
  }

  const handleBack = () => {
    setCurrentStep(1)
  }

  const handleConfirm = () => {
    if (fechaInicio && fechaFin) {
      onConfirm(fechaInicio, fechaFin)
      handleClose()
    }
  }

  const handleClose = () => {
    setCurrentStep(1)
    setFechaInicio(currentStartDate)
    setFechaFin(currentEndDate)
    onClose()
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg w-[95%] rounded-2xl border-0 shadow-2xl bg-white p-0 overflow-hidden">
        {/* Header con gradiente profesional */}
        <div className="bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 p-6 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg border border-white/30">
                <Calendar className="h-8 w-8 text-white" />
              </div>
            </div>
            <DialogTitle className="text-center text-xl font-bold mb-2">
              Modificar Período de Asignación
            </DialogTitle>
            <p className="text-center text-white/90 text-sm">
              Ajusta las fechas de inicio y finalización del plan nutricional
            </p>
            
            {/* Indicador de pasos mejorado */}
            <div className="flex items-center justify-center space-x-3 mt-6">
              <div className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                  currentStep === 1 
                    ? 'bg-white text-blue-600 shadow-lg' 
                    : currentStep > 1 
                      ? 'bg-green-500 text-white' 
                      : 'bg-white/20 text-white/60'
                }`}>
                  {currentStep > 1 ? '✓' : '1'}
                </div>
                <span className={`text-sm font-medium ${currentStep === 1 ? 'text-white' : 'text-white/70'}`}>
                  Fecha Inicio
                </span>
              </div>
              
              <div className={`w-8 h-0.5 rounded transition-colors ${
                currentStep > 1 ? 'bg-green-400' : 'bg-white/30'
              }`}></div>
              
              <div className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                  currentStep === 2 
                    ? 'bg-white text-blue-600 shadow-lg' 
                    : 'bg-white/20 text-white/60'
                }`}>
                  2
                </div>
                <span className={`text-sm font-medium ${currentStep === 2 ? 'text-white' : 'text-white/70'}`}>
                  Fecha Fin
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Step 1: Fecha de inicio */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-fade-in">
              <div className="text-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Seleccionar Fecha de Inicio</h3>
                <p className="text-sm text-gray-600">Define cuándo comenzará el nuevo período del plan nutricional</p>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl border border-gray-200">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 bg-gray-400 rounded-lg flex items-center justify-center">
                      <span className="text-white text-xs font-bold">📅</span>
                    </div>
                    <Label className="text-sm font-semibold text-gray-700">Fecha actual de inicio</Label>
                  </div>
                  <p className="text-base font-bold text-gray-900 ml-11">
                    {formatDate(currentStartDate)}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
                      <span className="text-white text-xs font-bold">✨</span>
                    </div>
                    <Label htmlFor="fecha-inicio" className="text-sm font-semibold text-gray-900">
                      Nueva fecha de inicio
                    </Label>
                  </div>
                  <Input
                    id="fecha-inicio"
                    type="date"
                    value={fechaInicio}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="h-14 text-base border-2 border-gray-200 focus:border-blue-500 rounded-xl shadow-sm"
                  />
                </div>

                {fechaInicio && (
                  <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs">✓</span>
                      </div>
                      <span className="text-sm font-semibold text-green-800">Cálculo Automático</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="text-center p-2 bg-white rounded-lg border border-green-200">
                        <div className="font-bold text-green-700">{duracionDias}</div>
                        <div className="text-green-600">días totales</div>
                      </div>
                      <div className="text-center p-2 bg-white rounded-lg border border-green-200">
                        <div className="font-bold text-green-700">
                          {fechaFin ? new Date(fechaFin).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) : 'N/A'}
                        </div>
                        <div className="text-green-600">fecha fin</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={handleClose}
                  className="flex-1 h-12 border-2 border-gray-200 hover:border-gray-300 rounded-xl font-semibold"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleNext}
                  disabled={!fechaInicio}
                  className="flex-1 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>Continuar</span>
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Fecha de fin */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-fade-in">
              <div className="text-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Confirmar Fecha de Finalización</h3>
                <p className="text-sm text-gray-600">Revisa y ajusta la fecha de finalización del plan si es necesario</p>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                      <span className="text-white text-xs font-bold">✓</span>
                    </div>
                    <Label className="text-sm font-semibold text-green-800">Fecha de inicio confirmada</Label>
                  </div>
                  <p className="text-base font-bold text-green-900 ml-11">
                    {formatDate(fechaInicio)}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                      <span className="text-white text-xs font-bold">🎯</span>
                    </div>
                    <Label htmlFor="fecha-fin" className="text-sm font-semibold text-gray-900">
                      Fecha de finalización
                    </Label>
                  </div>
                  <Input
                    id="fecha-fin"
                    type="date"
                    value={fechaFin}
                    onChange={(e) => setFechaFin(e.target.value)}
                    min={fechaInicio}
                    className="h-14 text-base border-2 border-gray-200 focus:border-purple-500 rounded-xl shadow-sm"
                  />
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-xs text-blue-700 font-medium">
                      💡 <span className="font-semibold">Sugerencia:</span> La fecha se calculó automáticamente sumando {duracionDias} días al inicio, pero puedes modificarla según tus necesidades.
                    </p>
                  </div>
                </div>

                {fechaInicio && fechaFin && (
                  <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-xl shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                        <Calendar className="h-3 w-3 text-white" />
                      </div>
                      <span className="text-sm font-semibold text-purple-800">Resumen del Nuevo Período</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="p-3 bg-white rounded-lg border border-purple-200">
                        <div className="text-sm font-bold text-purple-700">
                          {new Date(fechaInicio).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                        </div>
                        <div className="text-xs text-purple-600">Inicio</div>
                      </div>
                      <div className="p-3 bg-white rounded-lg border border-purple-200">
                        <div className="text-sm font-bold text-purple-700">
                          {Math.ceil((new Date(fechaFin).getTime() - new Date(fechaInicio).getTime()) / (1000 * 60 * 60 * 24))}
                        </div>
                        <div className="text-xs text-purple-600">Días totales</div>
                      </div>
                      <div className="p-3 bg-white rounded-lg border border-purple-200">
                        <div className="text-sm font-bold text-purple-700">
                          {new Date(fechaFin).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                        </div>
                        <div className="text-xs text-purple-600">Finalización</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  className="flex-1 h-12 border-2 border-gray-200 hover:border-gray-300 rounded-xl font-semibold"
                >
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Atrás
                </Button>
                <Button
                  onClick={handleConfirm}
                  disabled={!fechaInicio || !fechaFin}
                  className="flex-1 h-12 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>Confirmar Cambios</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
