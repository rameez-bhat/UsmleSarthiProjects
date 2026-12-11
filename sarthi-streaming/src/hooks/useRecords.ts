import { useCallback, useEffect, useState } from "react";
import { api } from "../config/firebase";
export type Item = {
    id: string;
    name?: string;
    title?: string;
    email?: string;
    userId?: string;
    groupId?: string;
    status?: string | number;
    description?: string;
    groupIds?: string[];
    published?: boolean;
    bunnyVideoId?: string;
    provider?: string;
};
export function useRecords(action: string) {
    const [items, setItems] = useState<Item[]>([]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(true);
    const reload = useCallback(async () => { setBusy(true); setError(""); try {
        setItems(await api<Item[]>(action));
    }
    catch (e) {
        setError(String(e));
    }
    finally {
        setBusy(false);
    } }, [action]);
    useEffect(() => { void reload(); }, [reload]);
    return { items, error, busy, reload, setError };
}
