import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getMembershipStatus } from "@shared/membership-utils";

export default function TrainerUsersSimple() {
  // Query para obtener usuario actual
  const { data: user } = useQuery({
    queryKey: ["/api/user"],
  });

  // Query para obtener usuarios
  const { data: users = [], isLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user && user.rol === 'entrenador',
  });

  const getMembershipBadge = (userData: any) => {
    const membershipInfo = getMembershipStatus(userData);
    const { badge } = membershipInfo;
    
    const colorClasses = {
      green: "bg-green-100 text-green-700 border-green-200",
      red: "bg-red-100 text-red-700 border-red-200", 
      orange: "bg-orange-100 text-orange-700 border-orange-200",
      blue: "bg-blue-100 text-blue-700 border-blue-200"
    };
    
    const statusIcons = {
      active: "✓",
      expired: "⚠",
      pending: "⏳",
      free: "○"
    };
    
    return (
      <Badge className={`${colorClasses[badge.color]} font-medium text-xs`}>
        {statusIcons[membershipInfo.status]} {badge.text}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="text-center py-8">
          <div className="animate-spin w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gray-600">Cargando usuarios...</p>
        </div>
      </div>
    );
  }

  const clientUsers = Array.isArray(users) ? users.filter((u: any) => u.rol === 'usuario') : [];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Gestión de Clientes</h1>
        <p className="text-gray-600">
          Administra y monitorea el estado de membresía de tus clientes
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clientUsers.map((userData: any) => (
          <Card key={userData.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-purple-100 text-purple-700 font-medium">
                      {userData.nombre?.substring(0, 2).toUpperCase() || 'US'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900">{userData.nombre}</h3>
                    <p className="text-sm text-gray-500">{userData.email}</p>
                  </div>
                </div>
                {getMembershipBadge(userData)}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Plan:</span>
                  <span className="font-medium capitalize">{userData.planMembresia}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Estado:</span>
                  <span className="font-medium capitalize">{userData.estadoPago}</span>
                </div>
                {userData.fechaExpiracionMembresia && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Expira:</span>
                    <span className="font-medium">
                      {new Date(userData.fechaExpiracionMembresia).toLocaleDateString('es-MX')}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {clientUsers.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No hay clientes registrados</h3>
          <p className="text-gray-500">Los clientes aparecerán aquí una vez que se registren.</p>
        </div>
      )}
    </div>
  );
}