import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const word = searchParams.get('q') || ''

  if (!word.trim()) return NextResponse.json({ suggestions: [] })

  try {
    const res = await fetch(
      `https://api.datamuse.com/words?sp=${encodeURIComponent(word)}&max=5`
    )
    const data = await res.json()
    const suggestions = data.map((item: { word: string }) => item.word)
    return NextResponse.json({ suggestions })
  } catch {
    return NextResponse.json({ suggestions: [] })
  }
}