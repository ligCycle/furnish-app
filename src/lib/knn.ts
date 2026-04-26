// KNN (K-Nearest Neighbors) — หาสินค้าที่คล้ายกันที่สุด
// แปลงคุณสมบัติสินค้าเป็น feature vector แล้ววัดระยะห่าง

export interface ProductFeatures {
  priceValue: number
  rating: number
  reviews: number
  hasFreeDelivery: number  // 0 หรือ 1
  titleLength: number
}

// แปลงสินค้าเป็น feature vector
function extractFeatures(product: any): ProductFeatures {
  return {
    priceValue: product.priceValue || 0,
    rating: product.rating || 0,
    reviews: product.reviews || 0,
    hasFreeDelivery: product.delivery?.toLowerCase().includes('free') ? 1 : 0,
    titleLength: (product.title || '').split(' ').length,
  }
}

// Normalize features ให้อยู่ระหว่าง 0-1
function normalizeFeatures(
  features: ProductFeatures[],
): ProductFeatures[] {
  const keys = Object.keys(features[0]) as (keyof ProductFeatures)[]
  const mins: Record<string, number> = {}
  const maxs: Record<string, number> = {}

  // หา min/max ของแต่ละ feature
  keys.forEach(key => {
    mins[key] = Math.min(...features.map(f => f[key]))
    maxs[key] = Math.max(...features.map(f => f[key]))
  })

  return features.map(f => {
    const normalized: any = {}
    keys.forEach(key => {
      const range = maxs[key] - mins[key]
      normalized[key] = range === 0 ? 0 : (f[key] - mins[key]) / range
    })
    return normalized
  })
}

// Euclidean Distance ระหว่าง 2 feature vectors
function euclideanDistance(a: ProductFeatures, b: ProductFeatures): number {
  return Math.sqrt(
    Object.keys(a).reduce((sum, key) => {
      const k = key as keyof ProductFeatures
      return sum + Math.pow(a[k] - b[k], 2)
    }, 0)
  )
}

// หา K สินค้าที่ใกล้เคียงกับ target มากที่สุด
export function knnSimilar(
  target: any,
  candidates: any[],
  k: number = 4
): any[] {
  if (!candidates.length) return []

  // กรอง target ออกจาก candidates
  const others = candidates.filter(p => p.id !== target.id)
  if (!others.length) return []

  // แปลงเป็น features
  const allProducts = [target, ...others]
  const allFeatures = allProducts.map(extractFeatures)

  // Normalize
  const normalized = normalizeFeatures(allFeatures)
  const targetFeature = normalized[0]
  const otherFeatures = normalized.slice(1)

  // คำนวณ distance ของแต่ละสินค้ากับ target
  const distances = others.map((product, i) => ({
    product,
    distance: euclideanDistance(targetFeature, otherFeatures[i])
  }))

  // เรียงจากใกล้ที่สุด แล้วเอา K ตัวแรก
  return distances
    .sort((a, b) => a.distance - b.distance)
    .slice(0, k)
    .map(d => d.product)
}