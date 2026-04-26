import { NextRequest, NextResponse } from 'next/server'
import { searchFurniture } from '@/lib/serpapi'
import { bm25Score } from '@/lib/bm25'
import { semanticRank } from '@/lib/embedding'
import { rerank } from '@/lib/rerank'
import { extractEntities, splitQueryAndColor, COLOR_GROUPS } from '@/lib/entityExtractor'

const DEFAULT_QUERIES = [
  'modern sofa living room',
  'office desk wood',
  'pendant lamp',
  'bookshelf storage',
]

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q') || ''
  const num = parseInt(searchParams.get('num') || '4')

  try {
    // query ว่าง → default products
    if (!q || q.trim() === '') {
      const randomQuery = DEFAULT_QUERIES[Math.floor(Math.random() * DEFAULT_QUERIES.length)]
      const result = await searchFurniture(randomQuery, { num })
      return NextResponse.json({ ...result, isDefault: true })
    }

    // Step 1: แยกสีออกจาก query
    const { baseQuery, requiredColors, colorGroup } = splitQueryAndColor(q)
    const hasColorConstraint = requiredColors.length > 0

    console.log(`[ColorSplit] original: "${q}"`)
    console.log(`[ColorSplit] baseQuery: "${baseQuery}"`)
    console.log(`[ColorSplit] requiredColors: ${JSON.stringify(requiredColors)}`)

    // Step 2: Extract entities
    const entities = extractEntities(baseQuery)

    // Step 3: สร้าง finalQuery — เพิ่มสีลงใน query หลักด้วย
const colorSearchTerm = requiredColors
  .filter(c => /^[a-z]/.test(c)) // เอาแค่ English terms
  .slice(0, 3)
  .join(' ')

const finalQuery = hasColorConstraint
  ? `${entities.enrichedQuery} ${colorSearchTerm}`
  : entities.enrichedQuery

console.log(`[Search] finalQuery: "${finalQuery}"`)

// ดึง 4 เท่า และถ้ามีสี ให้ค้นหาเพิ่มด้วย query สีตรงๆ
const [result, colorResult] = await Promise.all([
  searchFurniture(finalQuery, { num: num * 4 }),
  hasColorConstraint
    ? searchFurniture(`${baseQuery} ${colorSearchTerm}`, { num: num * 2 })
    : Promise.resolve({ products: [], total: 0, query: '' })
])

// รวมผลลัพธ์ทั้งสอง deduplicate ด้วย id
const seen = new Set<string>()
const merged = [...colorResult.products, ...result.products].filter(p => {
  if (seen.has(p.id)) return false
  seen.add(p.id)
  return true
})

if (!merged.length) {
  const fallback = await searchFurniture('furniture', { num })
  return NextResponse.json({ ...fallback, isFallback: true })
}

let filtered = merged

    // Step 4: Hard Filter ประเภทสินค้า
    if (entities.hardFilterTerms.length > 0) {
      const hardFiltered = filtered.filter(product => {
        const productText = [
          product.title || '',
          ...(product.extensions || []),
        ].join(' ').toLowerCase()
        return entities.hardFilterTerms.some(term =>
          productText.includes(term.toLowerCase())
        )
      })
      console.log(`[HardFilter] ${filtered.length} → ${hardFiltered.length}`)
      filtered = hardFiltered.length >= Math.ceil(num / 2)
        ? hardFiltered
        : filtered
    }

    // Step 5: Color Hard Filter (ท่าที่ 1)
    // กรองสีก่อนส่งไป BM25 เลย
    if (hasColorConstraint) {
      const unwantedColors = Object.entries(COLOR_GROUPS)
        .filter(([key]) => key !== colorGroup)
        .flatMap(([_, terms]) => terms)
        .filter(term => !requiredColors.includes(term))

      // แบ่ง 3 กอง
      const hasTargetColor: any[] = []
      const colorNeutral: any[] = []
      const hasWrongColor: any[] = []

      filtered.forEach(product => {
        const productText = [
          product.title || '',
          ...(product.extensions || []),
        ].join(' ').toLowerCase()

        const matchTarget = requiredColors.some(c =>
          productText.includes(c.toLowerCase())
        )
        const matchWrong = unwantedColors.some(c =>
          productText.includes(c.toLowerCase())
        )

        if (matchTarget) hasTargetColor.push(product)
        else if (matchWrong) hasWrongColor.push(product)
        else colorNeutral.push(product)
      })

      console.log(`[ColorFilter] target:${hasTargetColor.length} neutral:${colorNeutral.length} wrong:${hasWrongColor.length}`)

      if (hasTargetColor.length >= Math.ceil(num / 2)) {
        // มีสินค้าสีตรงพอ → ตัดสีผิดออกเลย
        filtered = [...hasTargetColor, ...colorNeutral]
        console.log(`[ColorFilter] dropped wrong-color products ✅`)
      } else if (hasTargetColor.length > 0) {
        // มีบ้างแต่ไม่พอ → เอาสีตรงก่อน neutral ตาม wrong ท้าย
        filtered = [...hasTargetColor, ...colorNeutral, ...hasWrongColor]
      }
      // ถ้าไม่มีสีตรงเลย → ใช้ทั้งหมด (ไม่ตัด)
    }

    // Step 6: Material Filter
    if (entities.materials.length > 0) {
      const matFiltered = filtered.filter(product => {
        const productText = [
          product.title || '',
          ...(product.extensions || []),
        ].join(' ').toLowerCase()
        return entities.materials.some(mat =>
          productText.includes(mat.toLowerCase())
        )
      })
      filtered = matFiltered.length >= Math.ceil(num / 2)
        ? matFiltered
        : filtered
    }

    // fallback ถ้า filter แล้วว่าง
    if (!filtered.length) {
      filtered = result.products
      console.log('[Fallback] filters too strict, using original')
    }

    // Step 7: BM25 — ส่ง filtered products ที่กรองสีแล้ว
    const bm25Ranked = bm25Score(baseQuery, filtered)
    const bm25Products = bm25Ranked.slice(0, num * 2).map(r => r.product)

    // Step 8: Semantic ranking
    const semanticProducts = await semanticRank(baseQuery, bm25Products)

    // Step 9: Rerank (ท่าที่ 2 เสริม — penalty สีผิดอีกชั้น)
    const reranked = rerank(
      semanticProducts,
      q,
      entities.boostCategories,
      entities.penaltyCategories
    )

    return NextResponse.json({ ...result, products: reranked.slice(0, num) })
  } catch (e: any) {
    console.error('[Search Error]', e.message)
    try {
      const fallback = await searchFurniture('modern furniture', { num })
      return NextResponse.json({ ...fallback, isError: true })
    } catch {
      return NextResponse.json({ products: [], total: 0, error: e.message }, { status: 500 })
    }
  }
}