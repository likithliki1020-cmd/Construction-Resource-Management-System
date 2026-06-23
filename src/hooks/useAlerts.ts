import { useQuery, useMutation } from "convex/react";
import { api } from "@/lib/convex-api";

export function useAlerts() {
  const alerts = useQuery(api.alerts.list, { isResolved: false });
  const unreadCount = useQuery(api.alerts.getUnreadCount);
  const markRead = useMutation(api.alerts.markRead);
  const resolve = useMutation(api.alerts.resolve);
  const markAllRead = useMutation(api.alerts.markAllRead);

  return {
    alerts,
    unreadCount: unreadCount ?? 0,
    markRead,
    resolve,
    markAllRead,
    isLoading: alerts === undefined,
  };
}
