import { useQuery } from "convex/react";
import { api } from "@/lib/convex-api";
import { Id } from "@/lib/convex-api";

export function useInventory(filters?: {
  categoryId?: Id<"materialCategories">;
  stockFilter?: "all" | "low" | "critical" | "normal";
  search?: string;
}) {
  const materials = useQuery(api.inventory.list, filters ?? {});
  const stats = useQuery(api.inventory.getStats);
  const categories = useQuery(api.inventory.listCategories);

  return {
    materials,
    stats,
    categories,
    isLoading: materials === undefined,
  };
}
