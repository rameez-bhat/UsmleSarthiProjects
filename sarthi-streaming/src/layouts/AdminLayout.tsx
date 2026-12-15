import { type Authorization, pagePermissions } from "../hooks/usePermissions";
import { useEffect, useState } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { signOut, type User } from "firebase/auth";
import { auth, api } from "../config/firebase";
const links = [
  ["Overview", ""],
  ["Videos", "videos"],
  ["Video groups", "groups"],
  ["Users", "users"],
  ["Access control", "access"],
  ["Settings", "settings"],
  ["Deletion history", "deletions"],
  ["Activity history", "activity"],
];
export default function AdminLayout({ user }: { user: User }) {
  const [authorization, setAuthorization] = useState<Authorization | null>(null);
  const location = useLocation();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setAllowed(null);
    setError("");
    api<Authorization>("authorize").then(
      (value) => {
        if (active) {
          setAuthorization(value);
          setAllowed(true);
        }
      },
      (e) => {
        if (!active) return;
        setError(
          e?.code === "functions/permission-denied"
            ? "Administrator access required 1."
            : "Unable to verify permissions: " + String(e),
        );
        setAllowed(false);
      },
    );
    return () => {
      active = false;
    };
  }, [user.uid]);
  if (allowed !== true)
    return (
      <main>
        {allowed === null ? "Checking permissions…" : error} <Link to="/">Video library</Link>
      </main>
    );
  const canPage = (path: string) =>
    (pagePermissions[path] || []).every((a) => authorization?.permissions.includes(a));
  return (
    <div className="shell">
      <aside className={open ? "open" : ""}>
        <h2>
          Sarthi <span>MatchFlix</span>
        </h2>
        <small>WORKSPACE</small>
        {links
          .filter(([, path]) => canPage(path))
          .map(([label, path]) => (
            <NavLink
              end={!path}
              key={path}
              to={`/admin${path ? `/${path}` : ""}`}
              onClick={() => setOpen(false)}
            >
              {label}
            </NavLink>
          ))}
        <Link to="/">Viewer library</Link>
        <button onClick={() => void signOut(auth)}>Sign out</button>
      </aside>
      <main>
        <header>
          <button className="mobile" onClick={() => setOpen(!open)} aria-expanded={open}>
            Menu
          </button>
          <small>ADMIN WORKSPACE</small>
          <span>{user.email}</span>
        </header>
        {canPage(location.pathname.split("/")[2] || "") ? (
          <Outlet context={authorization} />
        ) : (
          <p role="alert">You do not have permission to access this page.</p>
        )}
      </main>
    </div>
  );
}
