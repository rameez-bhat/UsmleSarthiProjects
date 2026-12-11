import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Records from "../../components/Records";
import { useRecords } from "../../hooks/useRecords";
import { api } from "../../config/firebase";
export default function AccessControl() { const [params] = useSearchParams(); const [uid, setUid] = useState(params.get("uid") || ""); const [selected, setSelected] = useState<string[]>([]); const [saving, setSaving] = useState(false); const grants = useRecords("grants"); const groups = useRecords("groups"); async function mutate(action: string, payload: Record<string, unknown>) { setSaving(true); try {
    await api(action, payload);
    await grants.reload();
}
catch (e) {
    grants.setError(String(e));
}
finally {
    setSaving(false);
} } return <><h1>Access control</h1><section><form onSubmit={e => { e.preventDefault(); void mutate("grant", { userId: uid, groupIds: selected }); }}><input required value={uid} onChange={e => setUid(e.target.value)} placeholder="Firebase user UID"/><fieldset><legend>Video groups</legend>{groups.items.map(g => <label key={g.id}><input type="checkbox" checked={selected.includes(g.id)} onChange={e => setSelected(old => e.target.checked ? [...old, g.id] : old.filter(id => id !== g.id))}/>{g.name}</label>)}</fieldset>{groups.error && <p role="alert">{groups.error}</p>}<button disabled={saving || !selected.length}>Grant access</button></form><Records {...grants} action={i => <button disabled={saving || i.status === "revoked"} onClick={() => { if (confirm("Revoke this access grant?"))
    void mutate("revoke", { id: i.id }); }}>Revoke</button>}/></section></>; }
