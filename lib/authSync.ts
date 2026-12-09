import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { LocalStore } from '@/lib/storage';

/**
 * Ensures LocalStore active user matches any authenticated Supabase session
 * without clobbering an already-configured local profile.
 */
export async function syncSupabaseSessionToLocalStore(): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    return LocalStore.getCurrentUserEmail();
  }

  try {
    const supabase = createClient();
    if (!supabase) return LocalStore.getCurrentUserEmail();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user?.email) {
      const cleanEmail = user.email.toLowerCase().trim();
      if (LocalStore.getCurrentUserEmail() !== cleanEmail) {
        LocalStore.setCurrentUser(
          cleanEmail,
          user.user_metadata?.full_name || cleanEmail.split('@')[0],
          false
        );
      }
      return user.id;
    }
  } catch {}

  return null;
}
