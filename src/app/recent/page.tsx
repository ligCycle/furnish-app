'use client'
import { useEffect, useState } from 'react'
import ProductCard from '@/components/ProductCard'
import Link from 'next/link'
import { ShoppingProduct } from '@/lib/serpapi'

export default function RecentPage() {
  const [recent, setRecent] = useState<ShoppingProduct[]>([])

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('recent') || '[]')
      setRecent(stored)
    } catch {}
  }, [])

  const clearAll = () => {
    localStorage.removeItem('recent')
    setRecent([])
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[var(--charcoal)]">สินค้าที่เคยดู</h1>
          <p className="text-[var(--muted)] text-sm mt-1">{recent.length} รายการ</p>
        </div>
        {recent.length > 0 && (
          <button onClick={clearAll} className="text-sm text-red-500 hover:text-red-700 border border-red-200 px-4 py-2 rounded-full hover:bg-red-50">
            ล้างทั้งหมด
          </button>
        )}
      </div>

      {recent.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {recent.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-white rounded-3xl border border-[var(--border)]">
          <div className="text-6xl mb-4">🕐</div>
          <h3 className="font-display text-xl font-semibold text-[var(--charcoal)] mb-2">ยังไม่มีประวัติการดู</h3>
          <p className="text-[var(--muted)] text-sm mb-6">สินค้าที่คุณคลิกดูจะปรากฏที่นี่</p>
          <Link href="/search?q=furniture" className="bg-[var(--accent)] text-white px-6 py-3 rounded-full text-sm font-medium hover:bg-blue-700">
            เริ่มเลือกดูสินค้า
          </Link>
        </div>
      )}
    </div>
  )
}
