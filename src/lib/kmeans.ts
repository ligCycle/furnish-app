// K-Means Clustering — จัดกลุ่มสินค้าตามสไตล์/ลักษณะ
// ใช้แบ่งสินค้าออกเป็นกลุ่ม เช่น Budget / Mid-range / Premium

export interface Cluster {
  id: number
  label: string
  products: any[]
  centroid: number[]
}

function productToVector(product: any): number[] {
  return [
    product.priceValue || 0,
    product.rating || 0,
    product.reviews || 0,
    product.delivery?.toLowerCase().includes('free') ? 1 : 0,
  ]
}

function normalize(vectors: number[][]): number[][] {
  const dims = vectors[0].length
  const mins = Array(dims).fill(Infinity)
  const maxs = Array(dims).fill(-Infinity)

  vectors.forEach(v => {
    v.forEach((val, i) => {
      mins[i] = Math.min(mins[i], val)
      maxs[i] = Math.max(maxs[i], val)
    })
  })

  return vectors.map(v =>
    v.map((val, i) => {
      const range = maxs[i] - mins[i]
      return range === 0 ? 0 : (val - mins[i]) / range
    })
  )
}

function euclidean(a: number[], b: number[]): number {
  return Math.sqrt(a.reduce((sum, val, i) => sum + Math.pow(val - b[i], 2), 0))
}

function mean(vectors: number[][]): number[] {
  if (!vectors.length) return []
  const dims = vectors[0].length
  return Array(dims).fill(0).map((_, i) =>
    vectors.reduce((sum, v) => sum + v[i], 0) / vectors.length
  )
}

export function kmeansClustering(
  products: any[],
  k: number = 3,
  maxIterations: number = 100
): Cluster[] {
  if (products.length < k) k = products.length

  const vectors = productToVector ? products.map(productToVector) : []
  const normalized = normalize(vectors)

  // เริ่มต้น centroids แบบ random
  let centroids = normalized
    .slice()
    .sort(() => Math.random() - 0.5)
    .slice(0, k)

  let assignments: number[] = Array(products.length).fill(0)

  for (let iter = 0; iter < maxIterations; iter++) {
    // Assign แต่ละสินค้าไปยัง centroid ที่ใกล้ที่สุด
    const newAssignments = normalized.map(vec => {
      let minDist = Infinity
      let closest = 0
      centroids.forEach((centroid, i) => {
        const dist = euclidean(vec, centroid)
        if (dist < minDist) {
          minDist = dist
          closest = i
        }
      })
      return closest
    })

    // ถ้า assignment ไม่เปลี่ยน หยุดได้เลย
    if (newAssignments.every((a, i) => a === assignments[i])) break
    assignments = newAssignments

    // อัพเดท centroids
    centroids = Array(k).fill(null).map((_, i) => {
      const clusterVecs = normalized.filter((_, j) => assignments[j] === i)
      return clusterVecs.length ? mean(clusterVecs) : centroids[i]
    })
  }

  // สร้าง cluster labels ตาม average price
  const clusterPrices = Array(k).fill(0).map((_, i) => {
    const clusterProducts = products.filter((_, j) => assignments[j] === i)
    return clusterProducts.reduce((sum, p) => sum + (p.priceValue || 0), 0) / (clusterProducts.length || 1)
  })

  const sortedPrices = [...clusterPrices].sort((a, b) => a - b)
  const labels = ['Budget', 'Mid-range', 'Premium']

  return Array(k).fill(null).map((_, i) => {
    const clusterProducts = products.filter((_, j) => assignments[j] === i)
    const priceRank = sortedPrices.indexOf(clusterPrices[i])
    return {
      id: i,
      label: labels[priceRank] || `Group ${i + 1}`,
      products: clusterProducts,
      centroid: centroids[i],
    }
  }).filter(c => c.products.length > 0)
}