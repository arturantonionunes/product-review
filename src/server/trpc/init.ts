import "server-only";
import { initTRPC, TRPCError } from "@trpc/server";
import { getCurrentAccount } from "@/server/auth";

export type Context = {
  getCurrentAccount: typeof getCurrentAccount;
};

// Route Handlers call `createCaller(createContext())`. The session is read
// lazily so public procedures never touch cookies.
export function createContext(): Context {
  return { getCurrentAccount };
}

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;
export const createCallerFactory = t.createCallerFactory;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  // The cookie alone is not enough: the account must still exist and be
  // active, otherwise a deactivated account keeps writing for the cookie's TTL.
  const account = await ctx.getCurrentAccount();
  if (!account) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Você precisa entrar na sua conta para continuar.",
    });
  }
  return next({ ctx: { ...ctx, accountId: account.id } });
});
