// lib/serpapi.ts
// SerpApi Google Shopping integration

export interface ShoppingProduct {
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
  category?: string
}

export interface SearchResult {
  products: ShoppingProduct[]
  total: number
  query: string
}

export async function searchFurniture(
  query: string,
  options: {
    num?: number
    start?: number
    minPrice?: number
    maxPrice?: number
    sortBy?: 'relevance' | 'price_low' | 'price_high' | 'rating'
  } = {}
): Promise<SearchResult> {
  const { num = 12, start = 0, minPrice, maxPrice, sortBy = 'relevance' } = options

  const params = new URLSearchParams({
    engine: 'google_shopping',
    q: `${query} furniture`,
    api_key: process.env.SERPAPI_KEY || '',
    num: num.toString(),
    start: start.toString(),
    gl: 'th',
    hl: 'th',
    google_domain: 'google.co.th'
  })

  if (minPrice) params.set('price_min', minPrice.toString())
  if (maxPrice) params.set('price_max', maxPrice.toString())

  // Sort mapping
  const sortMap: Record<string, string> = {
    price_low: '8',   // Google Shopping sort: price asc
    price_high: '9',  // Google Shopping sort: price desc
    rating: '3',
    relevance: '0',
  }
  if (sortBy !== 'relevance') params.set('tbs', `p_ord:${sortMap[sortBy]}`)

  const url = `https://serpapi.com/search?${params.toString()}`
  const res = await fetch(url, { next: { revalidate: 300 } }) // cache 5 min

  if (!res.ok) {
    throw new Error(`SerpApi error: ${res.status}`)
  }

  const data = await res.json()
  const items = data.shopping_results || []

  const products: ShoppingProduct[] = items.map((item: any, index: number) => ({
    id: item.product_id || `product-${index}`,
    title: item.title || 'Unknown Product',
    price: item.price || '$0',
    priceValue: parseFloat((item.price || '0').replace(/[^0-9.]/g, '')) || 0,
    source: item.source || '',
    link: item.link || item.product_link || '#',
    thumbnail: item.thumbnail || '/placeholder.jpg',
    rating: item.rating,
    reviews: item.reviews,
    extensions: item.extensions || [],
    delivery: item.delivery,
  }))

  return {
    products,
    total: data.search_information?.total_results || products.length,
    query,
  }
}

export async function getProductDetails(productId: string, query: string) {
  const params = new URLSearchParams({
    engine: 'google_shopping',
    q: query,
    api_key: process.env.SERPAPI_KEY || '',
    num: '10',
    gl: 'us',
  })

  const res = await fetch(`https://serpapi.com/search?${params.toString()}`, {
    next: { revalidate: 300 },
  })

  if (!res.ok) throw new Error('Failed to fetch product')

  const data = await res.json()
  const items: any[] = data.shopping_results || []
  const product = items.find((p: any) => p.product_id === productId) || items[0]

  return product || null
}

// Category definitions matching the UI design
export const CATEGORIES = [
  { id: 'all', label: 'เฟอร์นิเจอร์ทั้งหมด', query: 'furniture', count: null },
  { id: 'sofa', label: 'ที่นั่ง', query: 'sofa chair armchair', count: null },
  { id: 'table', label: 'โต๊ะ', query: 'table desk coffee table', count: null },
  { id: 'bedroom', label: 'ห้องนอน', query: 'bed frame bedroom furniture', count: null },
  { id: 'lighting', label: 'โคมไฟ', query: 'pendant lamp floor lamp', count: null },
  { id: 'storage', label: 'ชั้นวางของ', query: 'bookshelf storage rack shelf', count: null },
]
