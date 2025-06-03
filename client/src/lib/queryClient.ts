import { QueryClient } from "@tanstack/react-query";

// Detectar automáticamente la URL base
const getBaseUrl = () => {
  if (typeof window !== 'undefined') {
    // En el cliente, usar la URL actual
    return window.location.origin;
  }
  return '';
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: any) => {
        // No reintentar errores de autenticación
        if (error?.status === 401 || error?.status === 403) {
          return false;
        }
        // Reintentar hasta 3 veces para otros errores
        return failureCount < 3;
      },
      staleTime: 5 * 60 * 1000, // 5 minutos
      refetchOnWindowFocus: false,
      // Configurar función de query por defecto
      queryFn: async ({ queryKey }) => {
        const baseUrl = getBaseUrl();
        console.log(`Making ${queryKey[0]} request to ${baseUrl}`);

        const url = queryKey[0] as string;
        const fullUrl = url.startsWith('http') ? url : `${baseUrl}${url}`;

        const response = await fetch(fullUrl, {
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          console.error(`API request failed:`, response.status, response.statusText);
          const errorData = { status: response.status, statusText: response.statusText };
          console.error('API request failed:', errorData);
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
      }
    },
    mutations: {
      retry: false,
    },
  },
});

// Función helper para hacer requests con manejo de errores
export async function apiRequest(endpoint: string, options: RequestInit = {}) {
  try {
    const baseUrl = getBaseUrl();
    const url = endpoint.startsWith('http') ? endpoint : `${baseUrl}${endpoint}`;

    const defaultOptions: RequestInit = {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    };

    const response = await fetch(url, { ...defaultOptions, ...options });

    if (!response.ok) {
      const errorData = { status: response.status, statusText: response.statusText };
      console.error('API request failed:', errorData);
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
}