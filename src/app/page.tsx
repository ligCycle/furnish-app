'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'

interface Product {
  id: string
  title: string
  price: string
  priceValue: number
  source: string
  link: string
  thumbnail: string
  rating?: number
  reviews?: number
  extensions?: string[]
  delivery?: string
}

export default function HomePage() {
  const [query, setQuery] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchLabel, setSearchLabel] = useState('สินค้าแนะนำ')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const spellTimer = useRef<NodeJS.Timeout>()

  const fetchProducts = useCallback(async (q: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q || 'modern furniture')}&num=4`)
      const data = await res.json()
      setProducts(data.products || [])
      setSearchLabel(q ? `ผลการค้นหา "${q}"` : 'สินค้าแนะนำ')
    } catch {
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchSpellCheck = useCallback(async (q: string) => {
    if (!q.trim() || q.length < 3) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }
    try {
      const res = await fetch(`/api/spellcheck?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      // แสดง suggestions เฉพาะตอนที่คำแรกไม่ตรงกับที่พิมพ์
      const filtered = data.suggestions.filter(
        (s: string) => s.toLowerCase() !== q.toLowerCase().trim()
      )
      setSuggestions(filtered.slice(0, 4))
      setShowSuggestions(filtered.length > 0)
    } catch {
      setSuggestions([])
    }
  }, [])

  // โหลดสินค้าแนะนำตอนเปิดหน้า
  useEffect(() => {
    fetchProducts('')
  }, [fetchProducts])

  // Debounce ค้นหาสินค้า
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts(query)
    }, 500)
    return () => clearTimeout(timer)
  }, [query, fetchProducts])

  // Debounce spell check
  useEffect(() => {
    clearTimeout(spellTimer.current)
    spellTimer.current = setTimeout(() => {
      fetchSpellCheck(query)
    }, 600)
    return () => clearTimeout(spellTimer.current)
  }, [query, fetchSpellCheck])

  const handleSelectSuggestion = (word: string) => {
    setQuery(word)
    setSuggestions([])
    setShowSuggestions(false)
    fetchProducts(word)
  }

  return (
    <div className="min-h-screen bg-[var(--cream)]">
      <section className="max-w-7xl mx-auto px-6 pt-16 pb-12">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h1 className="font-display text-5xl font-semibold text-[var(--charcoal)] mb-4 leading-tight">
            เลือกซื้อตามหมวดหมู่
          </h1>
          <p className="text-[var(--muted)] text-base">
            ค้นหาเฟอร์นิเจอร์ที่ลงตัวสำหรับทุกห้องในบ้านของคุณ
          </p>
        </div>

        <div className="max-w-2xl mx-auto mb-8">
          <div className="relative">
            <svg className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--muted)]" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              suppressHydrationWarning
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                if (!e.target.value) setShowSuggestions(false)
              }}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              placeholder="Search..."
              className="w-full pl-14 pr-6 py-4 rounded-2xl border-2 border-[var(--charcoal)] text-lg bg-white focus:outline-none focus:border-[var(--accent)] transition-colors"
            />
            {loading && (
              <div className="absolute right-5 top-1/2 -translate-y-1/2">
                <div className="w-5 h-5 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {/* Spell check suggestions dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-[var(--border)] rounded-2xl shadow-lg overflow-hidden z-50">
                <div className="px-4 py-2 border-b border-[var(--border)]">
                  <p className="text-xs text-[var(--muted)]">หมายถึง...</p>
                </div>
                {suggestions.map((word) => (
                  <button
                    key={word}
                    onMouseDown={() => handleSelectSuggestion(word)}
                    className="w-full text-left px-4 py-3 text-sm hover:bg-[var(--accent)]/5 hover:text-[var(--accent)] flex items-center gap-3 transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--muted)] shrink-0">
                      <path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                    </svg>
                    <span>{word}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl font-semibold text-[var(--charcoal)]">
            {searchLabel}
          </h2>
          {query && (
            <Link
              href={`/search?q=${encodeURIComponent(query)}`}
              className="bg-[var(--accent)] text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              ดูทั้งหมด
            </Link>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1,2,3,4].map((i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden border border-[var(--border)]">
                <div className="skeleton aspect-square" />
                <div className="p-4 space-y-2">
                  <div className="skeleton h-4 w-full rounded" />
                  <div className="skeleton h-4 w-2/3 rounded" />
                  <div className="skeleton h-5 w-1/3 rounded mt-3" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-3xl border border-[var(--border)]">
            <div className="text-5xl mb-4">🔍</div>
            <p className="text-[var(--muted)]">ไม่พบสินค้าสำหรับ &ldquo;{query}&rdquo;</p>
          </div>
        )}
      </section>
    </div>
  )
}