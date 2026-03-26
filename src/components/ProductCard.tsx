
'use client'   // ← เพิ่มบรรทัดนี้
import Link from 'next/link'
import Image from 'next/image'
import { ShoppingProduct } from '@/lib/serpapi'

interface Props {
  product: ShoppingProduct
  view?: 'grid' | 'list'
}

function StarRating({ rating, reviews }: { rating?: number; reviews?: number }) {
  const stars = Math.round(rating || 0)
  return (
    <div className="flex items-center gap-1">
      <div className="flex">
        {[1, 2, 3, 4, 5].map((s) => (
          <span key={s} className={s <= stars ? 'star-filled' : 'star-empty'} style={{ fontSize: 11 }}>★</span>
        ))}
      </div>
      {reviews && <span className="text-xs text-[var(--muted)]">({reviews})</span>}
    </div>
  )
}

export default function ProductCard({ product, view = 'grid' }: Props) {
  const params = new URLSearchParams({ id: product.id, q: product.title })
  const href = `/product/${product.id}?${params.toString()}`

  if (view === 'list') {
    return (
      <Link href={href} className="product-card flex gap-4 bg-white rounded-2xl p-4 border border-[var(--border)] hover:border-[var(--accent)]/30">
        <div className="relative w-32 h-32 rounded-xl overflow-hidden bg-gray-50 shrink-0">
          <Image src={product.thumbnail} alt={product.title} fill className="object-contain p-2" unoptimized />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-[var(--muted)] mb-1">{product.source}</p>
          <h3 className="font-medium text-[var(--charcoal)] text-sm leading-snug line-clamp-2 mb-2">{product.title}</h3>
          {product.rating && <StarRating rating={product.rating} reviews={product.reviews} />}
          {product.extensions?.slice(0, 2).map((ext, i) => (
            <p key={i} className="text-xs text-[var(--muted)] mt-1 truncate">{ext}</p>
          ))}
          <p className="font-semibold text-[var(--accent)] mt-2">{product.price}</p>
          {product.delivery && <p className="text-xs text-green-600 mt-0.5">{product.delivery}</p>}
        </div>
      </Link>
    )
  }

  return (
    <Link href={href} className="product-card bg-white rounded-2xl overflow-hidden border border-[var(--border)] hover:border-[var(--accent)]/30 group">
      {/* Image */}
      <div className="relative aspect-square bg-gray-50 overflow-hidden">
        <Image
          src={product.thumbnail}
          alt={product.title}
          fill
          className="object-contain p-4 group-hover:scale-105 transition-transform duration-300"
          unoptimized
        />
        <button
          onClick={(e) => e.preventDefault()}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
        {product.source && (
          <div className="absolute bottom-2 left-2">
            <span className="text-xs bg-white/80 backdrop-blur-sm px-2 py-0.5 rounded-full text-[var(--muted)]">
              {product.source}
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-medium text-[var(--charcoal)] text-sm leading-snug line-clamp-2 mb-2 min-h-[2.5rem]">
          {product.title}
        </h3>
        {product.rating && <StarRating rating={product.rating} reviews={product.reviews} />}
        {product.extensions?.slice(0, 1).map((ext, i) => (
          <p key={i} className="text-xs text-[var(--muted)] mt-1.5 truncate">{ext}</p>
        ))}
        <div className="flex items-center justify-between mt-3">
          <span className="font-semibold text-[var(--accent)] text-base">{product.price}</span>
          <div className="w-8 h-8 rounded-full bg-[var(--accent)] flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </div>
        </div>
        {product.delivery && (
          <p className="text-xs text-green-600 mt-1.5">{product.delivery}</p>
        )}
      </div>
    </Link>
  )
}
