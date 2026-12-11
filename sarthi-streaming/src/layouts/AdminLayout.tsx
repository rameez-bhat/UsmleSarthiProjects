import { useEffect, useState } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { signOut, type User } from "firebase/auth";
import { auth, api } from "../config/firebase";
const links = [["Overview", ""], ["Videos", "videos"], ["Video groups", "groups"], ["Users", "users"], ["Access control", "access"], ["Settings", "settings"]];
export default function AdminLayout({ user }: {
    user: User;
}) {
    const [allowed, setAllowed] = useState<boolean | null>(null);
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        setAllowed(null);
        setError("");
        api("authorize").then(
            () => { if (active) setAllowed(true); },
            (e) => {
                if (!active) return;
                setError(e?.code === "functions/permission-denied" ? "Administrator access required." : "Unable to verify permissions: " + String(e));
                setAllowed(false);
            },
        );
        return () => { active = false; };
    }, [user.uid]);
    if (allowed !== true)
        return <main>{allowed === null ? "Checking permissions…" : error} <Link to="/">Video library</Link></main>;
    return <div className="shell"><aside className={open ? "open" : ""}><h2>Sarthi <span>Streaming</span></h2><small>WORKSPACE</small>{links.map(([label, path]) => <NavLink end={!path} key={path} to={`/admin${path ? `/${path}` : ""}`} onClick={() => setOpen(false)}>{label}</NavLink>)}<Link to="/">Viewer library</Link><button onClick={() => void signOut(auth)}>Sign out</button></aside><main><header><button className="mobile" onClick={() => setOpen(!open)} aria-expanded={open}>Menu</button><small>ADMIN WORKSPACE</small><span>{user.email}</span></header><Outlet /></main></div>;
}
