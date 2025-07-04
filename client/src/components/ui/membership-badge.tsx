import { useRealtimeMembershipStatus } from "@/hooks/useRealtimeMembershipStatus";
import { Badge } from "@/components/ui/badge";

interface MembershipBadgeProps {
  userId: number;
  compact?: boolean;
}

export function MembershipBadge({ userId, compact = false }: MembershipBadgeProps) {
  const membershipInfo = useRealtimeMembershipStatus(userId);

  if (membershipInfo.isLoading) {
    return (
      <div className="flex items-center space-x-2">
        <div className="w-3 h-3 bg-gray-300 rounded-full animate-pulse"></div>
        <span className="text-xs text-gray-500">Cargando...</span>
      </div>
    );
  }

  const { StatusIcon, statusText, statusColor, planText, daysText } = membershipInfo;

  if (compact) {
    return (
      <div className="flex items-center space-x-1">
        <StatusIcon className="w-3 h-3 text-current" />
        <span className={`text-xs font-medium ${statusColor}`}>
          {statusText}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-1">
      <div className="flex items-center space-x-2">
        <StatusIcon className={`w-4 h-4 ${statusColor}`} />
        <span className={`text-sm font-medium ${statusColor}`}>
          {statusText}
        </span>
      </div>
      {planText && (
        <Badge 
          variant="outline" 
          className={`text-xs px-2 py-1 ${
            statusColor.includes('green') ? 'bg-green-50 text-green-700 border-green-200' :
            statusColor.includes('orange') ? 'bg-orange-50 text-orange-700 border-orange-200' :
            statusColor.includes('red') ? 'bg-red-50 text-red-700 border-red-200' :
            'bg-gray-50 text-gray-700 border-gray-200'
          }`}
        >
          {planText}
        </Badge>
      )}
      {daysText && (
        <span className={`text-xs ${statusColor}`}>
          {daysText}
        </span>
      )}
    </div>
  );
}

export function MembershipStatusCard({ userId }: { userId: number }) {
  const membershipInfo = useRealtimeMembershipStatus(userId);

  if (membershipInfo.isLoading) {
    return (
      <div className="p-4 border rounded-lg bg-gray-50 animate-pulse">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
          <div className="flex-1">
            <div className="w-24 h-4 bg-gray-300 rounded mb-2"></div>
            <div className="w-16 h-3 bg-gray-300 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  const { StatusIcon, statusText, statusColor, statusBg, statusBorder, planText, daysText } = membershipInfo;

  return (
    <div className={`p-4 border rounded-lg ${statusBg} ${statusBorder}`}>
      <div className="flex items-center space-x-3">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
          statusColor.includes('green') ? 'bg-green-500' :
          statusColor.includes('orange') ? 'bg-orange-500' :
          statusColor.includes('red') ? 'bg-red-500' :
          'bg-gray-500'
        }`}>
          <StatusIcon className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className={`font-semibold ${statusColor}`}>
            {statusText}
          </h3>
          {planText && (
            <p className="text-sm text-gray-600 mt-1">{planText}</p>
          )}
          {daysText && (
            <p className={`text-xs mt-1 ${statusColor}`}>
              {daysText}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}