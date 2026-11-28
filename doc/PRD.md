# Product Requirements Document (PRD) — QuestLog v3.1

**Working Title:** QuestLog — Discipline & Habit Tracker (Focused & Summary Edition)  
**Status:** Revisi v3.1 — No Coins/Points, Multi-Frequency Quests, Summary-First & PWA  
**Tech Stack:** Next.js 16 (App Router + PWA), Custom Node Server (`ws`), PostgreSQL + Prisma v7, Better Auth, Tailwind CSS

---

## 1. Konsep Produk — "Quest Board & Progress Summary"

QuestLog menggunakan nuansa game (**Quest Board**, **Progress Bar**, **Clear Status**, **Streak**, **Focus Timer**), namun bebas dari sistem ekonomi koin/poin agar pengguna tidak terbebani saat setup maupun pemakaian harian.

### 1.1 Struktur Quest Berdasarkan Frekuensi
Di halaman utama, quest dikelompokkan sesuai siklus waktunya:
1. **Daily Quests (Harian):** Muncul setiap hari (mis. Olahraga 20 menit, Baca 10 halaman).
2. **Interval Quests (Beberapa Hari Sekali):** Muncul setiap *N* hari sekali dihitung dari `anchorDate` (mis. Ganti sprei tiap 7 hari, Siram tanaman tiap 3 hari).
3. **Weekly Quests (Mingguan):**
   - **Mode Hari Spesifik:** Muncul pada hari tertentu (mis. Senin, Rabu, Jumat).
   - **Mode Target Mingguan (Flexible):** Muncul sepanjang minggu (`YYYY-Www`) sampai diselesaikan 1x.
4. **Monthly Quests (Bulanan):**
   - **Mode Tanggal Spesifik:** Muncul tiap tanggal tertentu (mis. tanggal 1 atau 25; disesuaikan ke hari terakhir bulan jika melebihi jumlah hari di bulan tersebut).
   - **Mode Target Bulanan (Flexible):** Muncul sepanjang bulan (`YYYY-MM`) sampai diselesaikan 1x.
5. **Yearly Quests (Tahunan):**
   - **Mode Tanggal Spesifik:** Muncul setiap bulan & tanggal tertentu (mis. 15 Agustus).
   - **Mode Target Tahunan (Flexible):** Muncul sepanjang tahun (`YYYY`) sampai diselesaikan 1x.

### 1.2 Pengganti Reward: "Summary & Clear Status"
Kepuasan psikologis dihadirkan melalui:
- **Live Daily Progress Bar:** Rasio penyelesaian quest jatuh tempo hari ini (mis. `4 / 5 Quests — 80%`).
- **Clear Banner:** Saat 100% quest jatuh tempo hari ini selesai, muncul status **DAILY CLEAR**.
- **Summary Dashboard:** Rangkuman Harian, Mingguan (perbandingan vs minggu lalu), Bulanan (kalender heatmap), dan Tahunan (heatmap 365 hari + Longest Streak + total hari produktif).
- **Ekspansi Phase 2 (Out-of-Scope MVP):** Sistem Coins/Points/Reward Shop & Money Tracking dapat ditambahkan terpisah dengan membaca data penyelesaian dari sistem ini.

---

## 2. Analisis Teknis

### 2.1 Next.js 16 & React 19
- **App Router & Server Actions:** Menangani pembuatan/pengarsipan quest, aksi centang/undo, Rest Day, dan preferensi user.
- **Cache Components (`"use cache"` + `updateTag()`):** Template quest dan data rangkuman historis di-cache dengan `cacheTag`; mutasi Server Action memanggil `updateTag()` untuk *read-your-writes* instan.
- **`proxy.ts`:** Proteksi route aplikasi di boundary server sebelum halaman dirender.
- **React 19 `<Activity />`:** Menjaga komponen Focus Timer tetap hidup di background saat user berpindah antar tab/halaman.

### 2.2 WebSocket (Server-Authoritative)
- **Live Focus Timer:** Berjalan berdasarkan waktu server (`endsAt`) sehingga tetap akurat walau tab di-refresh atau dibuka di perangkat lain.
- **Multi-Device Instant Sync:** Centang quest di satu perangkat langsung memperbarui Quest Board & Progress Bar di perangkat lain secara real-time.
- **Reset Notification:** Mengirim sinyal `system:day_changed` saat jam reset harian (`dailyResetHour`) terlewati.

### 2.3 PostgreSQL & Prisma v7
- **Fleksibilitas Jadwal (`JSONB`):** Menyimpan `scheduleConfig` untuk semua frekuensi dalam satu tabel `quests`.
- **Snapshot Rangkuman (`daily_summaries`):** Diperbarui dalam transaksi ACID yang sama saat quest dicentang, Rest Day diubah, atau Focus Session selesai.
- **Timezone-Aware:** Pergantian hari, ISO Week, bulan, dan tahun dihitung akurat berdasarkan `timezone` (default `Asia/Jakarta`) dan `dailyResetHour` (default `04:00`).

### 2.4 PWA (Installable, App Shell & Web Push)
- **Installability (`app/manifest.ts`):** `display: "standalone"`, ikon maskable 192x192 & 512x512, serta App Shortcuts.
- **Service Worker (`public/sw.js`):** Cache App Shell & aset statis + Offline Banner saat koneksi terputus (sinkronisasi data selalu server-authoritative).
- **WebSocket Lifecycle Mobile:** Mendengarkan `visibilitychange` dan `online` untuk auto-reconnect dan memanggil `state:sync`.
- **Web Push Notifications (VAPID):** Notifikasi Focus Timer selesai dan pengingat 2 jam sebelum `dailyResetHour`.

---

## 3. Functional Requirements (FR)

- **FR-01 — Autentikasi & Preferensi Waktu:** Registrasi/login (Better Auth), pengaturan `timezone` (default `Asia/Jakarta`) dan `dailyResetHour` (default `4`). Jam sebelum `dailyResetHour` dihitung sebagai bagian dari hari aktif sebelumnya.
- **FR-02 — Multi-Frequency Quest Engine:** Pembuatan quest dengan 5 tipe frekuensi (`DAILY`, `EVERY_N_DAYS`, `WEEKLY`, `MONTHLY`, `YEARLY`), aksi centang & undo pada periode aktif, serta arsip quest (`isArchived = true`) tanpa menghapus riwayat.
- **FR-03 — Progress Bar & Summary Analytics:** Live Daily Banner, serta halaman Summary dengan filter Mingguan, Bulanan, dan Tahunan (kalender heatmap & streak).
- **FR-04 — Streak & Rest Day:** Daily Streak bertambah `+1` jika seluruh quest jatuh tempo hari itu selesai (`isDailyClear`) atau hari ditandai sebagai `isRestDay`.
- **FR-05 — Focus Timer (WebSocket):** Preset 15 / 25 / 45 / 60 menit berjalan di server; sesi `COMPLETED` otomatis menambah `focusMinutes` pada `daily_summaries`.
- **FR-06 — PWA & Web Push:** Installable standalone app, bottom navigation mobile-friendly dengan `safe-area-inset`, offline banner, dan opt-in Web Push notification.

---

## 4. Desain Skema Database & `period_key`

Tabel inti PostgreSQL (beserta tabel session/account Better Auth):
1. `users`: `id`, `name`, `email`, `timezone`, `dailyResetHour`, `currentStreak`, `longestStreak`, `lastClearDate`.
2. `quests`: `id`, `userId`, `title`, `description`, `frequencyType`, `scheduleConfig` (`JSONB`), `isArchived`, `sortOrder`.
3. `quest_logs`: `id`, `questId`, `userId`, `periodKey`, `completedAt` — `UNIQUE (questId, periodKey)`.
4. `daily_summaries`: `id`, `userId`, `activeDate`, `dueCount`, `completedCount`, `focusMinutes`, `isDailyClear`, `isRestDay` — `UNIQUE (userId, activeDate)`.
5. `focus_sessions`: `id`, `userId`, `questId`, `durationSec`, `startedAt`, `endsAt`, `completedAt`, `status`.
6. `push_subscriptions`: `id`, `userId`, `endpoint`, `p256dh`, `auth`, `notifyBeforeReset`, `notifyFocusComplete`.

### Aturan Kunci `periodKey`
| Tipe Frekuensi | Format `periodKey` | Contoh |
| --- | --- | --- |
| `DAILY`, `EVERY_N_DAYS`, `WEEKLY` (Specific Days), `MONTHLY` (Specific Date), `YEARLY` (Specific Date) | `YYYY-MM-DD` | `2026-11-28` |
| `WEEKLY` (Flexible) | `YYYY-Www` (ISO Week) | `2026-W48` |
| `MONTHLY` (Flexible) | `YYYY-MM` | `2026-11` |
| `YEARLY` (Flexible) | `YYYY` | `2026` |

---

## 5. Kontrak Event WebSocket

| Arah | Event | Payload | Fungsi |
| --- | --- | --- | --- |
| Client → Server | `focus:start` | `{ questId?, durationSec }` | Memulai Focus Timer di server |
| Client → Server | `focus:cancel` | `{ sessionId }` | Membatalkan Focus Timer |
| Client → Server | `state:sync` | — | Meminta sinkronisasi state terkini |
| Server → Client | `state:sync` | `{ activeFocus?, todaySummary }` | Sinkronisasi state saat connect/reconnect |
| Server → Client | `quest:synced` | `{ questId, periodKey, completed, todaySummary }` | Update UI quest & progress bar di tab/device lain |
| Server → Client | `focus:completed` | `{ sessionId, durationMin, todaySummary }` | Notifikasi timer selesai & update menit fokus |
| Server → Client | `system:day_changed` | `{ newActiveDate }` | Trigger refresh quest board saat melewati jam reset |

---

## 6. Keputusan Arsitektur Final (Locked)

1. **Server & WebSocket:** Custom Node Server (`server.ts` menjalankan Next.js 16 + `ws` dalam satu proses & port, siap untuk VPS/Docker).
2. **Database & ORM:** PostgreSQL dengan Prisma v7 (`@prisma/adapter-pg` & `prisma.config.ts`).
3. **Autentikasi:** Better Auth dengan database session di PostgreSQL via Prisma (terintegrasi dengan `proxy.ts` dan verifikasi handshake WebSocket).
4. **Aturan Daily Clear & Streak:** Menghitung quest yang jatuh tempo hari ini (Daily + jadwal spesifik hari ini); quest fleksibel mingguan/bulanan/tahunan dihitung di rangkuman periodenya masing-masing.
5. **Cakupan PWA (MVP):** Installable PWA (`app/manifest.ts`) + Cached App Shell + Web Push Notification (VAPID) + Offline Banner (sinkronisasi data selalu server-authoritative).
6. **Gaya Visual UI:** Dark Game HUD (gelap elegan ala sistem quest, aksen cyan/emerald, dibangun dengan Tailwind CSS).
