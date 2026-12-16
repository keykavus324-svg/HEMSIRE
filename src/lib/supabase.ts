import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const isSupabaseConfigured = Boolean(url && key);
export const supabase = isSupabaseConfigured ? createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
export function isFacultyEmail(email: string) { return /^[^\s@]+@firat\.edu\.tr$/i.test(email.trim()); }
export async function sendFacultyOtp(email: string) {
  if (!isFacultyEmail(email)) throw new Error('Akademisyen girişi yalnızca @firat.edu.tr adresleri içindir.');
  if (!supabase) throw new Error('Supabase bağlantısı yapılandırılmamış. Geliştirme için örnek portal modunu kullanın.');
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } });
  if (error) throw error;
}
export async function verifyFacultyOtp(email: string, token: string) {
  if (!supabase) throw new Error('Supabase yapılandırması bulunamadı.');
  const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: 'email' });
  if (error) throw error;
  if (!isFacultyEmail(data.user?.email ?? '')) { await supabase.auth.signOut(); throw new Error('Bu oturum için akademik e-posta gereklidir.'); }
  return data.user;
}
