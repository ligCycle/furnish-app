# 🪑 FURNISH — Next.js Furniture App

แอป e-commerce เฟอร์นิเจอร์ที่ดึงสินค้าจริงจาก Google Shopping ผ่าน SerpApi

## หน้าที่มี

| หน้า | Path | คำอธิบาย |
|------|------|----------|
| Home | `/` | หน้าหลัก + search real-time + สินค้าแนะนำ |
| Search | `/search?q=sofa` | ค้นหาสินค้า + filter หมวดหมู่ + sort + pagination |
| Product Detail | `/product/[id]` | รายละเอียดสินค้า + สินค้าที่คล้ายกัน |
| Recent | `/recent` | ประวัติสินค้าที่เคยดู (localStorage) |

## ติดตั้งและรัน
```bash
# 1. ติดตั้ง dependencies
npm install

# 2. ตั้งค่า API key
# แก้ไขไฟล์ .env.local
SERPAPI_KEY=your_api_key_here

# 3. รันแอป
npm run dev
```

เปิดที่ http://localhost:3000

## ขอ SerpApi Key

1. ไปที่ https://serpapi.com/manage-api-key
2. สมัครบัญชี (ฟรี 250 searches/เดือน)
3. Copy API Key จากหน้า Dashboard
4. วางใน `.env.local`

## การทำงานของแต่ละหน้า

### 🏠 Home
```
User พิมพ์ใน search box
        ↓
รอ 0.5 วินาที (debounce)
        ↓
fetch("/api/search?q=sofa&num=4")
        ↓
API Route รับ request → เรียก SerpApi
        ↓
แสดงสินค้า 4 รายการแบบ real-time
```

### 🔍 Search
```
User กด Enter หรือคลิก "ดูทั้งหมด"
        ↓
URL เปลี่ยนเป็น /search?q=sofa
        ↓
Server Component อ่าน searchParams
        ↓
เรียก searchFurniture() โดยตรง
        ↓
แสดงสินค้า 8 รายการ + sidebar + pagination
```

### 📦 Product Detail
```
User คลิกสินค้า
        ↓
ไปที่ /product/[id]?q=sofa
        ↓
Server Component ดึงข้อมูลสินค้า
        ↓
แสดง detail + related products 4 รายการ
```

### 🕐 Recent
```
User คลิก "เพิ่มในรายการ"
        ↓
บันทึกสินค้าลง localStorage
        ↓
หน้า Recent อ่าน localStorage แสดงผล
```

## โครงสร้างไฟล์
```
src/
├── app/
│   ├── page.tsx              # Home page (Client Component)
│   ├── layout.tsx            # Root layout + Navbar
│   ├── globals.css           # Global styles
│   ├── api/
│   │   └── search/
│   │       └── route.ts      # API Route สำหรับ SerpApi
│   ├── search/
│   │   └── page.tsx          # Search page (Server Component)
│   ├── product/[id]/
│   │   └── page.tsx          # Product detail page (Server Component)
│   └── recent/
│       └── page.tsx          # Recent viewed page (Client Component)
├── components/
│   ├── Navbar.tsx            # Navigation bar
│   ├── ProductCard.tsx       # Product card (grid/list view)
│   ├── SearchFilters.tsx     # Price range filter
│   └── AddToCartButton.tsx   # บันทึกสินค้าลง localStorage
└── lib/
    └── serpapi.ts            # SerpApi integration + CATEGORIES
```

## Server vs Client Components

| Component | ประเภท | เหตุผล |
|-----------|--------|--------|
| `app/page.tsx` | Client | ใช้ useState, fetch real-time |
| `app/search/page.tsx` | Server | อ่าน searchParams, เรียก API โดยตรง |
| `app/product/[id]/page.tsx` | Server | อ่าน params, เรียก API โดยตรง |
| `app/recent/page.tsx` | Client | ต้องการ localStorage |
| `Navbar.tsx` | Client | ใช้ usePathname, useRouter |
| `ProductCard.tsx` | Client | มี onClick handler |
| `SearchFilters.tsx` | Client | ใช้ useState สำหรับ slider |
| `AddToCartButton.tsx` | Client | ใช้ useState + localStorage |

## Tech Stack

- **Next.js 15** — App Router + Server/Client Components
- **TypeScript** — Type safety
- **Tailwind CSS** — Styling
- **SerpApi** — Google Shopping data (250 searches/เดือนฟรี)
- **Google Fonts** — Cormorant Garamond + DM Sans