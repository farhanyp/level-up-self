# Analisis Fitur, Skema Database & Arsitektur Auth (Single-Owner)

Dokumen ini membedah setiap fitur pada [PRD.md](./PRD.md) beserta pemetaan ke skema database PostgreSQL (Prisma v7) dan mekanisme autentikasi **Better Auth** untuk mode **Single-Owner (Superadmin Tunggal)** tanpa sistem role/permission.

---

## 1. Analisis Setiap Fitur

### FR-01: Autentikasi Single-Owner & Preferensi Waktu
- **Tujuan:** Hanya pemilik tunggal (superadmin) yang dapat mengakses QuestLog, dengan batas pergantian hari yang mengikuti zona waktu dan jam tidur/aktivitas pengguna.
- **Mekanisme:**
  - Registrasi publik otomatis terkunci setelah akun pertama (superadmin) dibuat, atau langsung di-seed via `npm run db:seed`.
  - Kolom `timezone` (default `Asia/Jakarta`) dan `dailyResetHour` (default `4`) pada tabel `users` menentukan `activeDate` (`YYYY-MM-DD`).
  - **Edge case:** Aktivitas pukul `01:30 WIB` dengan `dailyResetHour = 4` tetap dihitung masuk ke hari kemarin sehingga progres malam tidak hilang saat lewat tengah malam.

### FR-02: Multi-Frequency Quest Engine
- **Tujuan:** Mendukung kebiasaan harian hingga tahunan dalam satu struktur tabel yang fleksibel.
- **Analisis per Frekuensi:**
  1. `DAILY`: Jatuh tempo setiap hari. `periodKey = YYYY-MM-DD`.
  2. `EVERY_N_DAYS`: Jatuh tempo bila `(activeDate - anchorDate) >= 0` dan habis dibagi `intervalDays`. `periodKey = YYYY-MM-DD`.
  3. `WEEKLY`:
     - `SPECIFIC_DAYS`: Jatuh tempo pada hari ISO tertentu (`1=Senin .. 7=Minggu`). `periodKey = YYYY-MM-DD`.
     - `FLEXIBLE`: Muncul sepanjang minggu sampai dicentang 1x. `periodKey = YYYY-Www` (ISO Week).
  4. `MONTHLY`:
     - `SPECIFIC_DATE`: Jatuh tempo pada tanggal tertentu (`1..31`), otomatis clamp ke hari terakhir bulan (mis. tanggal 31 di Februari menjadi 28/29). `periodKey = YYYY-MM`.
     - `FLEXIBLE`: Target 1x per bulan. `periodKey = YYYY-MM`.
  5. `YEARLY`:
     - `SPECIFIC_DATE`: Jatuh tempo pada `month` & `day` tertentu. `periodKey = YYYY-MM-DD`.
     - `FLEXIBLE`: Target 1x per tahun. `periodKey = YYYY`.
- **Undo & Arsip:**
  - Centang/Undo menambah atau menghapus baris pada `quest_logs` berdasarkan kunci unik `(questId, periodKey)`.
  - Arsip menggunakan soft-delete (`isArchived = true`) agar histori `quest_logs` dan `daily_summaries` masa lalu tetap utuh.

### FR-03: Live Progress Bar & Summary Analytics
- **Tujuan:** Memberikan kepuasan pencapaian tanpa ekonomi koin/poin.
- **Mekanisme:**
  - Setiap perubahan pada `quest_logs`, `daily_summaries` dihitung ulang dalam transaksi ACID yang sama (`dueCount`, `completedCount`, `isDailyClear`).
  - Halaman `/summary` membaca `daily_summaries` (maksimal 365 hari terakhir) untuk menampilkan:
    - Rasio mingguan & perbandingan terhadap minggu sebelumnya.
    - Kalender bulanan & heatmap 365 hari.
    - Status quest fleksibel mingguan/bulanan/tahunan.

### FR-04: Streak & Rest Day
- **Tujuan:** Menjaga konsistensi jangka panjang tanpa menghukum user saat sakit/istirahat.
- **Mekanisme:**
  - Suatu hari dianggap *qualified* jika `isDailyClear = true` (100% quest jatuh tempo hari itu selesai) **atau** `isRestDay = true`.
  - `currentStreak` dihitung mundur dari `activeDate` (atau `activeDate - 1` jika hari ini belum selesai) selama hari-hari sebelumnya *qualified*.
  - `longestStreak` diperbarui otomatis dengan `Math.max(longestStreak, currentStreak)`.

### FR-05: Server-Authoritative Focus Timer (WebSocket)
- **Tujuan:** Timer fokus tetap akurat walau tab di-refresh, ditutup, atau dibuka dari HP & desktop bersamaan.
- **Mekanisme:**
  - Saat `focus:start`, server menyimpan `startedAt` dan `endsAt` di tabel `focus_sessions` (`status = RUNNING`) serta menjadwalkan timer di memori `ws-hub`.
  - Jika server restart, `ws-hub.init()` me-rehydrate seluruh sesi `RUNNING` dari database.
  - Saat selesai, status menjadi `COMPLETED` dan `focusMinutes` pada `daily_summaries` bertambah secara atomik.

### FR-06: PWA, Offline Banner & Web Push (VAPID)
- **Tujuan:** Aplikasi dapat di-install seperti native app dan mengirim pengingat meski sedang di-minimize.
- **Mekanisme:**
  - `app/manifest.ts` + `public/sw.js` meng-cache App Shell dan menampilkan banner offline saat koneksi terputus.
  - Tabel `push_subscriptions` menyimpan endpoint VAPID per perangkat untuk notifikasi Focus Timer selesai dan pengingat 2 jam sebelum `dailyResetHour`.

---

## 2. Desain Skema Database PostgreSQL (Tanpa Role/Permission)

Karena pengguna saat ini hanya **1 orang (superadmin)**, skema tidak menyertakan tabel/kolom `role` atau `permission`. Seluruh data terikat langsung ke `userId` milik akun utama.

```mermaid
erDiagram
    users ||--o{ sessions : has
    users ||--o{ accounts : has
    users ||--o{ quests : owns
    users ||--o{ quest_logs : records
    users ||--o{ daily_summaries : aggregates
    users ||--o{ focus_sessions : runs
    users ||--o{ push_subscriptions : subscribes
    quests ||--o{ quest_logs : logs
    quests ||--o{ focus_sessions : linked_to

    users {
        string id PK
        string name
        string email UK
        boolean emailVerified
        string timezone
        int dailyResetHour
        int currentStreak
        int longestStreak
        string lastClearDate
    }

    quests {
        string id PK
        string userId FK
        string title
        string description
        enum frequencyType
        jsonb scheduleConfig
        boolean isArchived
        int sortOrder
    }

    quest_logs {
        string id PK
        string questId FK
        string userId FK
        string periodKey
        datetime completedAt
    }

    daily_summaries {
        string id PK
        string userId FK
        string activeDate
        int dueCount
        int completedCount
        int focusMinutes
        boolean isDailyClear
        boolean isRestDay
    }

    focus_sessions {
        string id PK
        string userId FK
        string questId FK
        int durationSec
        datetime startedAt
        datetime endsAt
        datetime completedAt
        enum status
    }

    push_subscriptions {
        string id PK
        string userId FK
        string endpoint UK
        string p256dh
        string auth
        boolean notifyBeforeReset
        boolean notifyFocusComplete
    }
```

### Detail Tabel & Constraint
1. **`users` + (`sessions`, `accounts`, `verifications`)**:
   - Dikelola oleh Better Auth + Prisma Adapter.
   - Kolom tambahan domain: `timezone`, `dailyResetHour`, `currentStreak`, `longestStreak`, `lastClearDate`.
2. **`quests`**:
   - Index `@@index([userId, isArchived])` untuk query cepat daftar quest aktif.
   - `scheduleConfig` bertipe `Json` (`JSONB` di PostgreSQL).
3. **`quest_logs`**:
   - `@@unique([questId, periodKey])` mencegah duplikasi centang pada periode yang sama.
   - `@@index([userId, periodKey])` mempercepat lookup status quest hari/minggu/bulan/tahun ini.
4. **`daily_summaries`**:
   - `@@unique([userId, activeDate])` menyimpan snapshot harian untuk loading cepat kalender heatmap & statistik.
5. **`focus_sessions`**:
   - `@@index([userId, status])` untuk mencari sesi `RUNNING` saat connect/reconnect WebSocket.
6. **`push_subscriptions`**:
   - `endpoint` bersifat `@unique` agar perangkat yang sama tidak terdaftar ganda.

---

## 3. Arsitektur Auth (Single-Owner Superadmin)

1. **Better Auth + Database Session:**
   - Menggunakan cookie session (`better-auth.session_token`) yang tersimpan di tabel `sessions` PostgreSQL.
2. **Proteksi Multi-Layer:**
   - **HTTP Boundary ([src/proxy.ts](../src/proxy.ts)):** Memverifikasi session sebelum halaman app (`/`, `/summary`, `/settings`) dirender.
   - **Server Actions & API ([src/actions/quest-actions.ts](../src/actions/quest-actions.ts)):** Memanggil `auth.api.getSession({ headers })` di setiap mutasi.
   - **WebSocket Handshake ([server.ts](../server.ts)):** Memverifikasi cookie header saat event HTTP `upgrade` ke `/ws`; menolak dengan `401 Unauthorized` jika tidak valid.
3. **Single-Owner Registration Lock ([src/lib/auth.ts](../src/lib/auth.ts)):**
   - Hook `databaseHooks.user.create.before` menolak pendaftaran user baru apabila sudah ada user di tabel `users` (kecuali `ALLOW_PUBLIC_SIGNUP="true"`).
   - Akun superadmin dibuat satu kali via `npm run db:seed` ([prisma/seed.ts](../prisma/seed.ts)) menggunakan kredensial dari `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`), atau lewat halaman `/register` saat database masih kosong.
