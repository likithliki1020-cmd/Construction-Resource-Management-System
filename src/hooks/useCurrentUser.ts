import { useQuery } from "convex/react";
import { api } from "@/lib/convex-api";

export function useCurrentUser() {
  const user = useQuery(api.users.me);
  return {
    user,
    isLoading: user === undefined,
    isAuthenticated: user !== null && user !== undefined,
    role: user?.role,
  };
}
