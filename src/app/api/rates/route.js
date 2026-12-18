import { NextResponse } from 'next/server'
import { getExchangeRates } from '@/lib/rates'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const fiat = searchParams.get('fiat') || 'VES'
    const data = await getExchangeRates(fiat)

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    })
  } catch (error) {
    console.error('Error in rates API:', error)
    return NextResponse.json({ error: 'Failed to fetch rates' }, { status: 500 })
  }
}
