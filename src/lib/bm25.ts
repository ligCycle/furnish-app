// BM25 Algorithm — จัดอันดับสินค้าตาม keyword relevance
// ดีกว่า TF-IDF เพราะปรับค่า document length ด้วย

export interface ScoredProduct {
  product: any
  score: number
}

// ค่า default ที่นิยมใช้
const K1 = 1.5  // ควบคุมความสำคัญของ term frequency
const B = 0.75  // ควบคุมผลของความยาวเอกสาร

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean)
}

function computeIDF(term: string, documents: string[][]): number {
  const docsWithTerm = documents.filter(doc => doc.includes(term)).length
  if (docsWithTerm === 0) return 0
  return Math.log((documents.length - docsWithTerm + 0.5) / (docsWithTerm + 0.5) + 1)
}

function computeTF(term: string, document: string[]): number {
  return document.filter(t => t === term).length
}

export function bm25Score(
  query: string,
  products: any[]
): ScoredProduct[] {
  if (!products.length || !query.trim()) return products.map(p => ({ product: p, score: 0 }))

  const queryTerms = tokenize(query)

  // สร้าง document จากข้อมูลสินค้า
  const documents = products.map(p =>
    tokenize([
      p.title || '',
      p.source || '',
      ...(p.extensions || []),
    ].join(' '))
  )

  const avgDocLength = documents.reduce((sum, doc) => sum + doc.length, 0) / documents.length

  const scored = products.map((product, i) => {
    const doc = documents[i]
    const docLength = doc.length

    let score = 0
    for (const term of queryTerms) {
      const idf = computeIDF(term, documents)
      const tf = computeTF(term, doc)
      const numerator = tf * (K1 + 1)
      const denominator = tf + K1 * (1 - B + B * (docLength / avgDocLength))
      score += idf * (numerator / denominator)
    }

    // Boost ถ้ามี rating ดี
    if (product.rating) score += product.rating * 0.1

    // Boost ถ้ามี free delivery
    if (product.delivery?.toLowerCase().includes('free')) score += 0.5

    return { product, score }
  })

  // เรียงจาก score มากไปน้อย
  return scored.sort((a, b) => b.score - a.score)
}