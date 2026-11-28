# Design System & Analisis Tampilan — QuestLog

Dokumen ini menetapkan sistem desain resmi **QuestLog** yang disusun selaras dengan panduan app screen pada [SKILL.md](../.agents/skills/design-taste-frontend/SKILL.md) dan [app-screens.md](../.agents/skills/design-taste-frontend/references/app-screens.md), menggunakan style hasil deal **`true-black-flat`** (Dark App Theme).

---

## 1. Arah Desain & Keputusan Inti (`true-black-flat`)

QuestLog adalah aplikasi kerja harian (*worked in every day*) dengan dua pola penggunaan: pengecekan cepat di HP (PWA) dan sesi fokus mendalam di desktop. Karena itu, aturan **App Screens** berlaku penuh (bukan aturan landing page):

- **Style Terpilih:** `true-black-flat` (Dark)
- **The Move (Prinsip Utama):**
  1. **Elevasi dari tingkat kecerahan murni:** `#000000` (ground) → `#111111` (surface/panel) → `#2a2a2a` (raised/nested), tanpa bayangan pada kartu yang diam (*no resting shadows*).
  2. **Warna hanya untuk data & status (≤ 3% piksel):** Aksen tidak dipakai untuk tombol utama, tab aktif, atau item navigasi.
  3. **Primary Action dengan Inversi:** Tombol aksi utama adalah pill putih (`#ffffff`) dengan teks hitam (`#000000`).
  4. **Navigasi aktif lewat kecerahan teks:** Item navigasi aktif berubah dari `#949494` / `#b4b4b4` menjadi `#ffffff`, tanpa pill berwarna atau bar samping neon.
- **Identitas Produk (*QuestLog's Face*):**
  - **Satu warna data:** Discipline Lime (`#c6f24e`) — sekaligus bertindak sebagai `--positive` untuk status `DAILY CLEAR`, progress bar, dan skala intensitas heatmap 365 hari (menghindari bentrok dua warna hijau berbeda).
  - **Elemen khas (*Signature Element*):** *Cycle Progress Strip & Live Focus Countdown* — blok pertama yang langsung menjawab rasio penyelesaian siklus hari ini beserta timer fokus `tabular-nums`.
- **Aturan Larangan (*Banned Tells*):**
  - Dilarang memakai tema navy/slate (`#090d16`, `bg-slate-900`).
  - Dilarang memakai `backdrop-blur` (glassmorphism), neon glow (`shadow-cyan-*`), dan gradasi pada background, tombol, teks, atau progress bar.
  - Dilarang memakai warna violet/indigo/purple (termasuk pada badge `FLEXIBLE` atau ikon KPI).
  - Dilarang menaruh ikon di dalam kotak/lingkaran berwarna pada KPI atau card.
  - Dilarang memakai emoji di label, greeting, navigasi, atau empty state.

---

## 2. Design Tokens

Seluruh komponen UI hanya boleh mengacu pada token berikut (didefinisikan di [src/app/globals.css](../src/app/globals.css)):

```css
:root {
  color-scheme: dark;

  /* Surfaces (True Neutral Darks — No Navy/Slate) */
  --ground: #000000;
  --surface: #111111;
  --raised: #2a2a2a;
  --border: #1a1a1a;
  --rule: #161616;
  --control: #444444;

  /* Text Tiers (min 4.5:1 contrast on #000000 and #111111) */
  --text: #ffffff;
  --muted: #b4b4b4;
  --faint: #949494;

  /* Actions & Data Accent (<= 3% screen area) */
  --primary-bg: #ffffff;
  --primary-ink: #000000;
  --accent: #c6f24e;
  --positive: #c6f24e;
  --negative: #e5484d;
  --warning: #e5a93b;

  /* Semantic Pills (pale/dark tint + readable ink of same hue) */
  --pill-positive-bg: #222a10;
  --pill-positive-ink: #c6f24e;
  --pill-negative-bg: #2c1a20;
  --pill-negative-ink: #e5566f;
  --pill-warning-bg: #2b2414;
  --pill-warning-ink: #e5a93b;
  --pill-neutral-bg: #222222;
  --pill-neutral-ink: #b4b4b4;

  /* Heatmap Ramp (single hue, 5 steps) */
  --heat-0: #1a1a1a;
  --heat-1: #323d14;
  --heat-2: #5a701e;
  --heat-3: #8eb32c;
  --heat-4: #c6f24e;

  /* Geometry & Rhythm (4px base) */
  --radius-card: 16px;
  --radius-control: 999px;
  --radius-chip: 6px;
  --gap: 14px;
  --pad: 22px;
  --control-height: 36px;

  /* Typography */
  --font-sans: "Inter", system-ui, -apple-system, sans-serif;
  --fs-title: 24px;
  --fs-kpi: 24px;
  --fs-section: 16px;
  --fs-body: 14px;
  --fs-small: 12px;
}
```

### Aturan Tipografi
- **Satu Keluarga Font:** `Inter` (weights `400`, `500`, `600`) dimuat via `next/font/google`. Tidak memakai bobot `700+` secara berlebihan dan tidak memakai font monospace untuk label/caption.
- **Angka Tabular:** Wajib menerapkan `font-variant-numeric: tabular-nums` pada countdown Focus Timer (`25:00`), rasio quest (`4 / 5`), persentase (`80%`), streak (`12d`), dan seluruh sel metrik.
- **Sentence Case:** Gunakan *sentence case* untuk label dan header tabel (`12px` `--faint`), hindari label uppercase ber-tracking lebar yang berulang.

---

## 3. Struktur Shell & Responsivitas

### Desktop (`≥ 640px`) — Centred Shell / Ruled Frame
- Canvas terpusat lebar `1088px–1152px` dengan gutter seragam `24px`.
- **Top Bar (`56px`, border-b `1px solid var(--border)`):**
  - Kiri: Mark geometris QuestLog (monogram SVG polos berwarna `--text`/`--accent`, **tanpa kotak background**) + nama produk `QuestLog` + scope tanggal aktif (`2026-11-29`).
  - Tengah/Kiri: 3 tautan navigasi datar (`Quests`, `Summary`, `Settings`). Item aktif putih (`#ffffff`), non-aktif `#949494`.
  - Kanan: Indikator streak (`12d streak` dalam teks tabular netral atau pill positif jika hari ini clear).
- **Persistent Focus Bar (`<Activity />`):** Ditempatkan tepat di bawah top bar sebagai strip datar `#111111` (bukan floating card berglow).

### Mobile PWA (`390px`)
- Header ringkas `48px` menampilkan nama layar aktif (`h1`) dan streak.
- Navigasi bawah fixed (`#000000`, `border-t 1px solid var(--border)`, `padding-bottom: env(safe-area-inset-bottom)`) dengan 3 destinasi dan target sentuh minimal `44px`.
- Filter/tab quest berada dalam satu baris yang dapat di-scroll horizontal (`overflow-x-auto`) agar baris quest pertama tetap tampil di 60% atas layar.

---

## 4. Analisis & Blueprint Setiap Tampilan

### 4.1 `/` — Quest Board (`overview` + `list`)
- **Pertanyaan utama layar:** *"Berapa quest yang masih harus diselesaikan hari ini sebelum jam reset?"*
- **Blok 1 — Cycle Progress Hero Card (`#111111`, radius `16px`):**
  - Kiri: `h1` (`24px`, 600) bertuliskan jumlah selesai & target (`4 of 5 quests due`), diikuti satu subbaris ringkas (`80% complete · Reset at 04:00 WIB`).
  - Kanan: Tombol sekunder outlined `Rest Day` (`36px`, border `--control`) dan tombol utama inverted white `New Quest` (`36px`, `#ffffff` / `#000000`).
  - Bawah: Progress bar datar `6px` tinggi (`--raised` track, `--accent` `#c6f24e` fill, tanpa gradasi). Saat 100%, muncul status inline pill `--pill-positive-bg` bertuliskan `Daily Clear`.
- **Blok 2 — Focus Timer Strip (`<Activity />`):**
  - Satu baris datar `#111111`: judul `Focus session`, pemilih durasi (`15m`, `25m`, `45m`, `60m`), dropdown opsional untuk mengaitkan quest (`Link to quest`), dan tombol inverted `Start`.
  - Saat berjalan: countdown besar `24px` `tabular-nums` + tombol outlined `Cancel` + status koneksi WebSocket teks polos (`Live` / `Reconnecting`).
- **Blok 3 — Underline Tabs & Quest Checklist:**
  - Tab frekuensi (`Today`, `Daily`, `Interval`, `Weekly`, `Monthly`, `Yearly`) memakai **underline tab** di atas garis penuh `1px solid var(--border)` dengan indikator aktif `2px solid #ffffff` selebar label.
  - Daftar quest duduk langsung di atas `--ground` / `--surface` dengan pemisah baris `1px solid var(--rule)`, tinggi baris `52–60px`:
    - Kiri: Checkbox/circle toggle (`20px`, sentuh `44px`), judul quest (`14px` `--text`, dicoret `--faint` saat selesai), dan deskripsi opsional (`12px` `--muted`).
    - Kanan: Pill frekuensi netral (`--pill-neutral-bg` `#222222`, contoh: `Weekly · Flexible` — **bukan ungu**), serta aksi `Edit` / `Archive` di menu kanan (`kebab` atau ikon `14px` abu-abu).
- **Empty & Offline State:**
  - Kosong: bingkai garis putus-putus `1px dashed var(--control)` tinggi `48px` dengan satu kalimat lugas (*"No quests due in this view."*).
  - Offline: banner datar `#2b2414` teks `#e5a93b` (tanpa blur) di bagian paling atas.

### 4.2 `/summary` — Summary & Heatmap (`analytics`)
- **Pertanyaan utama layar:** *"Seberapa konsisten disiplin saya dalam 7 hari, 30 hari, dan 365 hari terakhir?"*
- **Blok 1 — Divided KPI Strip (1 Kontainer, Tanpa Icon Card):**
  - 1 kontainer `#111111` dibagi 4 kolom oleh garis `1px solid var(--border)` (2×2 di mobile):
    1. `Current streak` → `12d`
    2. `Longest streak` → `28d`
    3. `Productive days` → `64`
    4. `Focus time (365d)` → `1,420m`
  - Label `12px` `--faint` di atas angka `24px` `tabular-nums` `--text`. Tidak ada ikon di dalam kotak warna maupun sparkline.
- **Blok 2 — Period Tabs (`Weekly`, `Monthly`, `Yearly`):**
  - **Weekly:** Ringkasan rasio minggu ini (`86%`) dan delta jujur terhadap minggu lalu (`+6% vs last week` berwarna `--positive` jika naik, `--negative` jika turun, dan `--faint` untuk `0%` atau `—` jika minggu lalu kosong) + daftar quest fleksibel mingguan.
  - **Monthly:** Grid kalender 30 hari terakhir memakai 5 tingkat `--heat-0..4` + indikator Rest Day (`--pill-warning-bg` border `--warning`).
  - **Yearly:** Heatmap 365 hari satu hue (`--heat-0..4`) dengan legenda swatch kecil yang cocok persis dengan warna selnya.

### 4.3 `/settings` — Preferences & Web Push (`settings`)
- **Pertanyaan utama layar:** *"Kapan hari aktif saya di-reset dan bagaimana pengingat dikirim?"*
- **Layout 2 Kolom (Desktop `450px : 1fr`, Mobile Stack):**
  - Bagian 1 (**Cycle Preferences**): Kiri berisi judul `16px` + deskripsi `14px` `--muted` + ringkasan nilai aktif (`Asia/Jakarta · Reset 04:00`). Kanan berisi panel `#111111` dengan input `40px` (`--ground` fill, `1px solid var(--control)`), label di atas input, dan tombol Save inverted white.
  - Bagian 2 (**Web Push Notifications**): Kiri berisi penjelasan + **preview kartu notifikasi** (*"Daily Reset in 2 Hours — You still have 2 quest(s) remaining today."*). Kanan berisi kontrol opt-in `Enable Push`.
  - Bagian 3 (**Account / Destructive**): Dipisah garis `1px solid var(--border)` di paling bawah dengan tombol outlined `Sign Out` bernada `--negative`.

### 4.4 `/login` & `/register` — Auth Single-Owner
- Kartu `#111111` lebar maks `380px` di atas `#000000`, `border: 1px solid var(--border)`, tanpa blur atau kotak ikon berwarna.
- Tombol submit inverted white (`#ffffff` / `#000000`), field error memakai `--pill-negative-bg` + `--pill-negative-ink`.

---

## 5. Audit Prototype Saat Ini vs Design System Target

Tabel berikut merangkum penyesuaian yang perlu diterapkan pada kode UI saat menyelaraskan prototype dengan `design-taste-frontend`:

| File | Deviasi Saat Ini | Penyesuaian Target (`true-black-flat`) |
| --- | --- | --- |
| [globals.css](../src/app/globals.css) & [layout.tsx](../src/app/layout.tsx) | Background navy/slate (`#090d16`), belum load `Inter` via `next/font/google` | Ubah ke `#000000` + CSS tokens di §2, load `Inter` (`400/500/600`), tambah `.num` `tabular-nums` |
| [hud-shell.tsx](../src/components/hud-shell.tsx) | `backdrop-blur`, `bg-slate-900/70`, logo di kotak cyan, tab aktif cyan | Ground `#000000` solid, `1px #1a1a1a` rule, logo polos, nav aktif putih (`#fff` vs `#949494`) |
| [focus-timer-bar.tsx](../src/components/focus-timer-bar.tsx) | `shadow-cyan-950/20`, `backdrop-blur`, ikon kotak cyan, `font-mono`, tombol cyan, dot live | Panel `#111111` datar tanpa shadow/blur, `tabular-nums` `Inter`, tombol `Start` putih-hitam, selector quest |
| [quest-board.tsx](../src/components/quest-board.tsx) | Eyebrow uppercase cyan, progress bar gradient, badge `FLEXIBLE` ungu (`purple-500`), tab pill cyan | Hapus eyebrow & gradient, progress bar flat `#c6f24e`, badge netral `#222222`, underline tabs, tambah Edit Quest |
| [summary-dashboard.tsx](../src/components/summary-dashboard.tsx) | 4 KPI card terpisah dengan ikon warna (termasuk ungu), heatmap multi-hue cyan+emerald | 1 kontainer KPI terbagi garis `1px`, nol ikon KPI, heatmap satu hue `--heat-0..4`, aturan delta nol |
| [settings-panel.tsx](../src/components/settings-panel.tsx) | Tombol Save cyan, layout 1 kolom kartu slate | Layout 2 kolom, input `40px` solid, preview notifikasi Web Push, Save inverted white |
| [login/page.tsx](../src/app/login/page.tsx) & [register/page.tsx](../src/app/register/page.tsx) | `bg-slate-900/80`, kotak ikon cyan, tombol cyan | `#111111` pada `#000000`, tombol putih-hitam, tanpa kotak ikon |

---

## 6. Checklist Verifikasi Desain (Saat Implementasi UI)

Setelah menyelaraskan komponen UI dengan dokumen ini, jalankan gate dari `design-taste-frontend`:

```powershell
# 1. Lint pola terlarang (glass, gradients, banned palettes, tiny text, dll.)
node .agents/skills/design-taste-frontend/scripts/lint.mjs --app src/

# 2. Inspeksi browser real pada production build (1440, 768, 390px)
node .agents/skills/design-taste-frontend/scripts/inspect.mjs --app http://localhost:3000
```

Target: **0 FAIL** pada `lint.mjs` dan `inspect.mjs`, seluruh angka memakai `tabular-nums`, proporsi warna aksen `<= 3%`, dan tidak ada panel terpotong atau overflow horizontal pada lebar `390px`.
