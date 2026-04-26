import { searchFurniture, CATEGORIES, ShoppingProduct } from '@/lib/serpapi'
import { rerank } from '@/lib/rerank'
import ProductCard from '@/components/ProductCard'
import SearchFilters from '@/components/SearchFilters'
import Link from 'next/link'

interface Props {
  searchParams: Promise<{
    q?: string
    category?: string
    sort?: string
    min?: string
    max?: string
    page?: string
    view?: string
  }>
}

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams

  const query = sp.q || sp.category || 'furniture'
  const sort = (sp.sort || 'relevance') as any
  const page = parseInt(sp.page || '1')
  const view = (sp.view || 'grid') as 'grid' | 'list'
  const minPrice = sp.min ? parseInt(sp.min) : undefined
  const maxPrice = sp.max ? parseInt(sp.max) : undefined
  const activeCategory = sp.category || 'all'
  const num = 8
  const start = (page - 1) * num

  let result = { products: [] as ShoppingProduct[], total: 0, query }
  let error = ''

  try {
    result = await searchFurniture(query, { num, start, sortBy: sort, minPrice, maxPrice })

    // Re-rank เฉพาะตอน sort = relevance พร้อมส่ง query เพื่อตรวจวัสดุ
    if (sort === 'relevance') {
      result.products = rerank(result.products, query)
    }
  } catch (e) {
    error = 'ไม่สามารถโหลดสินค้าได้ กรุณาตรวจสอบ SERPAPI_KEY ใน .env.local'
  }

  const totalPages = Math.ceil(result.total / num) || 1

  const buildHref = (overrides: Record<string, string>) => {
    const merged = { ...sp, ...overrides }
    const params = new URLSearchParams(
      Object.entries(merged).filter(([_, v]) => v !== undefined) as [string, string][]
    )
    return `/search?${params.toString()}`
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex gap-8">
        <aside className="w-56 shrink-0">
          <div className="sticky top-20">
            <form className="mb-6">
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                <input
                  name="q"
                  suppressHydrationWarning
                  defaultValue={sp.q}
                  placeholder="Search collections..."
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-[var(--border)] rounded-xl bg-white focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </form>

            <div className="mb-6">
              <p className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">Collections</p>
              <div className="space-y-1">
                {CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat.id
                  const href = cat.id === 'all'
                    ? `/search?q=furniture`
                    : `/search?q=${encodeURIComponent(cat.query)}&category=${cat.id}`
                  return (
                    <Link key={cat.id} href={href}
                      className={`flex items-center px-3 py-2 rounded-lg text-sm transition-all ${
                        isActive ? 'bg-[var(--accent)]/10 text-[var(--accent)] font-medium' : 'text-[var(--charcoal)] hover:bg-gray-100'
                      }`}>
                      {cat.label}
                    </Link>
                  )
                })}
              </div>
            </div>

            <SearchFilters minPrice={minPrice} maxPrice={maxPrice} query={query} category={activeCategory} sort={sort} />
          </div>
        </aside>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-[var(--muted)]">
              <span className="font-semibold text-[var(--charcoal)]">{result.total.toLocaleString()}</span> พบผลลัพธ์
              {sp.q && <span> สำหรับ &ldquo;{sp.q}&rdquo;</span>}
            </p>
            <div className="flex items-center gap-3">
              <div className="flex border border-[var(--border)] rounded-lg overflow-hidden">
                {(['grid', 'list'] as const).map((v) => (
                  <Link key={v} href={buildHref({ view: v })}
                    className={`p-2 ${view === v ? 'bg-[var(--charcoal)] text-white' : 'bg-white text-[var(--muted)] hover:bg-gray-50'}`}>
                    {v === 'grid' ? (
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                        <rect x="0" y="0" width="7" height="7" rx="1"/><rect x="9" y="0" width="7" height="7" rx="1"/>
                        <rect x="0" y="9" width="7" height="7" rx="1"/><rect x="9" y="9" width="7" height="7" rx="1"/>
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                        <rect x="0" y="1" width="16" height="3" rx="1"/><rect x="0" y="7" width="16" height="3" rx="1"/>
                        <rect x="0" y="13" width="16" height="3" rx="1"/>
                      </svg>
                    )}
                  </Link>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-[var(--muted)]">Sort by:</span>
                {(['relevance', 'price_low', 'price_high'] as const).map((s) => (
                  <Link key={s} href={buildHref({ sort: s })}
                    className={`text-sm px-3 py-1.5 rounded-lg border ${
                      sort === s ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent)]/5' : 'border-[var(--border)] text-[var(--muted)] hover:border-gray-300'
                    }`}>
                    {s === 'relevance' ? 'Relevance' : s === 'price_low' ? 'Price ↑' : 'Price ↓'}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm mb-6">
              ⚠️ {error}
            </div>
          )}

          {result.products.length > 0 ? (
            <div className={view === 'grid' ? 'grid grid-cols-2 md:grid-cols-4 gap-4' : 'flex flex-col gap-3'}>
              {result.products.map((product) => (
                <ProductCard key={product.id} product={product} view={view} />
              ))}
            </div>
          ) : !error && (
            <div className="text-center py-20">
              <div className="text-5xl mb-4">🔍</div>
              <p className="text-[var(--muted)]">ไม่พบสินค้าที่ค้นหา</p>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-10">
              {page > 1 && (
                <Link href={buildHref({ page: String(page - 1) })}
                  className="w-9 h-9 flex items-center justify-center rounded-full border border-[var(--border)] hover:border-[var(--accent)] text-[var(--muted)]">‹</Link>
              )}
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
                <Link key={p} href={buildHref({ page: String(p) })}
                  className={`w-9 h-9 flex items-center justify-center rounded-full text-sm font-medium transition-all ${
                    p === page ? 'bg-[var(--accent)] text-white' : 'border border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)]'
                  }`}>
                  {p}
                </Link>
              ))}
              {totalPages > 5 && <span className="text-[var(--muted)]">...</span>}
              {totalPages > 5 && (
                <Link href={buildHref({ page: String(totalPages) })}
                  className="w-9 h-9 flex items-center justify-center rounded-full border border-[var(--border)] text-sm text-[var(--muted)] hover:border-[var(--accent)]">
                  {totalPages}
                </Link>
              )}
              {page < totalPages && (
                <Link href={buildHref({ page: String(page + 1) })}
                  className="w-9 h-9 flex items-center justify-center rounded-full border border-[var(--border)] hover:border-[var(--accent)] text-[var(--muted)]">›</Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}