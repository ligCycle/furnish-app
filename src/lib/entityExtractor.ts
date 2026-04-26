// Entity Extraction + Intent Classification
// สกัดความหมายจาก query แล้วแปลงเป็น search terms ที่ตรงกว่า

export interface ExtractedEntities {
  materials: string[]
  furnitureType: string[]
  primaryNoun: string | null
  hardFilterTerms: string[]
  colorTerms: string[]
  intent: string[]
  enrichedQuery: string
  boostCategories: string[]
  penaltyCategories: string[]
}

// วัสดุ
const MATERIAL_MAP: Record<string, string[]> = {
  'เหล็ก': ['steel', 'metal', 'iron'],
  'โครงเหล็ก': ['steel frame', 'metal frame', 'iron frame'],
  'สแตนเลส': ['stainless steel'],
  'อลูมิเนียม': ['aluminum', 'aluminium'],
  'โลหะ': ['metal', 'metallic'],
  'ไม้': ['wood', 'wooden'],
  'ไม้โอ๊ค': ['oak wood', 'oak'],
  'ไม้วอลนัท': ['walnut wood', 'walnut'],
  'ไม้สัก': ['teak wood', 'teak'],
  'ไม้ไผ่': ['bamboo'],
  'ไม้มะม่วง': ['mango wood'],
  'ไม้จริง': ['solid wood', 'hardwood'],
  'กระจก': ['glass', 'tempered glass'],
  'กระจกนิรภัย': ['tempered glass', 'safety glass'],
  'ผ้า': ['fabric', 'upholstered'],
  'กำมะหยี่': ['velvet'],
  'หนัง': ['leather'],
  'หนังแท้': ['genuine leather', 'real leather'],
  'หนัง PU': ['pu leather', 'faux leather'],
  'หินอ่อน': ['marble'],
  'หิน': ['stone', 'marble', 'granite'],
  'พลาสติก': ['plastic', 'polypropylene'],
  'อะคริลิค': ['acrylic'],
}

// สี groups
export const COLOR_GROUPS: Record<string, string[]> = {
  white: ['white', 'cream', 'ivory', 'off-white', 'snow', 'beige', 'sand', 'linen', 'natural', 'ขาว', 'ครีม', 'งาช้าง'],
  black: ['black', 'ebony', 'charcoal', 'onyx', 'jet', 'midnight', 'ดำ', 'สีดำ', 'ดํา', 'สีดํา'],
  gray: ['gray', 'grey', 'silver', 'slate', 'ash', 'smoke', 'pewter', 'เทา', 'สีเทา', 'เงิน'],
  brown: ['brown', 'walnut', 'oak', 'chocolate', 'mocha', 'espresso', 'chestnut', 'tan', 'caramel', 'น้ำตาล', 'สีน้ำตาล', 'น้ําตาล'],
  beige: ['beige', 'cream', 'sand', 'tan', 'linen', 'ivory', 'natural', 'off-white', 'khaki', 'เบจ', 'สีเบจ', 'ครีม'],
  blue: ['blue', 'navy', 'teal', 'turquoise', 'cobalt', 'indigo', 'azure', 'ฟ้า', 'น้ำเงิน', 'สีฟ้า'],
  green: ['green', 'olive', 'sage', 'forest', 'mint', 'emerald', 'เขียว', 'สีเขียว'],
  red: ['red', 'burgundy', 'crimson', 'scarlet', 'wine', 'maroon', 'แดง', 'สีแดง'],
  yellow: ['yellow', 'gold', 'mustard', 'amber', 'เหลือง', 'ทอง', 'สีทอง'],
  pink: ['pink', 'blush', 'rose', 'mauve', 'ชมพู', 'สีชมพู'],
  purple: ['purple', 'lavender', 'violet', 'plum', 'ม่วง', 'สีม่วง'],
  orange: ['orange', 'terracotta', 'rust', 'copper', 'ส้ม', 'สีส้ม'],
}

// Map สีไทย → group key
export const THAI_COLOR_MAP: Record<string, string> = {
  'ขาว': 'white', 'สีขาว': 'white',
  'ดำ': 'black', 'สีดำ': 'black',
  'เทา': 'gray', 'สีเทา': 'gray',
  'น้ำตาล': 'brown', 'สีน้ำตาล': 'brown',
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

// Primary Noun Map
const PRIMARY_NOUN_MAP: {
  keywords: string[]
  filterTerms: string[]
  excludeTerms: string[]
}[] = [
  {
    keywords: ['โต๊ะทำงาน', 'โต๊ะออฟฟิศ'],
    filterTerms: ['desk', 'office desk', 'work desk', 'writing desk', 'computer desk'],
    excludeTerms: ['chair', 'sofa', 'bed', 'lamp', 'shelf', 'stool'],
  },
  {
    keywords: ['โต๊ะกินข้าว', 'โต๊ะอาหาร', 'โต๊ะรับประทานอาหาร'],
    filterTerms: ['dining table', 'kitchen table', 'dining room table'],
    excludeTerms: ['chair', 'sofa', 'bed', 'lamp', 'shelf'],
  },
  {
    keywords: ['โต๊ะกาแฟ', 'โต๊ะกลาง'],
    filterTerms: ['coffee table', 'center table', 'side table'],
    excludeTerms: ['chair', 'sofa', 'bed', 'lamp', 'shelf'],
  },
  {
    keywords: ['โต๊ะ'],
    filterTerms: ['table', 'desk'],
    excludeTerms: ['chair', 'sofa', 'bed', 'lamp', 'shelf', 'stool'],
  },
  {
    keywords: ['เก้าอี้ทำงาน', 'เก้าอี้ออฟฟิศ'],
    filterTerms: ['office chair', 'desk chair', 'ergonomic chair', 'task chair'],
    excludeTerms: ['table', 'desk', 'sofa', 'bed', 'lamp', 'shelf'],
  },
  {
    keywords: ['เก้าอี้'],
    filterTerms: ['chair', 'stool', 'seat'],
    excludeTerms: ['table', 'desk', 'sofa', 'bed', 'lamp', 'shelf'],
  },
  {
    keywords: ['โซฟา', 'เก้าอี้โซฟา'],
    filterTerms: ['sofa', 'couch', 'sectional', 'loveseat'],
    excludeTerms: ['table', 'desk', 'bed', 'lamp', 'shelf', 'chair'],
  },
  {
    keywords: ['เตียง', 'เตียงนอน'],
    filterTerms: ['bed', 'bed frame', 'platform bed'],
    excludeTerms: ['table', 'desk', 'chair', 'sofa', 'lamp', 'shelf'],
  },
  {
    keywords: ['ชั้นวางของ', 'ชั้นหนังสือ', 'ชั้นวาง'],
    filterTerms: ['shelf', 'bookshelf', 'shelving', 'rack', 'bookcase'],
    excludeTerms: ['table', 'desk', 'chair', 'sofa', 'bed', 'lamp'],
  },
  {
    keywords: ['โคมไฟ', 'ไฟ'],
    filterTerms: ['lamp', 'light', 'pendant', 'chandelier', 'lighting'],
    excludeTerms: ['table', 'desk', 'chair', 'sofa', 'bed', 'shelf'],
  },
]

// Intent Map
const INTENT_MAP: {
  keywords: string[]
  searchTerms: string[]
  boost: string[]
  penalty: string[]
}[] = [
  {
    keywords: ['ทำงาน', 'ออฟฟิศ', 'สำนักงาน', 'office', 'work'],
    searchTerms: ['office', 'ergonomic', 'work'],
    boost: ['office', 'ergonomic', 'adjustable', 'armrest', 'lumbar'],
    penalty: ['floor chair', 'gaming rocker', 'bean bag'],
  },
  {
    keywords: ['นานๆ', 'ปวดหลัง', 'สุขภาพ', 'ergonomic', 'เมื่อยหลัง', 'หลัง'],
    searchTerms: ['ergonomic', 'lumbar support', 'back support'],
    boost: ['lumbar', 'ergonomic', 'back support', 'posture', 'mesh back'],
    penalty: ['floor chair', 'accent chair', 'bean bag', 'stool'],
  },
  {
    keywords: ['เกม', 'gaming', 'เล่นเกม'],
    searchTerms: ['gaming chair', 'racing chair'],
    boost: ['gaming', 'racing', 'reclining'],
    penalty: ['office chair', 'dining chair'],
  },
  {
    keywords: ['กินข้าว', 'ห้องอาหาร', 'dining', 'ทานอาหาร'],
    searchTerms: ['dining', 'kitchen'],
    boost: ['dining', 'kitchen'],
    penalty: ['office chair', 'gaming chair', 'floor chair'],
  },
  {
    keywords: ['พักผ่อน', 'นอน', 'relax', 'ผ่อนคลาย'],
    searchTerms: ['recliner', 'lounge'],
    boost: ['recliner', 'lounge', 'comfortable', 'cushioned'],
    penalty: ['office chair', 'stool'],
  },
]

export function extractEntities(query: string): ExtractedEntities {
  const materials: string[] = []
  const furnitureType: string[] = []
  const intent: string[] = []
  const colorTerms: string[] = []
  const extraTerms: string[] = []
  const boostCategories: string[] = []
  const penaltyCategories: string[] = []
  let primaryNoun: string | null = null
  let hardFilterTerms: string[] = []

  const q = query.toLowerCase()

  // 1. Primary Noun
  for (const nounDef of PRIMARY_NOUN_MAP) {
    const matched = nounDef.keywords.find(kw => q.includes(kw.toLowerCase()))
    if (matched) {
      primaryNoun = matched
      hardFilterTerms = nounDef.filterTerms
      penaltyCategories.push(...nounDef.excludeTerms)
      extraTerms.push(...nounDef.filterTerms)
      break
    }
  }

  // 2. สี
  for (const [thaiColor, groupKey] of Object.entries(THAI_COLOR_MAP)) {
    if (q.includes(thaiColor.toLowerCase())) {
      const terms = COLOR_GROUPS[groupKey] || []
      colorTerms.push(...terms)
      extraTerms.push(...terms.slice(0, 2))
    }
  }

  // 3. วัสดุ
  for (const [thaiWord, engTerms] of Object.entries(MATERIAL_MAP)) {
    if (q.includes(thaiWord.toLowerCase())) {
      materials.push(...engTerms)
      extraTerms.push(...engTerms)
    }
  }

  // 4. Intent
  for (const intentDef of INTENT_MAP) {
    const matched = intentDef.keywords.some(kw => q.includes(kw.toLowerCase()))
    if (matched) {
      intent.push(...intentDef.searchTerms)
      extraTerms.push(...intentDef.searchTerms)
      boostCategories.push(...intentDef.boost)
      penaltyCategories.push(...intentDef.penalty)
    }
  }

  const enrichedQuery = extraTerms.length > 0
    ? `${query} ${[...new Set(extraTerms)].join(' ')}`
    : query

  return {
    materials: [...new Set(materials)],
    furnitureType: [...new Set(furnitureType)],
    primaryNoun,
    hardFilterTerms: [...new Set(hardFilterTerms)],
    colorTerms: [...new Set(colorTerms)],
    intent: [...new Set(intent)],
    enrichedQuery,
    boostCategories: [...new Set(boostCategories)],
    penaltyCategories: [...new Set(penaltyCategories)],
  }
}

export function splitQueryAndColor(query: string): {
  baseQuery: string
  requiredColors: string[]
  colorGroup: string | null
} {
  let baseQuery = query
  let requiredColors: string[] = []
  let colorGroup: string | null = null

  for (const [thaiColor, groupKey] of Object.entries(THAI_COLOR_MAP)) {
    if (query.includes(thaiColor)) {
      baseQuery = baseQuery
        .replace(thaiColor, '')
        .replace('สี', '')
        .trim()
        .replace(/\s+/g, ' ')

      requiredColors = COLOR_GROUPS[groupKey] || []
      colorGroup = groupKey
      break
    }
  }

  return { baseQuery, requiredColors, colorGroup }
}