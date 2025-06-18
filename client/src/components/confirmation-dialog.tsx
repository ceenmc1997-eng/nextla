
import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AlertTriangle, Trash2, CheckCircle, Info, X, Shield } from "lucide-react";

interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "destructive" | "warning" | "info" | "success";
  isLoading?: boolean;
  itemDetails?: {
    name: string;
    subtitle?: string;
    metadata?: Array<{ label: string; value: string; color?: string }>;
  };
}

export default function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Eliminar Definitivamente",
  cancelText = "Cancelar Operación",
  variant = "destructive",
  isLoading = false,
  itemDetails
}: ConfirmationDialogProps) {
  const getVariantConfig = () => {
    switch (variant) {
      case "destructive":
        return {
          icon: <Trash2 className="h-7 w-7 text-white" />,
          headerGradient: "bg-gradient-to-br from-red-600 via-red-500 to-pink-500",
          iconBg: "bg-white/20",
          titleColor: "text-white",
          buttonClass: "bg-red-600 hover:bg-red-700 text-white shadow-lg hover:shadow-xl",
          accentColor: "text-red-600"
        };
      case "warning":
        return {
          icon: <AlertTriangle className="h-7 w-7 text-white" />,
          headerGradient: "bg-gradient-to-br from-amber-600 via-amber-500 to-orange-500",
          iconBg: "bg-white/20",
          titleColor: "text-white",
          buttonClass: "bg-amber-600 hover:bg-amber-700 text-white shadow-lg hover:shadow-xl",
          accentColor: "text-amber-600"
        };
      case "success":
        return {
          icon: <CheckCircle className="h-7 w-7 text-white" />,
          headerGradient: "bg-gradient-to-br from-green-600 via-green-500 to-emerald-500",
          iconBg: "bg-white/20",
          titleColor: "text-white",
          buttonClass: "bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl",
          accentColor: "text-green-600"
        };
      case "info":
      default:
        return {
          icon: <Info className="h-7 w-7 text-white" />,
          headerGradient: "bg-gradient-to-br from-blue-600 via-blue-500 to-indigo-500",
          iconBg: "bg-white/20",
          titleColor: "text-white",
          buttonClass: "bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl",
          accentColor: "text-blue-600"
        };
    }
  };

  const config = getVariantConfig();

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="w-full max-w-[100vw] h-full max-h-[100vh] sm:w-[95vw] sm:max-w-xl sm:h-auto sm:max-h-[95vh] p-0 gap-0 overflow-hidden border-0 shadow-2xl rounded-none sm:rounded-3xl m-0">
        <div className="flex flex-col h-full w-full bg-white">
          {/* Header con gradiente profesional */}
          <div className={`${config.headerGradient} p-4 pt-8 sm:p-6 sm:pt-6 text-white relative overflow-hidden flex-shrink-0`}>
            {/* Efectos decorativos de fondo */}
            <div className="absolute inset-0 opacity-20">
              <div className="absolute top-4 right-4 w-16 h-16 sm:w-24 sm:h-24 bg-white rounded-full blur-3xl"></div>
              <div className="absolute bottom-2 left-2 w-12 h-12 sm:w-16 sm:h-16 bg-white/30 rounded-full blur-2xl"></div>
              <div className="absolute top-1/2 left-1/3 w-6 h-6 sm:w-8 sm:h-8 bg-white/20 rounded-full blur-xl"></div>
            </div>

            {/* Contenido del header con botón de cerrar */}
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className={`w-14 h-14 sm:w-16 sm:h-16 ${config.iconBg} rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/20 shadow-lg`}>
                  {config.icon}
                </div>
                <button
                  onClick={onClose}
                  disabled={isLoading}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 flex items-center justify-center transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <X className="h-5 w-5 text-white" />
                </button>
              </div>
              
              <div className="space-y-2">
                <AlertDialogTitle className={`text-xl sm:text-2xl font-bold ${config.titleColor} leading-tight`}>
                  {title}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-white/90 text-sm sm:text-base leading-relaxed">
                  {description}
                </AlertDialogDescription>
              </div>
            </div>
          </div>

          {/* Contenido principal */}
          <div className="flex-1 p-4 sm:p-6 space-y-6 overflow-y-auto">
            {/* Detalles del elemento si se proporcionan */}
            {itemDetails && (
              <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-2xl p-4 sm:p-5 border border-gray-200/60 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-red-100 to-pink-100 rounded-xl flex items-center justify-center flex-shrink-0 border border-red-200/40`}>
                    <div className="w-6 h-6 bg-gradient-to-br from-red-500 to-pink-500 rounded-lg flex items-center justify-center">
                      <span className="text-white text-xs font-bold">🍽️</span>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900 text-lg sm:text-xl mb-1 truncate">
                      {itemDetails.name}
                    </h3>
                    {itemDetails.subtitle && (
                      <p className="text-gray-600 text-sm mb-3 font-medium">
                        ☑️ {itemDetails.subtitle}
                      </p>
                    )}
                    
                    {/* Metadata en cards compactas */}
                    {itemDetails.metadata && itemDetails.metadata.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                        {itemDetails.metadata.map((item, index) => (
                          <div key={index} className="bg-white rounded-xl p-3 border border-gray-200/40 shadow-md hover:shadow-lg transition-shadow">
                            <div className={`text-xl sm:text-2xl font-bold ${item.color || config.accentColor} mb-1`}>
                              {item.value}
                            </div>
                            <div className="text-xs text-gray-600 font-medium">
                              {item.label}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Alerta de seguridad */}
            <div className="bg-gradient-to-r from-red-50 via-orange-50 to-amber-50 border-2 border-red-200/60 rounded-xl p-4 shadow-lg">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-orange-500 rounded-lg flex items-center justify-center shadow-md flex-shrink-0">
                  <Shield className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1">
                  <div className="text-red-800 font-bold text-sm mb-1">
                    🔒 Esta acción requiere confirmación doble por seguridad del sistema
                  </div>
                  <div className="text-red-700 text-xs font-medium">
                    ⚠️ Los cambios no se pueden deshacer automáticamente
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer con botones */}
          <AlertDialogFooter className="flex flex-col gap-3 p-4 sm:p-6 pt-0 border-t border-gray-100">
            <AlertDialogCancel 
              onClick={onClose}
              disabled={isLoading}
              className="w-full h-12 sm:h-14 border-2 border-gray-200 hover:border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-xl font-semibold text-base transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
            >
              <X className="h-4 w-4 mr-2" />
              {cancelText}
            </AlertDialogCancel>
            
            <AlertDialogAction 
              onClick={onConfirm}
              disabled={isLoading}
              className={`w-full h-12 sm:h-14 ${config.buttonClass} rounded-xl font-semibold text-base transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]`}
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Procesando...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <Trash2 className="h-4 w-4" />
                  <span>{confirmText}</span>
                </div>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
