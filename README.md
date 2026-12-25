# COSMIC MERGE — รวมดาวจักรวาล (PWA Web Package)

แพ็กเกจเว็บเกมพร้อมเผยแพร่จริง รองรับการติดตั้งเป็นแอปเต็มจอบนมือถือ (PWA) ทั้ง iOS และ Android

## ไฟล์ในแพ็กเกจ
- `index.html` — ตัวเกมฉบับสมบูรณ์ (พร้อม PWA meta tags + Service Worker)
- `manifest.json` — ตั้งค่าแอปมือถือ (เปิดเต็มจอแนวตั้ง + ไอคอนหน้าโฮม)
- `sw.js` — Service Worker แคชไฟล์ช่วยให้โหลดเร็วและเปิดเล่นซ้ำได้ลื่นขึ้น
- `icon-192.png`, `icon-512.png` — ไอคอนแอปความละเอียดสูง

## วิธีเอาขึ้นเว็บจริง (ฟรี)

### วิธีที่ 1: Netlify Drop (เร็วที่สุด 10 วินาที)
1. แตกไฟล์ `.zip` นี้จะได้โฟลเดอร์ `cosmic_merge_web`
2. เข้า https://app.netlify.com/drop
3. ลากโฟลเดอร์ `cosmic_merge_web` ไปวาง — ได้ลิงก์ `https://....netlify.app` พร้อมแชร์ทันที

### วิธีที่ 2: GitHub Pages (ฟรีถาวร อัปเดตง่าย)
1. สร้าง Repository ใหม่บน GitHub (เลือก Public)
2. อัปโหลดไฟล์ทั้งหมดในโฟลเดอร์นี้ (`index.html`, `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`) ไว้ที่หน้าแรกของ Repo
3. ไปที่ **Settings → Pages → Branch: `main` / `(root)` → Save**
4. รอประมาณ 1 นาที จะได้ลิงก์ `https://<username>.github.io/<repo-name>/`

## วิธีติดตั้งเป็นแอปบนมือถือ (PWA)
- **iPhone (Safari):** เปิดลิงก์เกม → กดปุ่ม **แชร์ (Share)** → เลือก **เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)**
- **Android (Chrome):** เปิดลิงก์เกม → กดจุดสามจุดมุมขวาบน → เลือก **ติดตั้งแอป / เพิ่มลงหน้าจอหลัก**
