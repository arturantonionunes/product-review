import "server-only";
import { getSession } from "@/server/session";
import { getSupabase } from "@/server/supabase";

export type CurrentAccount = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
};

// Data Access Layer entry point for "who is signed in". Returns null when there
// is no valid session or the account no longer exists / is inactive.
// Reads cookies, so callers that render must sit inside a <Suspense> boundary.
export async function getCurrentAccount(): Promise<CurrentAccount | null> {
  const { accountId } = await getSession();
  if (!accountId) {
    return null;
  }

  const { data, error } = await getSupabase()
    .from("accounts")
    .select("id, first_name, last_name, email, active")
    .eq("id", accountId)
    .maybeSingle();
  if (error) {
    throw new Error(error.message);
  }
  if (!data || !data.active) {
    return null;
  }

  return {
    id: data.id,
    firstName: data.first_name,
    lastName: data.last_name,
    email: data.email,
  };
}
