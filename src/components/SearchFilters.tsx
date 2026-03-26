'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface Props {
  minPrice?: number
  maxPrice?: number
  query: string
  category: string
  sort: string
}

export default function SearchFilters({ minPrice, maxPrice, query, category, sort }: Props) {
  const router = useRouter()
  const [max, setMax] = useState(maxPrice || 10000)

  const applyFilter = (newMax: number) => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (category && category !== 'all') params.set('category', category)
    if (sort) params.set('sort', sort)
    if (newMax < 10000) params.set('max', newMax.toString())
    router.push(`/search?${params.toString()}`)
  }

  return (
    <div>
      <p className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">ช่วงราคา</p>
      <div className="bg-white border border-[var(--border)] rounded-xl p-4">
        <input
          type="range"
          min={0}
          max={10000}
          step={100}
          value={max}
          onChange={(e) => setMax(Number(e.target.value))}
          onMouseUp={(e) => applyFilter(Number((e.target as HTMLInputElement).value))}
          className="w-full accent-[var(--accent)] cursor-pointer"
        />
        <div className="flex justify-between text-xs text-[var(--muted)] mt-2">
          <span>$0</span>
          <span className="font-semibold text-[var(--accent)]">
            {max >= 10000 ? 'ไม่จำกัด' : `$${max.toLocaleString()}`}
          </span>
          <span>ไม่จำกัด</span>
        </div>
      </div>
    </div>
  )
}