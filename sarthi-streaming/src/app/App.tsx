import { useEffect, useState, lazy, Suspense } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { auth } from "../config/firebase";
import AdminLayout from "../layouts/AdminLayout";
const Permissions = lazy(() => import("../pages/admin/Permissions"));
const History = lazy(() => import("../pages/admin/History"));
const ViewAs = lazy(() => import("../pages/admin/ViewAs"));
const Login = lazy(() => import("../pages/auth/Login"));
const Dashboard = lazy(() => import("../pages/admin/Dashboard"));
const Videos = lazy(() => import("../pages/admin/Videos"));
const VideoGroups = lazy(() => import("../pages/admin/VideoGroups"));
const Users = lazy(() => import("../pages/admin/Users"));
const AccessControl = lazy(() => import("../pages/admin/AccessControl"));
const Library = lazy(() => import("../pages/viewer/Library"));
const Settings = lazy(() => import("../pages/admin/Settings"));
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(
    () =>
      onAuthStateChanged(auth, (value) => {
        setUser(value);
        setReady(true);
      }),
    [],
  );
  if (!ready) return <main>Loading session…</main>;
  return (
    <BrowserRouter>
      <Suspense fallback={<main>Loading page…</main>}>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
          <Route path="/" element={user ? <Library /> : <Navigate to="/login" replace />} />
          <Route
            path="/admin/view-as/:uid"
            element={user ? <ViewAs key={user.uid} /> : <Navigate to="/login" replace />}
          />
          <Route
            path="/admin"
            element={user ? <AdminLayout user={user} /> : <Navigate to="/login" replace />}
          >
            <Route index element={<Dashboard />} />
            <Route path="videos" element={<Videos />} />
            <Route path="groups" element={<VideoGroups />} />
            <Route path="users" element={<Users />} />
            <Route path="access" element={<AccessControl />} />
            <Route path="permissions/:uid" element={<Permissions />} />
            <Route path="deletions" element={<History />} />
            <Route path="activity" element={<History activity />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
