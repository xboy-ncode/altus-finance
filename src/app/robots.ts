import type { MetadataRoute } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://altus-finance.vercel.app';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/pricing', '/privacy', '/terms'],
      disallow: [
        '/dashboard',
        '/accounts',
        '/transactions',
        '/reports',
        '/budgets',
        '/settings',
        '/shared-planner',
        '/travel',
        '/wishlists',
        '/assistant',
        '/support',
        '/feedback',
        '/api/',
        '/auth/',
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
