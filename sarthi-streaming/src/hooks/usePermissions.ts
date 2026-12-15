import { useOutletContext } from "react-router-dom";
export type Authorization = { role: string; permissions: string[] };
export function usePermissions() {
  const auth = useOutletContext<Authorization>();
  return (action: string) => auth?.permissions.includes(action) ?? false;
}
export const pagePermissions: Record<string, string[]> = {
  videos: ["videos"],
  groups: ["groups"],
  users: ["users"],
  access: ["users", "groups", "videos", "grants"],
  settings: ["providerSettings"],
  permissions: ["managePermissions"],
  deletions: ["deletionHistory"],
  activity: ["activityHistory"],
};
