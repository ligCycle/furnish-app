import { NextRequest, NextResponse } from 'next/server'
import { searchFurniture } from '@/lib/serpapi'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q') || 'modern furniture'
  const num = parseInt(searchParams.get('num') || '4')

  try {
    const result = await searchFurniture(q, { num })
    return NextResponse.json(result)
  } catch (e: any) {
    return NextResponse.json({ products: [], total: 0, error: e.message }, { status: 500 })
  }
}