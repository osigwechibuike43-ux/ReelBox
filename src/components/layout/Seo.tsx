import { Helmet } from 'react-helmet-async'
import { useLocation } from 'react-router-dom'
import { APP_NAME, APP_TAGLINE, env } from '@/lib/config'

interface SeoProps {
  title?: string
  description?: string
  image?: string | null
  type?: 'website' | 'video.movie' | 'video.tv_show' | 'profile'
  noindex?: boolean
  jsonLd?: Record<string, unknown>
}

export function Seo({ title, description = APP_TAGLINE, image, type = 'website', noindex, jsonLd }: SeoProps) {
  const { pathname } = useLocation()
  const fullTitle = title ? `${title} · ${APP_NAME}` : `${APP_NAME} — Movies, TV & free films`
  const url = `${env.siteUrl}${pathname}`
  const desc = description.length > 160 ? `${description.slice(0, 157)}…` : description
  const img = image ?? `${env.siteUrl}/og-image.png`
  return (
    <Helmet prioritizeSeoTags>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}
      <meta property="og:site_name" content={APP_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={img} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={img} />
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  )
}
