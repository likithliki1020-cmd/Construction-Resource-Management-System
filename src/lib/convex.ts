import { ConvexReactClient } from "convex/react";
import { ConvexAuthNextjsServerProvider } from "@convex-dev/auth/nextjs/server";

export const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
