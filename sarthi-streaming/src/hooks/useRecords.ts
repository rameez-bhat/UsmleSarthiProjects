import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "../config/firebase";

export type Item = {
  id: string;

  uid?: string;

  name?: string;

  displayName?: string;

  title?: string;

  email?: string;

  role?: string;

  Role?: string;

  studentUniqueId?: number | null;

  StudentUniqueId?: number;

  phoneNumber?: string;

  emailVerified?: boolean;

  WhatsappCountry?: string | null;

  WhatsappNumber?: string;

  createdAt?: unknown;

  updatedAt?: unknown;

  userId?: string;

  groupId?: string;

  videoId?: string;

  visibility?: "public" | "restricted";

  status?: string | number;

  description?: string;

  groupIds?: string[];

  published?: boolean;

  bunnyVideoId?: string;

  provider?: string;

  [key: string]: unknown;
};

export function useRecords(action: string, search: string = "", enabled = true) {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);

  const requestId = useRef(0);

  const reload = useCallback(async () => {
    const currentRequest = ++requestId.current;
    if (!enabled) {
      setItems([]);
      setBusy(false);
      setError("");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const result = await api<Item[]>(action, {
        search: search.trim(),
      });

      if (currentRequest === requestId.current) {
        setItems(result);
      }
    } catch (e) {
      if (currentRequest === requestId.current) {
        setError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      if (currentRequest === requestId.current) {
        setBusy(false);
      }
    }
  }, [action, search, enabled]);

  useEffect(() => {
    void reload();

    return () => {
      requestId.current++;
    };
  }, [reload]);

  return {
    items,
    error,
    busy,
    reload,
    setError,
  };
}
