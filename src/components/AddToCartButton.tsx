'use client'
import { useState } from 'react'

export default function AddToCartButton({ product }: { product: any }) {
  const [added, setAdded] = useState(false)

  const handleClick = () => {
    setAdded(true)
    // Store in localStorage as recent
    try {
      const recent = JSON.parse(localStorage.getItem('recent') || '[]')
      const updated = [product, ...recent.filter((p: any) => p.id !== product.id)].slice(0, 20)
      localStorage.setItem('recent', JSON.stringify(updated))
    } catch {}
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <button
      onClick={handleClick}
      className={`w-full px-6 py-3.5 rounded-2xl font-semibold text-base transition-all ${
        added
          ? 'bg-green-500 text-white'
          : 'bg-[var(--charcoal)] text-white hover:bg-black'
      }`}
    >
      {added ? '✓ เพิ่มแล้ว!' : 'เพิ่มในรายการ'}
    </button>
  )
}
