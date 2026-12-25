"use client";

import { useEffect, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import type { MathOperationValue } from "@/lib/math-engine";

type FracMode = "ADDSUB" | "MUL" | "DIV";

interface GuideContent {
  title: string;
  steps: string[];
  svg: (step: number, fracMode: FracMode) => React.ReactNode;
}

const GUIDE_DATA: Record<MathOperationValue, GuideContent> = {
  ADD: {
    title: "Trik cepat penjumlahan (contoh: 14 + 7)",
    steps: [
      "Pisahkan dulu angka puluhan dan satuannya biar lebih ringan.",
      "Jumlahkan angka yang kecil dulu: 4 + 7 = 11.",
      "Baru gabungkan dengan puluhannya: 10 + 11 = 21.",
    ],
    svg: (step) => (
      <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
        <g className="transition-opacity duration-300 motion-reduce:transition-none" opacity={step >= 0 ? 1 : 0}>
          <rect x="24" y="34" width="90" height="44" rx="8" fill="#2a2a2a" />
          <text x="69" y="61" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="600">10</text>
          <rect
            x={step === 0 ? 122 : 138}
            y="34"
            width="44"
            height="44"
            rx="8"
            fill={step === 1 ? "#2b2414" : "#222"}
            stroke={step === 1 ? "#e5a93b" : "#444"}
            className="transition-[x,y,width,fill,stroke] duration-500 motion-reduce:transition-none"
          />
          <text x={step === 0 ? 144 : 160} y="61" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="600">4</text>
          <rect
            x={step === 0 ? 200 : step === 1 ? 190 : 122}
            y="34"
            width={step === 2 ? 96 : 44}
            height="44"
            rx="8"
            fill={step === 2 ? "#222a10" : step === 1 ? "#2b2414" : "#222"}
            stroke={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#444"}
            className="transition-[x,y,width,fill,stroke] duration-500 motion-reduce:transition-none"
          />
          <text
            x={step === 0 ? 222 : step === 1 ? 212 : 170}
            y="61"
            textAnchor="middle"
            fill={step === 2 ? "#c6f24e" : "#fff"}
            fontSize="16"
            fontWeight="600"
          >
            {step === 2 ? "= 21" : "7"}
          </text>
          {step < 2 && (
            <text x="180" y="61" textAnchor="middle" fill="#949494" fontSize="16">+</text>
          )}
          <text x="160" y="98" textAnchor="middle" fill="#b4b4b4" fontSize="12">
            {step === 0 ? "14 dipecah jadi 10 dan 4" : step === 1 ? "4 + 7 = 11" : "10 + 11 = 21"}
          </text>
        </g>
      </svg>
    ),
  },
  SUB: {
    title: "Trik cepat pengurangan (contoh: 23 − 7)",
    steps: [
      "Cari angka bulat terdekat di bawah 23, yaitu 20 (turun 3).",
      "Sisa yang belum dikurangi tinggal 7 − 3 = 4.",
      "Turun 4 lagi dari 20, ketemu 16.",
    ],
    svg: (step) => (
      <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
        <line x1="30" y1="68" x2="290" y2="68" stroke="#444" strokeWidth="2" />
        {[
          { x: 60, lbl: "16" },
          { x: 165, lbl: "20" },
          { x: 255, lbl: "23" },
        ].map((p) => (
          <g key={p.lbl}>
            <circle cx={p.x} cy="68" r="5" fill={p.lbl === "16" && step === 2 ? "#c6f24e" : p.lbl === "20" && step === 1 ? "#e5a93b" : "#fff"} />
            <text x={p.x} y="92" textAnchor="middle" fill="#b4b4b4" fontSize="13" fontWeight="600">{p.lbl}</text>
          </g>
        ))}
        <path
          d="M 255 62 Q 210 18 165 62"
          fill="none"
          stroke="#e5a93b"
          strokeWidth="2.5"
          opacity={step >= 1 ? 1 : 0.25}
          className="transition-opacity duration-300"
        />
        <text x="210" y="34" textAnchor="middle" fill="#e5a93b" fontSize="12" opacity={step >= 1 ? 1 : 0.25}>−3</text>
        <path
          d="M 165 62 Q 112 18 60 62"
          fill="none"
          stroke="#c6f24e"
          strokeWidth="2.5"
          opacity={step >= 2 ? 1 : 0.15}
          className="transition-opacity duration-300"
        />
        <text x="112" y="34" textAnchor="middle" fill="#c6f24e" fontSize="12" opacity={step >= 2 ? 1 : 0.15}>−4</text>
      </svg>
    ),
  },
  MUL: {
    title: "Trik perkalian 2 digit (contoh: 4 × 12)",
    steps: [
      "Pecah bilangan kanan jadi puluhan dan satuan: 12 = 10 + 2.",
      "Kalikan satu per satu: (4 × 10) dan (4 × 2).",
      "Jumlahkan kedua hasil kotaknya: 40 + 8 = 48.",
    ],
    svg: (step) => (
      <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
        <rect x="30" y="28" width="160" height="54" rx="8" fill={step >= 1 ? "#222a10" : "#1f1f1f"} stroke={step >= 1 ? "#c6f24e" : "#444"} className="transition-[fill,stroke] duration-300 motion-reduce:transition-none" />
        <text x="110" y="59" textAnchor="middle" fill={step >= 1 ? "#c6f24e" : "#fff"} fontSize="14" fontWeight="600">
          {step === 0 ? "4 × 10" : "40"}
        </text>
        <rect
          x={step === 0 ? 198 : 206}
          y="28"
          width="84"
          height="54"
          rx="8"
          fill={step >= 1 ? "#2b2414" : "#1f1f1f"}
          stroke={step >= 1 ? "#e5a93b" : "#444"}
          className="transition-[fill,stroke] duration-300 motion-reduce:transition-none"
        />
        <text x={step === 0 ? 240 : 248} y="59" textAnchor="middle" fill={step >= 1 ? "#e5a93b" : "#fff"} fontSize="14" fontWeight="600">
          {step === 0 ? "4 × 2" : "8"}
        </text>
        <text x="160" y="102" textAnchor="middle" fill="#b4b4b4" fontSize="12">
          {step === 2 ? "40 + 8 = 48" : step === 1 ? "Hitung tiap kotak secara terpisah" : "Pecah 12 menjadi 10 + 2"}
        </text>
      </svg>
    ),
  },
  DIV: {
    title: "Bayangkan membagi rata (contoh: 12 ÷ 3)",
    steps: [
      "Bayangkan ada 12 titik yang mau dibagi ke 3 wadah.",
      "Bagikan satu per satu sampai semua wadah terisi sama rata.",
      "Trik cepat: balik jadi perkalian — 3 × berapa supaya jadi 12? Jawabannya 4.",
    ],
    svg: (step) => (
      <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
        {[0, 1, 2].map((g) => (
          <g key={g}>
            <rect x={30 + g * 92} y="24" width="76" height="58" rx="10" fill="#1a1a1a" stroke={step === 2 ? "#c6f24e" : "#444"} />
            {[0, 1, 2, 3].map((dot) => (
              <circle
                key={dot}
                cx={52 + g * 92 + (dot % 2) * 32}
                cy={42 + Math.floor(dot / 2) * 22}
                r="6"
                fill={step === 2 ? "#c6f24e" : "#e5a93b"}
                opacity={step === 0 ? (dot < 2 ? 0.5 : 0.15) : 1}
                className="transition-[x,y,width,fill,stroke] duration-500 motion-reduce:transition-none"
              />
            ))}
          </g>
        ))}
        <text x="160" y="102" textAnchor="middle" fill="#b4b4b4" fontSize="12">
          {step === 2 ? "Tiap wadah isi 4 (3 × 4 = 12)" : step === 1 ? "Bagi sama rata ke 3 wadah" : "12 titik untuk 3 wadah"}
        </text>
      </svg>
    ),
  },
  MIXED: {
    title: "Tips cepat mode campuran",
    steps: [
      "Selalu lihat tanda operasinya dulu sebelum menghitung (+, −, ×, atau ÷).",
      "Untuk tambah/kurang: pakai angka bulat terdekat.",
      "Untuk kali/bagi: pecah puluhan & satuan, atau balik bagi jadi kali.",
    ],
    svg: (step) => (
      <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
        {["+", "−", "×", "÷"].map((sym, i) => (
          <g key={sym}>
            <rect
              x={26 + i * 70}
              y="26"
              width="58"
              height="54"
              rx="10"
              fill={step === i % 3 ? "#222a10" : "#1f1f1f"}
              stroke={step === i % 3 ? "#c6f24e" : "#444"}
              className="transition-[fill,stroke] duration-300 motion-reduce:transition-none"
            />
            <text x={55 + i * 70} y="61" textAnchor="middle" fill={step === i % 3 ? "#c6f24e" : "#fff"} fontSize="24" fontWeight="600">{sym}</text>
          </g>
        ))}
        <text x="160" y="102" textAnchor="middle" fill="#b4b4b4" fontSize="12">
          Cek simbol dulu, lalu pakai trik yang paling cepat
        </text>
      </svg>
    ),
  },
  PERCENT: {
    title: "Patokan persen inti (artinya per 100)",
    steps: [
      "100% adalah 1 batang utuh penuh.",
      "50% = setengah (bagi 2). 25% = seperempat (bagi 4).",
      "10% = bagi 10. Untuk 15%, cukup 10% ditambah setengahnya (5%).",
    ],
    svg: (step) => (
      <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
        <rect x="28" y="34" width="264" height="36" rx="8" fill="#1a1a1a" stroke="#444" />
        <rect
          x="28"
          y="34"
          width={step === 0 ? 264 : step === 1 ? 66 : 132}
          height="36"
          rx="8"
          fill={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#323d14"}
          className="transition-[x,y,width,fill,stroke] duration-500 motion-reduce:transition-none"
        />
        <text x="160" y="96" textAnchor="middle" fill="#b4b4b4" fontSize="12">
          {step === 0 ? "100% = utuh (÷ 1)" : step === 1 ? "25% = 1/4 bagian (÷ 4)" : "50% = 1/2 bagian (÷ 2)"}
        </text>
      </svg>
    ),
  },
  FRACTION: {
    title: "Cara kerja pecahan bersusun",
    steps: [
      "Tambah/Kurang: samakan ukuran potongannya (penyebut) dulu, lalu gabungkan atasnya.",
      "Kali: paling gampang — atas × atas, bawah × bawah.",
      "Bagi: balik pecahan kanan (atas jadi bawah), lalu ubah tanda jadi ×.",
    ],
    svg: (step, fracMode) => {
      if (fracMode === "MUL") {
        return (
          <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
            <text x="72" y="42" textAnchor="middle" fill="#e5a93b" fontSize="18" fontWeight="600">1</text>
            <line x1="56" y1="50" x2="88" y2="50" stroke="#fff" strokeWidth="2" />
            <text x="72" y="72" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="600">2</text>
            <text x="114" y="57" textAnchor="middle" fill="#949494" fontSize="18">×</text>
            <text x="156" y="42" textAnchor="middle" fill="#e5a93b" fontSize="18" fontWeight="600">1</text>
            <line x1="140" y1="50" x2="172" y2="50" stroke="#fff" strokeWidth="2" />
            <text x="156" y="72" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="600">3</text>
            <text x="198" y="57" textAnchor="middle" fill="#949494" fontSize="18">=</text>
            <text x="244" y="42" textAnchor="middle" fill="#c6f24e" fontSize="18" fontWeight="600">{step >= 1 ? "1" : "?"}</text>
            <line x1="224" y1="50" x2="264" y2="50" stroke="#c6f24e" strokeWidth="2" />
            <text x="244" y="72" textAnchor="middle" fill="#c6f24e" fontSize="18" fontWeight="600">{step >= 2 ? "6" : "?"}</text>
            <text x="160" y="100" textAnchor="middle" fill="#b4b4b4" fontSize="12">Atas × atas, bawah × bawah</text>
          </svg>
        );
      }
      if (fracMode === "DIV") {
        return (
          <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
            <text x="68" y="42" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="600">1</text>
            <line x1="52" y1="50" x2="84" y2="50" stroke="#fff" strokeWidth="2" />
            <text x="68" y="72" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="600">2</text>
            <text x="114" y="57" textAnchor="middle" fill={step >= 1 ? "#c6f24e" : "#e5a93b"} fontSize="20" fontWeight="600">
              {step >= 1 ? "×" : "÷"}
            </text>
            <g>
              <text x="158" y={step >= 1 ? 72 : 42} textAnchor="middle" fill="#e5a93b" fontSize="18" fontWeight="600" className="transition-[y,fill] duration-500 motion-reduce:transition-none">1</text>
              <line x1="142" y1="50" x2="174" y2="50" stroke="#e5a93b" strokeWidth="2" />
              <text x="158" y={step >= 1 ? 42 : 72} textAnchor="middle" fill="#c6f24e" fontSize="18" fontWeight="600" className="transition-[y,fill] duration-500 motion-reduce:transition-none">4</text>
            </g>
            <text x="204" y="57" textAnchor="middle" fill="#949494" fontSize="18">=</text>
            <text x="248" y="58" textAnchor="middle" fill="#c6f24e" fontSize="18" fontWeight="600">{step >= 2 ? "2" : "?"}</text>
            <text x="160" y="100" textAnchor="middle" fill="#b4b4b4" fontSize="12">
              {step === 0 ? "Awalnya bagi (÷)" : step === 1 ? "Balik pecahan kanan, ubah jadi ×" : "4/2 disederhanakan jadi 2"}
            </text>
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
          <rect x="28" y="24" width="264" height="22" rx="6" fill="#1a1a1a" stroke="#444" />
          <rect x="28" y="24" width="132" height="22" rx="6" fill="#e5a93b" />
          <rect x="28" y="54" width="264" height="22" rx="6" fill="#1a1a1a" stroke="#444" />
          <rect x="28" y="54" width="66" height="22" rx="6" fill="#c6f24e" />
          {step >= 1 && (
            <>
              <line x1="94" y1="24" x2="94" y2="76" stroke="#000" strokeWidth="2" />
              <line x1="160" y1="24" x2="160" y2="76" stroke="#000" strokeWidth="2" />
              <line x1="226" y1="24" x2="226" y2="76" stroke="#000" strokeWidth="2" />
            </>
          )}
          <text x="160" y="100" textAnchor="middle" fill="#b4b4b4" fontSize="12">
            {step === 0 ? "1/2 dan 1/4 beda ukuran potongan" : step === 1 ? "Samakan jadi /4 dulu (2/4 + 1/4)" : "Hasilnya tinggal gabung: 3/4"}
          </text>
        </svg>
      );
    },
  },
  CONVERSION: {
    title: "Hafalan emas pecahan ke persen",
    steps: [
      "Pecahan utuh 1/1 sama dengan 100%.",
      "Cukup ingat: 1/2 = 50%, 1/4 = 25%, 1/5 = 20%, 1/10 = 10%.",
      "Untuk pembilang > 1, tinggal kalikan. Contoh: 3/4 = 3 × 25% = 75%.",
    ],
    svg: (step) => (
      <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
        {[
          { lbl: "1/2 = 50%", w: 132, color: "#c6f24e" },
          { lbl: "1/4 = 25%", w: 66, color: "#e5a93b" },
          { lbl: "1/5 = 20%", w: 53, color: "#b4b4b4" },
        ].map((row, idx) => (
          <g key={row.lbl}>
            <rect x="28" y={18 + idx * 28} width="190" height="18" rx="5" fill="#1a1a1a" />
            <rect x="28" y={18 + idx * 28} width={step >= idx ? row.w * 1.4 : 0} height="18" rx="5" fill={row.color} className="transition-[x,y,width,fill,stroke] duration-500 motion-reduce:transition-none" />
            <text x="230" y={31 + idx * 28} fill="#fff" fontSize="12" fontWeight="600">{row.lbl}</text>
          </g>
        ))}
      </svg>
    ),
  },
  ORDER: {
    title: "Urutan prioritas KABATAKU (contoh: 2 + 3 × 4)",
    steps: [
      "Kalau ada tanda kurung ( ), kerjakan yang di dalam kurung dulu.",
      "Setelah itu dahulukan kali (×) atau bagi (÷) daripada tambah/kurang.",
      "Contoh: 2 + 3 × 4 → hitung 3 × 4 = 12 dulu, baru 2 + 12 = 14.",
    ],
    svg: (step) => (
      <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
        <rect x="130" y="28" width="110" height="44" rx="8" fill={step === 1 ? "#2b2414" : "transparent"} stroke={step === 1 ? "#e5a93b" : "#444"} className="transition-[fill,stroke] duration-300 motion-reduce:transition-none" />
        <text x="160" y="56" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="600">
          {step === 2 ? "2 + 12 = 14" : "2  +  3 × 4"}
        </text>
        <text x="160" y="96" textAnchor="middle" fill="#b4b4b4" fontSize="12">
          {step === 0 ? "Kurung dulu jika ada" : step === 1 ? "Kerjakan 3 × 4 = 12 dulu" : "Baru tambah 2 → 14 (bukan 20)"}
        </text>
      </svg>
    ),
  },
  NEGATIVE: {
    title: "Tanda plus & minus di garis bilangan",
    steps: [
      "Anggap 0 sebagai titik tengah. Ke kanan = tambah (+), ke kiri = kurang (−).",
      "Contoh: −4 + 9 → mulai di −4, jalan 9 langkah ke kanan → sampai di 5.",
      "Untuk perkalian: beda tanda = negatif, sama tanda = positif.",
    ],
    svg: (step) => (
      <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
        <line x1="28" y1="62" x2="292" y2="62" stroke="#444" strokeWidth="2" />
        {[
          { x: 78, lbl: "−4" },
          { x: 160, lbl: "0" },
          { x: 242, lbl: "+5" },
        ].map((p) => (
          <g key={p.lbl}>
            <circle cx={p.x} cy="62" r="5" fill={p.lbl === "+5" && step === 2 ? "#c6f24e" : p.lbl === "−4" && step === 0 ? "#e5a93b" : "#fff"} />
            <text x={p.x} y="84" textAnchor="middle" fill="#b4b4b4" fontSize="13" fontWeight="600">{p.lbl}</text>
          </g>
        ))}
        <path d="M 78 56 Q 160 12 242 56" fill="none" stroke="#c6f24e" strokeWidth="2.5" opacity={step >= 1 ? 1 : 0.2} className="transition-opacity duration-300" />
        <text x="160" y="32" textAnchor="middle" fill="#c6f24e" fontSize="12" opacity={step >= 1 ? 1 : 0.2}>+9 langkah</text>
      </svg>
    ),
  },
  POWERS: {
    title: "Pangkat 2 dan akar kuadrat",
    steps: [
      "Pangkat 2 (n²) artinya angka dikalikan dengan dirinya sendiri, contoh 4² = 4 × 4 = 16.",
      "Akar (√) adalah kebalikannya: angka berapa yang kalau dikali dirinya sendiri jadi angka di dalam akar?",
      "Contoh: √16 = 4 karena 4 × 4 = 16.",
    ],
    svg: (step) => (
      <svg viewBox="0 0 320 112" className="h-auto w-full" aria-hidden="true">
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => (
            <rect
              key={`${r}-${c}`}
              x={116 + c * 22}
              y={12 + r * 20}
              width="18"
              height="16"
              rx="3"
              fill={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#2a2a2a"}
              className="transition-colors duration-300"
            />
          ))
        )}
        <text x="160" y="106" textAnchor="middle" fill="#b4b4b4" fontSize="12">
          {step === 0 ? "Persegi sisi 4 × 4" : step === 1 ? "Total kotak: 4² = 16" : "Kebalikannya: √16 = 4"}
        </text>
      </svg>
    ),
  },
};

export function MathGuideSvg({ operation }: { operation: MathOperationValue }) {
  const [step, setStep] = useState(0);
  const [fracMode, setFracMode] = useState<FracMode>("ADDSUB");
  const [playing, setPlaying] = useState(false);

  const guide = GUIDE_DATA[operation];

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep((prev) => (prev + 1) % 3);
    }, 1800);
    return () => clearInterval(id);
  }, [playing]);

  return (
    <div className="space-y-4">
      <p className="text-xs font-medium text-[var(--muted)]">{guide.title}</p>

      {operation === "FRACTION" && (
        <div
          role="group"
          aria-label="Jenis panduan pecahan"
          className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border)] bg-[var(--ground)] p-1"
        >
          {(
            [
              { key: "ADDSUB", label: "+ / −" },
              { key: "MUL", label: "Kali (×)" },
              { key: "DIV", label: "Bagi (÷)" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={fracMode === tab.key}
              onClick={() => {
                setFracMode(tab.key);
                setStep(0);
              }}
              className={`h-8 rounded-md border text-xs font-medium transition-colors ${
                fracMode === tab.key
                  ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3">
        {guide.svg(step, fracMode)}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" role="group" aria-label="Pilih langkah">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={step === i}
              onClick={() => {
                setPlaying(false);
                setStep(i);
              }}
              className={`num h-8 w-8 rounded-lg border text-xs font-medium transition-colors ${
                step === i
                  ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (playing) setPlaying(false);
            else {
              setStep(0);
              setPlaying(true);
            }
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--control)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
        >
          {playing ? (
            <>
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Hentikan</span>
            </>
          ) : (
            <>
              <Play aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Putar animasi</span>
            </>
          )}
        </button>
      </div>

      <ol className="space-y-2 text-xs leading-relaxed">
        {guide.steps.map((text, idx) => (
          <li
            key={text}
            className={`rounded-lg px-3 py-2 transition-colors ${
              step === idx
                ? "bg-[var(--raised)] text-[var(--text)]"
                : "text-[var(--muted)]"
            }`}
          >
            <span className="num mr-1.5 font-semibold text-[var(--faint)]">
              {idx + 1}.
            </span>
            {text}
          </li>
        ))}
      </ol>
    </div>
  );
}
