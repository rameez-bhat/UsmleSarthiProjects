import { usePermissions, pagePermissions } from "../../hooks/usePermissions";
import { Link } from "react-router-dom";
export default function Dashboard() {
  const can = usePermissions();
  return (
    <>
      <h1>Overview</h1>
      <p>Manage your video content and viewer access.</p>
      <div className="tiles">
        {[
          ["Video library", "videos"],
          ["Video groups", "groups"],
          ["Existing users", "users"],
          ["Access grants", "access"],
        ]
          .filter(([, path]) => (pagePermissions[path] || []).every(can))
          .map(([name, path]) => (
            <Link className="tile" key={path} to={path}>
              <h2>{name}</h2>
              <p>Manage →</p>
            </Link>
          ))}
      </div>
    </>
  );
}
