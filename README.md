# 🪑 FURNISH — Next.js Furniture App

แอป e-commerce เฟอร์นิเจอร์ที่ดึงสินค้าจริงจาก Google Shopping ผ่าน SerpApi พร้อมระบบค้นหาอัจฉริยะด้วย AI

## หน้าที่มี

| หน้า | Path | คำอธิบาย |
|------|------|----------|
| Home | `/` | หน้าหลัก + search real-time + spell check |
| Search | `/search?q=sofa` | ค้นหาสินค้า + filter หมวดหมู่ + sort + pagination |
| Product Detail | `/product/[id]` | รายละเอียดสินค้า + สินค้าที่คล้ายกัน |
| Recent | `/recent` | ประวัติสินค้าที่เคยดู (localStorage) |

## ติดตั้งและรัน

```bash
# 1. ติดตั้ง dependencies
npm install

# 2. ตั้งค่า API keys
# แก้ไขไฟล์ .env.local
SERPAPI_KEY=your_serpapi_key_here
GEMINI_API_KEY=your_gemini_key_here

# 3. รันแอป
npm run dev
```

เปิดที่ http://localhost:3000

## ขอ API Keys

### SerpApi
1. ไปที่ https://serpapi.com/manage-api-key
2. สมัครบัญชี (ฟรี 250 searches/เดือน)
3. Copy API Key แล้ววางใน `.env.local`

### Gemini API (สำหรับ Semantic Search)
1. ไปที่ https://aistudio.google.com/apikey
2. สร้าง API Key (ฟรี 100 requests/นาที)
3. Copy API Key แล้ววางใน `.env.local`

## Search Pipeline (ระบบค้นหา)
User พิมพ์ "เก้าอี้ทำงานสีขาว"
↓
splitQueryAndColor() → baseQuery: "เก้าอี้ทำงาน", color: "white"
↓
Entity Extraction → furnitureType, material, intent
↓
SerpApi ดึงสินค้าจาก Google Shopping (ไทย)
↓
Hard Filter → เฉพาะ office chair เท่านั้น
↓
Color Hard Filter → แบ่ง 3 กอง (target/neutral/wrong)
↓
BM25 → keyword relevance ranking
↓
Semantic Ranking (Gemini) → ความหมายที่ใกล้เคียง
↓
Rerank → rating + ราคา + delivery + Material Exact Match
↓
ผลลัพธ์: เก้าอี้ทำงานสีขาวอยู่บนสุด ✅

## อัลกอริทึมที่ใช้

| อัลกอริทึม | ไฟล์ | หน้าที่ |
|---|---|---|
| **BM25** | `lib/bm25.ts` | Keyword relevance ranking |
| **Semantic Search** | `lib/embedding.ts` | Vector similarity ด้วย Gemini |
| **KNN** | `lib/knn.ts` | หาสินค้าที่คล้ายกันในหน้า Product Detail |
| **K-Means** | `lib/kmeans.ts` | จัดกลุ่มสินค้า Budget/Mid/Premium |
| **Re-ranking** | `lib/rerank.ts` | เรียงสินค้าด้วย rating + ราคา + สี + วัสดุ |
| **Entity Extraction** | `lib/entityExtractor.ts` | สกัดประเภท/วัสดุ/สี/intent จาก query |
| **Spell Check** | `api/spellcheck/route.ts` | แก้คำผิดด้วย Datamuse API |

## ฟีเจอร์ค้นหาพิเศษ

### Color Hard Filter
ค้นหา "โซฟาสีเบจ" → ระบบแบ่งสินค้าเป็น 3 กอง:
- ✅ มีคำว่า beige/cream/ivory → แสดงก่อน
- ⬜ ไม่ระบุสี → แสดงตาม
- ❌ มีสีอื่นชัดเจน → ตัดออก

### Material Exact Match
ค้นหา "โต๊ะทำงานไม้โอ๊ค":
- สินค้าที่มีคำว่า "oak/โอ๊ค" → score +10 ✅
- สินค้าที่มี dark wood/MDF → score ×0.05 ❌

### Intent Classification
ค้นหา "เก้าอี้ที่นั่งทำงานนานๆ ไม่ปวดหลัง":
- ระบบรู้ว่าต้องการ Ergonomic Chair
- Boost: lumbar, back support, mesh back
- Penalty: floor chair, bean bag, stool

### Hard Filter ประเภทสินค้า
ค้นหา "โต๊ะทำงานสีขาว" → ไม่มีเก้าอี้ปนเลย

## การทำงานของแต่ละหน้า

### 🏠 Home
User พิมพ์ใน search box
↓
รอ 0.5 วินาที (debounce)
↓
Datamuse API ตรวจ spell check → แสดง suggestion
↓
fetch("/api/search?q=sofa&num=4")
↓
แสดงสินค้า 4 รายการแบบ real-time

### 🔍 Search
User กด Enter หรือคลิก "ดูทั้งหมด"
↓
URL เปลี่ยนเป็น /search?q=sofa
↓
Server Component อ่าน searchParams
↓
เรียก searchFurniture() + rerank()
↓
แสดงสินค้า 8 รายการ + sidebar + pagination

### 📦 Product Detail
User คลิกสินค้า
↓
ไปที่ /product/[id]?q=sofa
↓
Server Component ดึงข้อมูลสินค้า
↓
KNN หาสินค้าที่คล้ายกัน
↓
แสดง detail + related products 4 รายการ

### 🕐 Recent
User คลิก "เพิ่มในรายการ"
↓
บันทึกสินค้าลง localStorage
↓
หน้า Recent อ่าน localStorage แสดงผล

## โครงสร้างไฟล์

```
src/
├── app/
│   ├── page.tsx                  # Home page (Client Component)
│   ├── layout.tsx                # Root layout + Navbar
│   ├── globals.css               # Global styles
│   ├── api/
│   │   ├── search/
│   │   │   └── route.ts          # Search pipeline หลัก
│   │   └── spellcheck/
│   │       └── route.ts          # Datamuse spell check
│   ├── search/
│   │   └── page.tsx              # Search page (Server Component)
│   ├── product/[id]/
│   │   └── page.tsx              # Product detail (Server Component)
│   └── recent/
│       └── page.tsx              # Recent viewed (Client Component)
├── components/
│   ├── Navbar.tsx                # Navigation bar
│   ├── ProductCard.tsx           # Product card (grid/list view)
│   ├── SearchFilters.tsx         # Price range filter
│   └── AddToCartButton.tsx       # บันทึกสินค้าลง localStorage
└── lib/
    ├── serpapi.ts                # SerpApi integration + CATEGORIES
    ├── bm25.ts                   # BM25 keyword ranking
    ├── embedding.ts              # Gemini semantic ranking
    ├── knn.ts                    # KNN similar products
    ├── kmeans.ts                 # K-Means clustering
    ├── rerank.ts                 # Re-ranking + Color/Material boost
    └── entityExtractor.ts        # Entity extraction + Intent classification
```
## Server vs Client Components

| Component | ประเภท | เหตุผล |
|-----------|--------|--------|
| `app/page.tsx` | Client | ใช้ useState, fetch real-time |
| `app/search/page.tsx` | Server | อ่าน searchParams, เรียก API |
| `app/product/[id]/page.tsx` | Server | อ่าน params, เรียก API |
| `app/recent/page.tsx` | Client | ต้องการ localStorage |
| `Navbar.tsx` | Client | ใช้ usePathname, useRouter |
| `ProductCard.tsx` | Client | มี onClick handler |
| `SearchFilters.tsx` | Client | ใช้ useState สำหรับ slider |
| `AddToCartButton.tsx` | Client | ใช้ useState + localStorage |

## API ที่ใช้

| API | ใช้ทำอะไร | ราคา |
|-----|----------|------|
| SerpApi | ดึงสินค้าจาก Google Shopping (ไทย) | ฟรี 250 searches/เดือน |
| Gemini API | Semantic Search (text-embedding) | ฟรี 100 req/นาที |
| Datamuse | Spell check คำค้นหา | ฟรี ไม่จำกัด ไม่ต้อง key |

## Tech Stack

- **Next.js 15** — App Router + Server/Client Components
- **TypeScript** — Type safety
- **Tailwind CSS** — Styling
- **SerpApi** — Google Shopping data (ประเทศไทย)
- **Gemini API** — Semantic Search (text-embedding-001)
- **Datamuse API** — Spell check ฟรี ไม่ต้อง key
- **Google Fonts** — Cormorant Garamond + DM Sans

## อัพเดท GitHub

```bash
git add .
git commit -m "อธิบายสิ่งที่แก้"
git push
```