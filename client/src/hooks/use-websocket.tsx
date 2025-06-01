import { useEffect, useRef, useState } from "react";
import { useAuth } from "./use-auth";

interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

export function useWebSocket(userId?: number) {
  const { user } = useAuth();
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const [userStatuses, setUserStatuses] = useState<Map<number, { online: boolean; lastSeen: Date }>>(new Map());
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const isConnectingRef = useRef(false);

  const disconnect = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    if (wsRef.current) {
      wsRef.current.close(1000, "Manual disconnect");
      wsRef.current = null;
    }
    
    setIsConnected(false);
    isConnectingRef.current = false;
  };

  const connect = () => {
    const currentUserId = userId || user?.id;
    if (!currentUserId || isConnectingRef.current) return;

    // Cerrar conexión existente antes de crear nueva
    if (wsRef.current) {
      disconnect();
    }

    isConnectingRef.current = true;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log("WebSocket connected");
        setIsConnected(true);
        isConnectingRef.current = false;
        reconnectAttempts.current = 0;

        // Authenticate with the server
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({
            type: "authenticate",
            userId: currentUserId
          }));
        }
      };

      wsRef.current.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log("WebSocket message received:", message);
          setLastMessage(message);
          
          // Handle user status changes
          if (message.type === "user_status_change") {
            setUserStatuses(prev => {
              const newMap = new Map(prev);
              newMap.set(message.userId, {
                online: message.online,
                lastSeen: new Date(message.lastSeen)
              });
              return newMap;
            });
          }
          
          // Handle new messages - trigger notifications or UI updates
          if (message.type === "new_message") {
            console.log("New message received via WebSocket:", message.mensaje);
            // You can add additional logic here to show notifications
            // or update UI elements immediately
          }
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      wsRef.current.onclose = (event) => {
        console.log("WebSocket disconnected", { code: event.code, reason: event.reason });
        setIsConnected(false);
        isConnectingRef.current = false;

        // Solo reconectar si no fue una desconexión manual
        if (event.code !== 1000 && reconnectAttempts.current < maxReconnectAttempts) {
          reconnectAttempts.current++;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log(`Attempting to reconnect (${reconnectAttempts.current}/${maxReconnectAttempts})`);
            connect();
          }, delay);
        }
      };

      wsRef.current.onerror = (error) => {
        console.error("WebSocket error:", error);
        isConnectingRef.current = false;
      };

    } catch (error) {
      console.error("Error creating WebSocket connection:", error);
      isConnectingRef.current = false;
    }
  };

  const sendMessage = (message: WebSocketMessage) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify(message));
        return true;
      } catch (error) {
        console.error("Error sending WebSocket message:", error);
        return false;
      }
    } else {
      console.warn("WebSocket is not connected, cannot send message");
      return false;
    }
  };

  useEffect(() => {
    const currentUserId = userId || user?.id;
    if (currentUserId) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [userId, user?.id]);

  return {
    isConnected,
    lastMessage,
    sendMessage,
    connect,
    disconnect,
    userStatuses
  };
}
