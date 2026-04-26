import { COLOR_GROUPS } from '@/lib/entityExtractor'

export interface RankFactor {
  rating: number
  price: number
  delivery: number
  reviews: number
}

const DEFAULT_WEIGHTS: RankFactor = {
  rating: 0.4,
  price: 0.2,
  delivery: 0.2,
  reviews: 0.2,
}

const MATERIAL_KEYWORDS: Record<string, string[]> = {
  เหล็ก: ['iron', 'steel', 'metal', 'stainless', 'chrome', 'aluminum', 'alloy', 'เหล็ก', 'โลหะ'],
  ไม้: ['wood', 'oak', 'walnut', 'teak', 'pine', 'bamboo', 'mango', 'timber', 'wooden', 'ไม้'],
  กระจก: ['glass', 'tempered', 'crystal', 'acrylic', 'กระจก'],
  พลาสติก: ['plastic', 'resin', 'pp', 'abs', 'polypropylene', 'พลาสติก'],
  หนัง: ['leather', 'pu', 'faux leather', 'genuine leather', 'velvet', 'fabric', 'หนัง', 'ผ้า'],
  หิน: ['marble', 'granite', 'stone', 'concrete', 'cement', 'หิน', 'หินอ่อน'],
  ผ้า: ['linen', 'cotton', 'polyester', 'chenille', 'velvet', 'upholstered', 'ผ้า'],
}

// Exact Material Terms — คำที่ระบุวัสดุเฉพาะเจาะจง
const EXACT_MATERIAL_TERMS: Record<string, string[]> = {
  'ไม้โอ๊ค': ['oak', 'โอ๊ค'],
  'ไม้วอลนัท': ['walnut', 'วอลนัท'],
  'ไม้สัก': ['teak', 'สัก'],
  'ไม้ไผ่': ['bamboo', 'ไผ่'],
  'ไม้มะม่วง': ['mango wood', 'มะม่วง'],
  'ไม้จริง': ['solid wood', 'hardwood'],
  'หินอ่อน': ['marble', 'หินอ่อน'],
  'หนังแท้': ['genuine leather', 'real leather'],
  'กระจกนิรภัย': ['tempered glass'],
  'สแตนเลส': ['stainless steel', 'stainless'],
}

// Conflicting Terms — คำที่ขัดแย้งกับวัสดุที่ต้องการ
const MATERIAL_CONFLICTS: Record<string, string[]> = {
  'ไม้โอ๊ค': ['dark wood', 'black wood', 'rubberwood', 'mdf', 'particle board', 'engineered wood'],
  'ไม้วอลนัท': ['oak', 'pine', 'mdf'],
  'หนังแท้': ['pu leather', 'faux leather', 'fabric'],
  'หินอ่อน': ['marble pattern', 'marble look', 'faux marble'],
}

const THAI_COLOR_MAP: Record<string, string> = {
  'ขาว': 'white', 'สีขาว': 'white',
  'ดำ': 'black', 'สีดำ': 'black', 'ดํา': 'black', 'สีดํา': 'black',
  'เทา': 'gray', 'สีเทา': 'gray',
  'น้ำตาล': 'brown', 'สีน้ำตาล': 'brown', 'น้ําตาล': 'brown',
  'เบจ': 'beige', 'สีเบจ': 'beige',
  'ครีม': 'beige', 'สีครีม': 'beige',
  'ฟ้า': 'blue', 'สีฟ้า': 'blue',
  'น้ำเงิน': 'blue', 'สีน้ำเงิน': 'blue',
  'เขียว': 'green', 'สีเขียว': 'green',
  'แดง': 'red', 'สีแดง': 'red',
  'เหลือง': 'yellow', 'สีเหลือง': 'yellow',
  'ทอง': 'yellow', 'สีทอง': 'yellow',
  'ชมพู': 'pink', 'สีชมพู': 'pink',
  'ม่วง': 'purple', 'สีม่วง': 'purple',
  'ส้ม': 'orange', 'สีส้ม': 'orange',
}

interface ColorConstraint {
  targetGroup: string
  targetTerms: string[]
  competingTerms: string[]
}

function extractColorConstraint(query: string): ColorConstraint | null {
  const q = query.toLowerCase()

  for (const [thaiColor, groupKey] of Object.entries(THAI_COLOR_MAP)) {
    if (q.includes(thaiColor.toLowerCase())) {
      const targetTerms = COLOR_GROUPS[groupKey] || []
      const competingTerms = Object.entries(COLOR_GROUPS)
        .filter(([key]) => key !== groupKey)
        .flatMap(([_, terms]) => terms)
        .filter(term => !targetTerms.includes(term))
      return { targetGroup: groupKey, targetTerms, competingTerms }
    }
  }

  for (const [groupKey, terms] of Object.entries(COLOR_GROUPS)) {
    const matched = terms.find(t => q.includes(t.toLowerCase()))
    if (matched) {
      const competingTerms = Object.entries(COLOR_GROUPS)
        .filter(([key]) => key !== groupKey)
        .flatMap(([_, t]) => t)
        .filter(term => !terms.includes(term))
      return { targetGroup: groupKey, targetTerms: terms, competingTerms }
    }
  }

  return null
}

function detectMaterials(query: string): string[] {
  const q = query.toLowerCase()
  return Object.keys(MATERIAL_KEYWORDS).filter(material =>
    MATERIAL_KEYWORDS[material].some(kw => q.includes(kw.toLowerCase()))
  )
}

function productHasMaterial(product: any, materialGroup: string): boolean {
  const keywords = MATERIAL_KEYWORDS[materialGroup]
  const productText = [
    product.title || '',
    ...(product.extensions || []),
  ].join(' ').toLowerCase()
  return keywords.some(kw => productText.includes(kw.toLowerCase()))
}

function getProductText(product: any): string {
  return [
    product.title || '',
    ...(product.extensions || []),
    product.delivery || '',
  ].join(' ').toLowerCase()
}

function normalize(values: number[]): number[] {
  const max = Math.max(...values)
  const min = Math.min(...values)
  if (max === min) return values.map(() => 0.5)
  return values.map(v => (v - min) / (max - min))
}

export function rerank(
  products: any[],
  query: string = '',
  boostCategories: string[] = [],
  penaltyCategories: string[] = [],
  weights: Partial<RankFactor> = {}
): any[] {
  if (!products.length) return []

  const w = { ...DEFAULT_WEIGHTS, ...weights }
  const detectedMaterials = detectMaterials(query)
  const hasMaterialQuery = detectedMaterials.length > 0
  const hasIntentQuery = boostCategories.length > 0 || penaltyCategories.length > 0
  const colorConstraint = extractColorConstraint(query)
  const hasColorQuery = colorConstraint !== null

  // หา exact material ที่ query ระบุ
  const q = query.toLowerCase()
  const exactMatches = Object.entries(EXACT_MATERIAL_TERMS).filter(([thaiName]) =>
    q.includes(thaiName.toLowerCase())
  )
  const hasExactMaterialQuery = exactMatches.length > 0

  console.log(`[Rerank] query: "${query}"`)
  console.log(`[Rerank] colorConstraint: ${JSON.stringify(colorConstraint?.targetGroup)}`)
  console.log(`[Rerank] exactMaterials: ${exactMatches.map(([k]) => k).join(', ') || 'none'}`)

  const ratings = products.map(p => p.rating || 0)
  const prices = products.map(p => p.priceValue || 0)
  const reviews = products.map(p => p.reviews || 0)

  const normRatings = normalize(ratings)
  const normPrices = normalize(prices).map(v => 1 - v)
  const normReviews = normalize(reviews)

  const scored = products.map((product, i) => {
    const productText = getProductText(product)
    const deliveryBoost = product.delivery?.toLowerCase().includes('free') ? 1 : 0

    let score =
      normRatings[i] * w.rating +
      normPrices[i] * w.price +
      deliveryBoost * w.delivery +
      normReviews[i] * w.reviews

    // Material Exact Match Boosting
    if (hasExactMaterialQuery) {
      let hasExact = false
      let hasConflict = false

      for (const [thaiName, terms] of exactMatches) {
        if (terms.some(t => productText.includes(t.toLowerCase()))) {
          hasExact = true
        }
        const conflicts = MATERIAL_CONFLICTS[thaiName] || []
        if (conflicts.some(c => productText.includes(c.toLowerCase()))) {
          hasConflict = true
        }
      }

      if (hasExact) {
        score += 10.0   // Exact match → boost สูงสุด ✅
      } else if (hasConflict) {
        score *= 0.05   // มีวัสดุขัดแย้ง → penalty หนัก ❌
      } else {
        score *= 0.5    // ไม่มีทั้ง exact และ conflict → penalty เบา
      }

    } else if (hasMaterialQuery) {
      // General material match
      const matchedMaterials = detectedMaterials.filter(m =>
        productHasMaterial(product, m)
      )
      if (matchedMaterials.length > 0) {
        score += matchedMaterials.length * 0.5
      } else {
        score *= 0.1
      }
    }

    // Intent boost/penalty
    if (hasIntentQuery) {
      const boostMatches = boostCategories.filter(term =>
        productText.includes(term.toLowerCase())
      )
      const penaltyMatches = penaltyCategories.filter(term =>
        productText.includes(term.toLowerCase())
      )
      if (boostMatches.length > 0) score += boostMatches.length * 0.4
      if (penaltyMatches.length > 0) score *= Math.max(0.05, 1 - penaltyMatches.length * 0.3)
    }

    // Color Hard Lock
    if (hasColorQuery && colorConstraint) {
      const hasTargetColor = colorConstraint.targetTerms.some(term =>
        productText.includes(term.toLowerCase())
      )
      const hasCompetingColor = colorConstraint.competingTerms.some(term =>
        productText.includes(term.toLowerCase())
      )

      if (hasTargetColor) {
        score += 999
      } else if (hasCompetingColor) {
        score = -999
      }
    }

    return { product, score }
  })

  const result = scored
    .sort((a, b) => b.score - a.score)
    .map(s => s.product)

  console.log(`[Rerank] top 3:`, result.slice(0, 3).map(p => p.title))

  return result
}