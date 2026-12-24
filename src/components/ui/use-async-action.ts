"use client";

import { useState, useTransition } from "react";

/**
 * Shared transition state for list/manager mutations with error reporting
 * and inline two-step delete confirmation.
 */
export function useAsyncAction(fallbackError = "Terjadi kesalahan.") {
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const runAction = (fn: () => Promise<void>, opts?: { errorMessage?: string }) => {
    setError(null);
    startTransition(async () => {
      try {
        await fn();
        setConfirmDeleteId(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : (opts?.errorMessage ?? fallbackError)
        );
        setConfirmDeleteId(null);
      }
    });
  };

  return {
    error,
    setError,
    confirmDeleteId,
    setConfirmDeleteId,
    isPending,
    runAction,
  };
}
