import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

function isPublicPath(pathname: string) {
  return (
    pathname === '/' ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/pricing') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/terms') ||
    pathname === '/sitemap.xml' ||
    pathname === '/robots.txt' ||
    pathname.startsWith('/opengraph-image') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/auth/')
  )
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  try {
    let supabaseResponse = NextResponse.next({
      request,
    })

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      console.error('MIDDLEWARE ERROR: Missing Supabase Env Variables')
      if (!isPublicPath(pathname)) {
        const url = request.nextUrl.clone()
        url.pathname = '/register'
        url.searchParams.set('error', 'config_error')
        return NextResponse.redirect(url)
      }
      return supabaseResponse
    }

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            supabaseResponse = NextResponse.next({
              request,
            })
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError) {
      console.error('MIDDLEWARE SUPABASE ERROR:', userError.message)
    }

    if (!user && !isPublicPath(pathname)) {
      const url = request.nextUrl.clone()
      url.pathname = '/register'
      if (pathname !== '/dashboard') {
        url.searchParams.set('next', pathname + request.nextUrl.search)
      }
      return NextResponse.redirect(url)
    }

    return supabaseResponse
  } catch (error) {
    console.error('MIDDLEWARE FATAL ERROR:', error)
    if (!isPublicPath(pathname)) {
      const url = request.nextUrl.clone()
      url.pathname = '/register'
      url.searchParams.set('error', 'auth_error')
      return NextResponse.redirect(url)
    }
    return NextResponse.next({ request })
  }
}
