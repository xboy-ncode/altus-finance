import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const isInternalRedirect = next.startsWith('/') && !next.startsWith('//')
      const redirectTo = isInternalRedirect ? `${origin}${next}` : `${origin}/dashboard`
      return NextResponse.redirect(redirectTo)
    }
    console.error('[AUTH CALLBACK] exchangeCodeForSession failed:', error.message)
  }

  return NextResponse.redirect(`${origin}/register?error=auth_callback_failed`)
}
