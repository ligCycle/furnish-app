import { GoogleGenAI } from '@google/genai'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' })

// Cache embeddings ไว้ไม่ต้องเรียก API ซ้ำ
const embeddingCache = new Map<string, number[]>()

function productToText(product: any): string {
  return [
    product.title || '',
    product.source || '',
    ...(product.extensions || []),
    product.delivery || '',
  ].join(' ').trim().slice(0, 500) // จำกัดความยาวเพื่อประหยัด quota
}

async function getEmbedding(text: string): Promise<number[]> {
  if (embeddingCache.has(text)) {
    return embeddingCache.get(text)!
  }

  const result = await ai.models.embedContent({
    model: 'gemini-embedding-001',
    contents: text.slice(0, 1000),
  })
  const embedding = result.embeddings?.[0]?.values || []

  if (embeddingCache.size >= 100) {
    const firstKey = embeddingCache.keys().next().value
    if (firstKey !== undefined) {
      embeddingCache.delete(firstKey as string)  // ← เพิ่ม as string ตรงนี้
    }
  }
  embeddingCache.set(text, embedding)

  return embedding
}

function cosineSimilarity(a: number[], b: number[]): number {
  const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0)
  const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0))
  const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0))
  if (magnitudeA === 0 || magnitudeB === 0) return 0
  return dotProduct / (magnitudeA * magnitudeB)
}

export async function semanticRank(
  query: string,
  products: any[]
): Promise<any[]> {
  if (!products.length || !query.trim()) return products

  const apiKey = process.env.GEMINI_API_KEY || ''
  if (!apiKey) {
    console.warn('[Semantic] No Gemini API key, skipping')
    return products
  }

  try {
    // จำกัดสินค้าที่ส่ง embed ไม่เกิน 4 ชิ้น เพื่อประหยัด quota
    const toRank = products.slice(0, 4)
    const rest = products.slice(4)

    // เรียก API ทีละ batch ไม่เรียกพร้อมกันหมด
    const queryEmbedding = await getEmbedding(query)

    const productEmbeddings: number[][] = []
    for (const p of toRank) {
      const text = productToText(p)
      const emb = await getEmbedding(text)
      productEmbeddings.push(emb)
    }

    const scored = toRank.map((product, i) => ({
      product,
      similarity: cosineSimilarity(queryEmbedding, productEmbeddings[i])
    }))

    const rankedTop = scored
      .sort((a, b) => b.similarity - a.similarity)
      .map(s => s.product)

    // ต่อสินค้าที่เหลือไว้ท้าย
    return [...rankedTop, ...rest]

  } catch (error: any) {
    // Rate limit → ข้ามไปใช้ผล BM25 เดิม
    if (error?.status === 429) {
      console.warn('[Semantic] Rate limit hit, skipping')
      return products
    }
    console.error('Semantic rank error:', error)
    return products
  }
}