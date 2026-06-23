import { internalMutation } from "./_generated/server";

export const clearAuthTables = internalMutation({
  args: {},
  handler: async (ctx) => {
    const tables = [
      "users",
      "authAccounts",
      "authSessions",
      "authRefreshTokens",
      "authVerificationCodes",
      "authVerifiers",
      "authRateLimits",
    ] as const;

    for (const table of tables) {
      const docs = await ctx.db.query(table).collect();
      await Promise.all(docs.map((doc) => ctx.db.delete(doc._id)));
    }

    return "Cleared all auth tables";
  },
});