import Image from 'next/image'
import Link from 'next/link'
import { searchFurniture } from '@/lib/serpapi'
import ProductCard from '@/components/ProductCard'
import AddToCartButton from '@/components/AddToCartButton'

interface Props {
  params: Promise<{ id: string }>
  searchParams: Promise<{ q?: string }>
}

function StarRating({ rating, reviews }: { rating: number; reviews?: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex">
        {[1,2,3,4,5].map((s) => (
          <span key={s} className={s <= Math.round(rating) ? 'star-filled' : 'star-empty'} style={{fontSize:16}}>★</span>
        ))}
      </div>
      <span className="text-sm text-[var(--muted)]">{rating.toFixed(1)} {reviews && `(${reviews.toLocaleString()} reviews)`}</span>
    </div>
  )
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { id } = await params
  const { q } = await searchParams
  const query = q || 'furniture'

  let product: any = null
  let related: any[] = []
  let error = ''

  try {
    const results = await searchFurniture(query, { num: 8 })
    product = results.products.find(p => p.id === id) || results.products[0]
    related = results.products.filter(p => p.id !== product?.id).slice(0, 4)
  } catch {
    error = 'ไม่สามารถโหลดข้อมูลสินค้าได้'
  }

  if (!product && !error) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 text-center">
        <div className="text-5xl mb-4">😕</div>
        <h2 className="font-display text-2xl font-semibold mb-4">ไม่พบสินค้านี้</h2>
        <Link href="/search?q=furniture" className="bg-[var(--accent)] text-white px-6 py-3 rounded-full text-sm font-medium">
          ดูสินค้าอื่น
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-[var(--muted)] mb-8">
        <Link href="/" className="hover:text-[var(--charcoal)]">Home</Link>
        <span>›</span>
        <Link href="/search?q=furniture" className="hover:text-[var(--charcoal)]">Furniture</Link>
        <span>›</span>
        <span className="text-[var(--charcoal)] truncate max-w-xs">{product?.title}</span>
      </nav>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm mb-6">⚠️ {error}</div>
      )}

      {product && (
        <>
          <div className="grid md:grid-cols-2 gap-12 mb-16">
            {/* Images */}
            <div>
              <div className="relative aspect-square rounded-3xl overflow-hidden bg-white border border-[var(--border)] mb-4">
                <Image
                  src={product.thumbnail}
                  alt={product.title}
                  fill
                  className="object-contain p-10"
                  unoptimized
                  priority
                />
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[0,1,2,3].map((i) => (
                  <div key={i} className={`aspect-square rounded-xl overflow-hidden bg-white border-2 cursor-pointer ${i === 0 ? 'border-[var(--charcoal)]' : 'border-[var(--border)] opacity-60'}`}>
                    <div className="relative w-full h-full">
                      <Image src={product.thumbnail} alt="" fill className="object-contain p-2" unoptimized />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Info */}
            <div>
              <h1 className="font-display text-3xl font-semibold text-[var(--charcoal)] mb-3 leading-tight">
                {product.title}
              </h1>

              {product.rating && (
                <div className="mb-4">
                  <StarRating rating={product.rating} reviews={product.reviews} />
                </div>
              )}

              <div className="text-3xl font-bold text-[var(--charcoal)] mb-6">{product.price}</div>

              {product.source && (
                <div className="flex items-center gap-2 mb-6 p-3 bg-blue-50 rounded-xl">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
                  </svg>
                  <span className="text-sm text-[var(--charcoal)]">ขายโดย <strong>{product.source}</strong></span>
                  {product.delivery && <span className="text-xs text-green-600 ml-auto">{product.delivery}</span>}
                </div>
              )}

              {product.extensions?.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-medium text-[var(--charcoal)] mb-3">คุณสมบัติ</h3>
                  <ul className="space-y-2">
                    {product.extensions.map((ext: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-[var(--muted)]">
                        <span className="text-[var(--accent)] mt-0.5">✓</span>
                        {ext}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-col gap-3 mt-8">
                <AddToCartButton product={product} />
                <a
                  href={product.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl border-2 border-[var(--charcoal)] text-[var(--charcoal)] font-semibold hover:bg-[var(--charcoal)] hover:text-white transition-all"
                >
                  ดูในเว็บไซต์ต้นทาง
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                    <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Specs */}
          <div className="mb-16">
            <div className="border-b border-[var(--border)] mb-8">
              <div className="flex gap-8">
                {['ข้อมูลจำเพาะของสินค้า', 'รีวิว', 'ข้อมูลการจัดส่ง'].map((tab, i) => (
                  <button key={tab} className={`pb-3 text-sm font-medium border-b-2 ${
                    i === 0 ? 'border-[var(--charcoal)] text-[var(--charcoal)]' : 'border-transparent text-[var(--muted)]'
                  }`}>{tab}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { label: 'ราคา', value: product.price },
                { label: 'แหล่งขาย', value: product.source || 'N/A' },
                { label: 'คะแนน', value: product.rating ? `${product.rating}/5` : 'N/A' },
                { label: 'รีวิว', value: product.reviews ? `${product.reviews.toLocaleString()} รีวิว` : 'N/A' },
                { label: 'การจัดส่ง', value: product.delivery || 'ตรวจสอบที่เว็บ' },
                { label: 'ประเทศ', value: 'ตรวจสอบที่เว็บ' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-white rounded-xl p-4 border border-[var(--border)]">
                  <p className="text-xs text-[var(--muted)] mb-1">{label}</p>
                  <p className="font-medium text-[var(--charcoal)] text-sm">{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Related */}
          {related.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-2xl font-semibold text-[var(--charcoal)]">สินค้าที่คล้ายกัน</h2>
                <Link href={`/search?q=${encodeURIComponent(query)}`} className="text-sm text-[var(--accent)] font-medium hover:underline">View All</Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {related.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </div>
          )}
        </>
      )}

      {/* Footer */}
      <footer className="mt-20 pt-12 border-t border-[var(--border)]">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
          <div>
            <div className="font-display text-xl font-bold text-[var(--charcoal)] mb-3">FURNISH</div>
            <p className="text-sm text-[var(--muted)] leading-relaxed">Premium furniture for modern living spaces.</p>
          </div>
          {[
            { title: 'Shop', links: ['Living Room','Bedroom','Dining Room','Office','Outdoor'] },
            { title: 'Support', links: ['Contact Us','FAQs','Shipping Info','Returns','Warranty'] },
          ].map(({ title, links }) => (
            <div key={title}>
              <p className="font-semibold text-[var(--charcoal)] mb-3 text-sm">{title}</p>
              <ul className="space-y-2">
                {links.map(l => <li key={l}><a href="#" className="text-sm text-[var(--muted)] hover:text-[var(--charcoal)]">{l}</a></li>)}
              </ul>
            </div>
          ))}
          <div>
            <p className="font-semibold text-[var(--charcoal)] mb-3 text-sm">Newsletter</p>
            <div className="flex mt-3">
              <input type="email" placeholder="Your email" className="flex-1 px-3 py-2 text-sm border border-[var(--border)] rounded-l-lg focus:outline-none"/>
              <button className="px-3 py-2 bg-[var(--charcoal)] text-white rounded-r-lg">→</button>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between py-6 border-t border-[var(--border)] text-xs text-[var(--muted)]">
          <span>© 2024 FURNISH. All rights reserved.</span>
          <div className="flex gap-4">
            {['Privacy Policy','Terms of Service','Cookie Policy'].map(t => <a key={t} href="#" className="hover:text-[var(--charcoal)]">{t}</a>)}
          </div>
        </div>
      </footer>
    </div>
  )
}
