import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';

export function useEmailValidation() {
  const [emailStatus, setEmailStatus] = useState<{
    isChecking: boolean;
    isAvailable: boolean | null;
    error: string | null;
  }>({
    isChecking: false,
    isAvailable: null,
    error: null
  });

  const checkEmailMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await fetch('/api/check-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Error verificando email');
      }

      return response.json();
    },
    onMutate: () => {
      setEmailStatus(prev => ({ ...prev, isChecking: true, error: null }));
    },
    onSuccess: (data) => {
      setEmailStatus({
        isChecking: false,
        isAvailable: data.available,
        error: null
      });
    },
    onError: (error: Error) => {
      setEmailStatus({
        isChecking: false,
        isAvailable: null,
        error: error.message
      });
    }
  });

  const checkEmail = (email: string) => {
    if (!email || !email.includes('@') || email.length < 5) {
      setEmailStatus({
        isChecking: false,
        isAvailable: null,
        error: null
      });
      return;
    }

    // Prevenir múltiples llamadas para el mismo email
    if (checkEmailMutation.isPending) {
      return;
    }

    checkEmailMutation.mutate(email);
  };

  const resetEmailStatus = () => {
    setEmailStatus({
      isChecking: false,
      isAvailable: null,
      error: null
    });
  };

  return {
    emailStatus,
    checkEmail,
    resetEmailStatus
  };
}