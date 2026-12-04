import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// ============================================================
// Proxy session handling
// Runs on EVERY request (including background prefetches), so it only
// does an optimistic, cookie-based check — no database queries on normal
// admin pages. The real authorization (active row in `admins`) happens in
// the server code via requireAdmin(), once per request.
// ============================================================
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refreshes the session if needed and verifies the JWT (locally when the
  // project uses asymmetric signing keys).
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub ?? null

  const path = request.nextUrl.pathname
  const isAdminLogin = path === '/admin/login'
  const isAdminRoute = path.startsWith('/admin')

  // Redirect while keeping any refreshed session cookies.
  const redirectTo = (pathname: string) => {
    const url = request.nextUrl.clone()
    url.pathname = pathname
    url.search = ''
    const response = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie))
    return response
  }

  if (isAdminRoute && !isAdminLogin && !userId) {
    return redirectTo('/admin/login')
  }

  // On the login page only: send active admins straight in, and sign out
  // anyone else (e.g. a deactivated user) so they get a clean login form
  // instead of bouncing between the login page and the dashboard.
  if (isAdminLogin && userId) {
    const { data: admin } = await supabase
      .from('admins')
      .select('id')
      .eq('id', userId)
      .eq('is_active', true)
      .maybeSingle()

    if (admin) return redirectTo('/admin')
    await supabase.auth.signOut()
  }

  return supabaseResponse
}
