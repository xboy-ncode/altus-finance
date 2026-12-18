export interface ExchangeRatesResult {
  bcv: number | null
  binance: number | null
  timestamp: string
  cached: boolean
}

interface CacheEntry {
  data: Omit<ExchangeRatesResult, 'cached'>
  expiresAt: number
}

const CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutos
const FETCH_TIMEOUT_MS = 5000

const globalForRates = globalThis as unknown as {
  ratesCache?: Map<string, CacheEntry>
}

const ratesCache = globalForRates.ratesCache ?? new Map<string, CacheEntry>()
if (process.env.NODE_ENV !== 'production') {
  globalForRates.ratesCache = ratesCache
}

function sanitizeFiat(fiat?: string | null): string {
  const normalized = (fiat || 'VES').trim().toUpperCase()
  return /^[A-Z]{3,5}$/.test(normalized) ? normalized : 'VES'
}

async function fetchBcvRate(): Promise<number | null> {
  const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', {
    cache: 'no-store',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!res.ok) return null
  const json = await res.json()
  const rate = Number(json?.promedio)
  return Number.isFinite(rate) && rate > 0 ? rate : null
}

async function fetchBinanceRate(fiat: string): Promise<number | null> {
  const res = await fetch('https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fiat,
      page: 1,
      rows: 10,
      tradeType: 'BUY',
      asset: 'USDT',
      countries: [],
      proMerchantAds: false,
      shieldMerchantAds: false,
      publisherType: null,
      payTypes: [],
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!res.ok) return null
  const json = await res.json()
  const ads = json?.data
  if (!Array.isArray(ads) || ads.length === 0) return null

  const prices = ads
    .map((ad: { adv?: { price?: string } }) => parseFloat(ad?.adv?.price ?? ''))
    .filter((p: number) => Number.isFinite(p) && p > 0)

  if (prices.length === 0) return null
  return prices.reduce((acc: number, p: number) => acc + p, 0) / prices.length
}

export async function getExchangeRates(fiatInput = 'VES'): Promise<ExchangeRatesResult> {
  const fiat = sanitizeFiat(fiatInput)
  const now = Date.now()
  const cachedEntry = ratesCache.get(fiat)

  if (cachedEntry && cachedEntry.expiresAt > now) {
    return { ...cachedEntry.data, cached: true }
  }

  const [bcvRes, binanceRes] = await Promise.allSettled([
    fiat === 'VES' ? fetchBcvRate() : Promise.resolve(null),
    fetchBinanceRate(fiat),
  ])

  const bcv =
    bcvRes.status === 'fulfilled' && bcvRes.value !== null
      ? bcvRes.value
      : (cachedEntry?.data.bcv ?? null)

  const binance =
    binanceRes.status === 'fulfilled' && binanceRes.value !== null
      ? binanceRes.value
      : (cachedEntry?.data.binance ?? null)

  // If both live requests failed and we have stale data, serve stale briefly
  if (
    (bcvRes.status === 'rejected' || bcvRes.value === null) &&
    (binanceRes.status === 'rejected' || binanceRes.value === null) &&
    cachedEntry
  ) {
    return { ...cachedEntry.data, cached: true }
  }

  const freshData = {
    bcv,
    binance,
    timestamp: new Date().toISOString(),
  }

  if (bcv !== null || binance !== null) {
    ratesCache.set(fiat, {
      data: freshData,
      expiresAt: now + CACHE_TTL_MS,
    })
  }

  return { ...freshData, cached: false }
}

