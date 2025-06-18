import { useState, useEffect } from 'react';
import { apiRequest } from '@/lib/queryClient';

interface TimezoneData {
  timezone: string;
  country: string;
  detected: boolean;
}

export function useTimezone() {
  const [timezoneData, setTimezoneData] = useState<TimezoneData | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);

  const detectTimezone = async () => {
    setIsDetecting(true);
    try {
      // Get user's timezone from browser
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      
      // Try to get more location info if geolocation is available
      let country = 'Unknown';
      
      if ('geolocation' in navigator) {
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              timeout: 5000,
              enableHighAccuracy: false
            });
          });
          
          // Use a simple mapping for common timezones to countries
          const timezoneToCountry: Record<string, string> = {
            'America/Mexico_City': 'México',
            'America/New_York': 'Estados Unidos',
            'America/Los_Angeles': 'Estados Unidos',
            'America/Chicago': 'Estados Unidos',
            'America/Denver': 'Estados Unidos',
            'America/Toronto': 'Canadá',
            'Europe/Madrid': 'España',
            'Europe/London': 'Reino Unido',
            'Europe/Paris': 'Francia',
            'America/Bogota': 'Colombia',
            'America/Lima': 'Perú',
            'America/Argentina/Buenos_Aires': 'Argentina',
            'America/Santiago': 'Chile'
          };
          
          country = timezoneToCountry[timezone] || timezone.split('/')[1]?.replace('_', ' ') || 'Unknown';
        } catch (geoError) {
          console.log('Geolocation not available, using timezone only');
        }
      }

      const data: TimezoneData = {
        timezone,
        country,
        detected: true
      };

      // Send to server to update user timezone
      await fetch('/api/user/timezone', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          timezone,
          pais: country
        })
      });

      setTimezoneData(data);
      return data;
    } catch (error) {
      console.error('Error detecting timezone:', error);
      // Fallback to browser timezone only
      const fallbackData: TimezoneData = {
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        country: 'Unknown',
        detected: false
      };
      setTimezoneData(fallbackData);
      return fallbackData;
    } finally {
      setIsDetecting(false);
    }
  };

  useEffect(() => {
    // Auto-detect timezone on component mount
    detectTimezone();
  }, []);

  return {
    timezoneData,
    isDetecting,
    detectTimezone
  };
}