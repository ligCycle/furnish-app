'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [search, setSearch] = useState('')

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (search.trim()) {
      router.push(`/search?q=${encodeURIComponent(search.trim())}`)
    }
  }

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-[var(--border)]">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center gap-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 bg-[var(--accent)] rounded-lg flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="5" width="12" height="2.5" rx="1.25" fill="white"/>
              <rect x="2.5" y="7.5" width="1.5" height="4" rx="0.75" fill="white"/>
              <rect x="10" y="7.5" width="1.5" height="4" rx="0.75" fill="white"/>
              <rect x="2" y="2" width="10" height="3.5" rx="1.75" fill="white" opacity="0.7"/>
            </svg>
          </div>
          <span className="font-semibold text-[var(--charcoal)] text-sm tracking-wide">Furniture</span>
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          {[
            { href: '/', label: 'Home', icon: '⌂' },
            { href: '/search', label: 'Search', icon: '⌕' },
            { href: '/recent', label: 'Recent', icon: '◷' },
          ].map(({ href, label, icon }) => {
            const active = pathname === href || (href === '/search' && pathname.startsWith('/search'))
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  active
                    ? 'bg-[var(--accent)]/10 text-[var(--accent)]'
                    : 'text-[var(--muted)] hover:text-[var(--charcoal)] hover:bg-gray-100'
                }`}
              >
                <span className="text-xs">{icon}</span>
                {label}
              </Link>
            )
          })}
        </div>

        {/* Right side */}
        <div className="ml-auto flex items-center gap-3">
          <button suppressHydrationWarning className="p-2 rounded-full hover:bg-gray-100 text-[var(--muted)]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
          </button>
          <button suppressHydrationWarning className="p-2 rounded-full hover:bg-gray-100 text-[var(--muted)]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>
            </svg>
          </button>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-300 to-red-400 overflow-hidden">
            <div className="w-full h-full flex items-center justify-center text-white text-xs font-bold">U</div>
          </div>
        </div>
      </div>
    </nav>
  )
}
