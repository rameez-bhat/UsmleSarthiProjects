import { useState } from "react";
import Records from "../../components/Records";
import { useRecords } from "../../hooks/useRecords";
import { api } from "../../config/firebase";
export default function VideoGroups() { const records = useRecords("groups"); const [name, setName] = useState(""); const [saving, setSaving] = useState(false); return <><h1>Video groups</h1><section><form onSubmit={async (e) => { e.preventDefault(); setSaving(true); try {
    await api("createGroup", { name });
    setName("");
    await records.reload();
}
catch (e) {
    records.setError(String(e));
}
finally {
    setSaving(false);
} }}><input required maxLength={150} placeholder="Group name" value={name} onChange={e => setName(e.target.value)}/><button disabled={saving}>Create group</button></form><Records {...records}/></section></>; }
