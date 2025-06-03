import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: any
): Promise<Response> {
  const config: RequestInit = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  };

  if (data) {
    config.body = JSON.stringify(data);
  }

  console.log(`Making ${method} request to ${url}`);

  try {
    const response = await fetch(url, config);

    console.log(`Response status: ${response.status}`);

    if (!response.ok) {
      if (response.status === 401) {
        console.log("Unauthorized - clearing user data");
        queryClient.setQueryData(["/api/user"], null);
      }

      const errorText = await response.text();
      console.error(`API Error: ${response.status} - ${errorText}`);
      throw new Error(errorText || `HTTP error! status: ${response.status}`);
    }

    return response;
  } catch (error) {
    console.error("API request failed:", error);
    throw error;
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const url = queryKey[0] as string;

    try {
      const res = await fetch(url, {
        credentials: "include",
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) {
        if (unauthorizedBehavior === "returnNull" && res.status === 401) {
          return null;
        }

        // Log error details
        console.error(`API Error: ${res.status} ${res.statusText} for ${url}`);

        // Try to get error message from response
        let errorMessage = `HTTP ${res.status}: ${res.statusText}`;
        try {
          const errorData = await res.json();
          if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch {
          // Ignore JSON parse errors
        }

        throw new Error(errorMessage);
      }

      const contentType = res.headers.get("content-type");
      if (contentType && contentType.indexOf("application/json") !== -1) {
        return await res.json();
      } else {
        // Handle non-JSON responses
        const text = await res.text();
        return text;
      }
    } catch (error) {
      console.error(`Network error for ${url}:`, error);
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        throw new Error('Error de conexión. Verifica tu conexión a internet.');
      }
      throw error;
    }
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      retry: (failureCount, error) => {
        // Reintentar solo para errores de red o 500
        if (error instanceof Error) {
          if (error.message === "Failed to fetch" || 
              error.message.includes("NetworkError") ||
              error.message.includes("500")) {
            return failureCount < 2;
          }
        }
        return false;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      onError: (error) => {
        console.error("Query error:", error);
      },
    },
    mutations: {
      retry: false,
      onError: (error) => {
        console.error("Mutation error:", error);
      },
    },
  },
});

// Manejar errores globales
queryClient.setMutationDefaults(['default'], {
  onError: (error) => {
    console.error('Global mutation error:', error);
  },
});