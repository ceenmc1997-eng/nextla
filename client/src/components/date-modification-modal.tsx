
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
      <DialogContent className="sm:max-w-md w-[95%] rounded-xl">
        <DialogHeader className="space-y-3">
          <div className="flex items-center justify-center">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <Calendar className="h-6 w-6 text-white" />
            </div>
          </div>
          <DialogTitle className="text-center text-lg font-bold text-gray-900">
            Modificar Fechas
          </DialogTitle>
          
          {/* Indicador de pasos */}
          <div className="flex items-center justify-center space-x-2">
            <div className={`w-2 h-2 rounded-full transition-colors ${
              currentStep === 1 ? 'bg-blue-500' : 'bg-gray-300'
            }`} />
            <div className={`w-2 h-2 rounded-full transition-colors ${
              currentStep === 2 ? 'bg-blue-500' : 'bg-gray-300'
            }`} />
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Step 1: Fecha de inicio */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="text-center mb-4">
                <h3 className="font-semibold text-gray-900 mb-1">Paso 1 de 2</h3>
                <p className="text-sm text-gray-600">Selecciona la nueva fecha de inicio</p>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <Label className="text-xs font-medium text-gray-600">Fecha actual de inicio</Label>
                  <p className="text-sm font-semibold text-gray-900 mt-1">
                    {formatDate(currentStartDate)}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fecha-inicio" className="text-sm font-semibold text-gray-900">
                    Nueva fecha de inicio
                  </Label>
                  <Input
                    id="fecha-inicio"
                    type="date"
                    value={fechaInicio}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="h-12 text-base"
                  />
                </div>

                {fechaInicio && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Calendar className="h-4 w-4 text-blue-600" />
                      <span className="text-xs font-medium text-blue-700">Vista previa</span>
                    </div>
                    <p className="text-sm text-blue-900">
                      Duración: {duracionDias} días
                    </p>
                    <p className="text-sm text-blue-900">
                      Fecha fin calculada: {fechaFin ? formatDate(fechaFin) : 'No disponible'}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={handleClose}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleNext}
                  disabled={!fechaInicio}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  Siguiente
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Fecha de fin */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="text-center mb-4">
                <h3 className="font-semibold text-gray-900 mb-1">Paso 2 de 2</h3>
                <p className="text-sm text-gray-600">Confirma o ajusta la fecha de finalización</p>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <Label className="text-xs font-medium text-green-700">✓ Fecha de inicio seleccionada</Label>
                  <p className="text-sm font-semibold text-green-900 mt-1">
                    {formatDate(fechaInicio)}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fecha-fin" className="text-sm font-semibold text-gray-900">
                    Fecha de finalización
                  </Label>
                  <Input
                    id="fecha-fin"
                    type="date"
                    value={fechaFin}
                    onChange={(e) => setFechaFin(e.target.value)}
                    min={fechaInicio}
                    className="h-12 text-base"
                  />
                  <p className="text-xs text-gray-500">
                    Calculada automáticamente (+{duracionDias} días), pero puedes modificarla
                  </p>
                </div>

                {fechaInicio && fechaFin && (
                  <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-purple-600" />
                      <span className="text-xs font-medium text-purple-700">Resumen del período</span>
                    </div>
                    <div className="space-y-1 text-sm text-purple-900">
                      <p>Inicio: {formatDate(fechaInicio)}</p>
                      <p>Fin: {formatDate(fechaFin)}</p>
                      <p className="font-semibold">
                        Total: {Math.ceil((new Date(fechaFin).getTime() - new Date(fechaInicio).getTime()) / (1000 * 60 * 60 * 24))} días
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  className="flex-1"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Atrás
                </Button>
                <Button
                  onClick={handleConfirm}
                  disabled={!fechaInicio || !fechaFin}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  Confirmar
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
