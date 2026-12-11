import { useState } from "react";
import { Link } from "react-router-dom";
import Records from "../../components/Records";
import { useRecords } from "../../hooks/useRecords";
export default function Users() { const records = useRecords("users"); const [search, setSearch] = useState(""); return <><h1>Existing users</h1><section><input placeholder="Filter loaded users" value={search} onChange={e => setSearch(e.target.value)}/><p>Showing up to 100 existing records.</p><Records {...records} items={records.items.filter(i => `${i.name} ${i.email} ${i.id}`.toLowerCase().includes(search.toLowerCase()))} action={i => <Link to={`/admin/access?uid=${encodeURIComponent(i.id)}`}>Assign access</Link>}/></section></>; }
