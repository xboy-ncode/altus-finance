import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/**
 * Esta route maneja el intercambio del código PKCE del lado del servidor.
 * El cliente redirige aquí cuando detecta ?code= en /register,
 * y el server client puede acceder al code_verifier en las cookies.
 */
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'

  if (!code) {
    return NextResponse.redirect(`${origin}/register?error=no_code`)
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('[API EXCHANGE] exchangeCodeForSession failed:', error.message)
    return NextResponse.redirect(`${origin}/register?error=${encodeURIComponent(error.message)}`)
  }

  const isInternalRedirect = next.startsWith('/') && !next.startsWith('//')
  const safeNext = isInternalRedirect ? next : '/dashboard'
  return NextResponse.redirect(`${origin}${safeNext}`)
}
