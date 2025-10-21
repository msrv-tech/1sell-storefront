import { NextRequest, NextResponse } from 'next/server'

/**
 * Middleware для обработки аутентификации и авторизации
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Публичные маршруты, которые не требуют аутентификации
  const publicRoutes = [
    '/',
    '/catalog',
    '/product',
    '/account',
    '/api/auth',
    '/api/catalog',
    '/_next',
    '/favicon.ico',
    '/robots.txt',
    '/sitemap.xml'
  ]

  // Проверяем, является ли маршрут публичным
  const isPublicRoute = publicRoutes.some(route => {
    if (route === '/') return pathname === '/'
    if (route === '/catalog') return pathname.startsWith('/catalog')
    if (route === '/product') return pathname.startsWith('/product')
    if (route === '/account') return pathname.startsWith('/account')
    if (route === '/api/auth') return pathname.startsWith('/api/auth')
    if (route === '/api/catalog') return pathname.startsWith('/api/catalog')
    return pathname.startsWith(route)
  })

  // Если это публичный маршрут, пропускаем
  if (isPublicRoute) {
    return NextResponse.next()
  }

  // Для защищенных маршрутов проверяем аутентификацию
  const sessionToken = request.cookies.get('session_token')?.value

  // В реальном приложении здесь была бы проверка JWT токена
  // Для демо просто проверяем наличие токена
  if (!sessionToken && pathname.startsWith('/orders')) {
    // Редиректим на страницу входа
    const loginUrl = new URL('/account', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
