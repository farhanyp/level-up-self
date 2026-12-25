"use client";

import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { MathOperationValue } from "@/lib/math-engine";
import { Fraction } from "./math-fraction";

type FracMode = "ADDSUB" | "MUL" | "DIV";

interface GuideScene {
  exampleLabel: React.ReactNode;
  steps: string[];
  answerTip?: string;
  render: (step: number) => React.ReactNode;
}

const DOT_SOURCE = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  sx: 102 + (i % 6) * 26,
  sy: 24 + Math.floor(i / 6) * 18,
  basket: i % 3,
  slot: Math.floor(i / 3),
}));

const GUIDE_SCENES: Record<Exclude<MathOperationValue, "FRACTION">, GuideScene> = {
  ADD: {
    exampleLabel: <span className="num">Contoh soal: 18 + 7 = ?</span>,
    steps: [
      "Pecah 18 jadi puluhan (10) dan satuan (8) biar gampang dihitung.",
      "Gabungkan angka kecilnya dulu: 8 + 7 = 15.",
      "Terakhir satukan dengan puluhannya: 10 + 15 = 25.",
    ],
    render: (step) => (
      <svg viewBox="0 0 340 140" className="h-auto w-full" aria-hidden="true">
        {/* Top expression */}
        <text x="170" y="22" textAnchor="middle" fill="#949494" fontSize="12" fontWeight="500">
          {step === 0 ? "Pecah 18 → 10 + 8" : step === 1 ? "Jumlahkan satuan dulu" : "Gabungkan hasil akhir"}
        </text>

        {/* Tens block: 10 */}
        <g
          className="svg-move"
          style={{ transform: step === 2 ? "translate(28px, 6px)" : "translate(0px, 0px)" }}
        >
          <rect
            x="24"
            y="44"
            width="86"
            height="48"
            rx="10"
            fill={step === 2 ? "#222a10" : "#1f1f1f"}
            stroke={step === 2 ? "#c6f24e" : "#444"}
            strokeWidth="1.5"
            className="svg-move"
          />
          <text x="67" y="74" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="600">
            10
          </text>
        </g>

        {/* Plus sign between 10 and 8/15 */}
        <text
          x={step === 2 ? 152 : 124}
          y="74"
          textAnchor="middle"
          fill="#949494"
          fontSize="18"
          className="svg-move"
        >
          +
        </text>

        {/* Ones block: 8 */}
        <g
          className="svg-move"
          style={{
            transform:
              step === 1
                ? "translate(26px, 0px)"
                : step === 2
                  ? "translate(32px, 6px)"
                  : "translate(0px, 0px)",
            opacity: step === 2 ? 0 : 1,
          }}
        >
          <rect
            x="138"
            y="44"
            width="54"
            height="48"
            rx="10"
            fill={step === 1 ? "#2b2414" : "#1f1f1f"}
            stroke={step === 1 ? "#e5a93b" : "#444"}
            strokeWidth="1.5"
            className="svg-move"
          />
          <text x="165" y="74" textAnchor="middle" fill={step === 1 ? "#e5a93b" : "#fff"} fontSize="20" fontWeight="600">
            8
          </text>
        </g>

        {/* Plus sign between 8 and 7 */}
        <text
          x="212"
          y="74"
          textAnchor="middle"
          fill="#949494"
          fontSize="18"
          opacity={step === 0 ? 1 : 0}
          className="svg-move"
        >
          +
        </text>

        {/* 7 block -> merges into 15 */}
        <g
          className="svg-move"
          style={{
            transform:
              step === 1
                ? "translate(-14px, 0px)"
                : step === 2
                  ? "translate(-64px, 6px)"
                  : "translate(0px, 0px)",
          }}
        >
          <rect
            x="232"
            y="44"
            width={step >= 1 ? 66 : 54}
            height="48"
            rx="10"
            fill={step === 2 ? "#222a10" : step === 1 ? "#2b2414" : "#1f1f1f"}
            stroke={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#444"}
            strokeWidth="1.5"
            className="svg-move"
          />
          <text
            x={step >= 1 ? 265 : 259}
            y="74"
            textAnchor="middle"
            fill={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#fff"}
            fontSize="20"
            fontWeight="600"
          >
            {step >= 1 ? "15" : "7"}
          </text>
        </g>

        {/* Final result badge */}
        {step === 2 && (
          <g className="svg-pop">
            <text x="170" y="122" textAnchor="middle" fill="#c6f24e" fontSize="16" fontWeight="700">
              10 + 15 = 25
            </text>
          </g>
        )}
        {step === 1 && (
          <g className="svg-pop">
            <path d="M 190 96 Q 222 114 252 96" fill="none" stroke="#e5a93b" strokeWidth="2" pathLength="1" className="svg-draw" />
            <text x="222" y="122" textAnchor="middle" fill="#e5a93b" fontSize="12" fontWeight="600">
              8 + 7 = 15
            </text>
          </g>
        )}
        {step === 0 && (
          <text x="170" y="122" textAnchor="middle" fill="#b4b4b4" fontSize="12">
            18 = 10 + 8
          </text>
        )}
      </svg>
    ),
  },

  SUB: {
    exampleLabel: <span className="num">Contoh soal: 23 − 7 = ?</span>,
    steps: [
      "Mulai di 23. Cari angka bulat terdekat di bawahnya, yaitu 20 (mundur 3).",
      "Pecah 7 jadi 3 + 4. Sisa yang masih harus dikurangi tinggal 4.",
      "Mundur 4 lagi dari 20, langsung ketemu 16.",
    ],
    render: (step) => (
      <svg viewBox="0 0 340 140" className="h-auto w-full" aria-hidden="true">
        <line x1="28" y1="88" x2="312" y2="88" stroke="#444" strokeWidth="2" />
        {/* Tick points */}
        {[
          { x: 64, lbl: "16" },
          { x: 178, lbl: "20" },
          { x: 274, lbl: "23" },
        ].map((p) => (
          <g key={p.lbl}>
            <line x1={p.x} y1="82" x2={p.x} y2="94" stroke="#666" strokeWidth="2" />
            <text
              x={p.x}
              y="114"
              textAnchor="middle"
              fill={
                p.lbl === "16" && step === 2
                  ? "#c6f24e"
                  : p.lbl === "20" && step === 1
                    ? "#e5a93b"
                    : "#b4b4b4"
              }
              fontSize="14"
              fontWeight="600"
            >
              {p.lbl}
            </text>
          </g>
        ))}

        {/* Jump 1: 23 -> 20 (-3) */}
        {step >= 1 && (
          <g key="jump1">
            <path
              d="M 274 82 Q 226 26 178 82"
              fill="none"
              stroke="#e5a93b"
              strokeWidth="2.5"
              strokeLinecap="round"
              pathLength="1"
              className="svg-draw"
            />
            <text x="226" y="42" textAnchor="middle" fill="#e5a93b" fontSize="13" fontWeight="600">
              −3
            </text>
          </g>
        )}

        {/* Jump 2: 20 -> 16 (-4) */}
        {step >= 2 && (
          <g key="jump2">
            <path
              d="M 178 82 Q 121 26 64 82"
              fill="none"
              stroke="#c6f24e"
              strokeWidth="2.5"
              strokeLinecap="round"
              pathLength="1"
              className="svg-draw"
            />
            <text x="121" y="42" textAnchor="middle" fill="#c6f24e" fontSize="13" fontWeight="600">
              −4
            </text>
          </g>
        )}

        {/* Moving marker dot */}
        <circle
          cx="274"
          cy="88"
          r="7"
          fill={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#fff"}
          className="svg-move"
          style={{
            transform:
              step === 2
                ? "translateX(-210px)"
                : step === 1
                  ? "translateX(-96px)"
                  : "translateX(0px)",
          }}
        />

        <text x="170" y="132" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize="12" fontWeight={step === 2 ? "600" : "400"}>
          {step === 0
            ? "Pecah 7 = 3 + 4, mulai dari 23"
            : step === 1
              ? "23 − 3 = 20 (sisa −4 lagi)"
              : "20 − 4 = 16"}
        </text>
      </svg>
    ),
  },

  MUL: {
    exampleLabel: <span className="num">Contoh soal: 4 × 12 = ?</span>,
    steps: [
      "Pecah bilangan kanan jadi puluhan dan satuan: 12 = 10 + 2.",
      "Hitung masing-masing kotak: 4 × 10 = 40 dan 4 × 2 = 8.",
      "Jumlahkan hasil kedua kotak: 40 + 8 = 48.",
    ],
    render: (step) => (
      <svg viewBox="0 0 340 140" className="h-auto w-full" aria-hidden="true">
        <text x="20" y="64" textAnchor="middle" fill="#b4b4b4" fontSize="14" fontWeight="600">
          4
        </text>
        <text x="128" y="24" textAnchor="middle" fill="#b4b4b4" fontSize="13">
          {step === 0 ? "10" : "4 × 10"}
        </text>
        <text x={step >= 1 ? 264 : 254} y="24" textAnchor="middle" fill="#b4b4b4" fontSize="13" className="svg-move">
          {step === 0 ? "2" : "4 × 2"}
        </text>

        {/* Big block: 4 x 10 = 40 */}
        <g>
          <rect
            x="40"
            y="34"
            width="174"
            height="58"
            rx="10"
            fill={step >= 1 ? "#222a10" : "#1f1f1f"}
            stroke={step >= 1 ? "#c6f24e" : "#444"}
            strokeWidth="1.5"
            className="svg-move"
          />
          <text x="127" y="69" textAnchor="middle" fill={step >= 1 ? "#c6f24e" : "#fff"} fontSize="22" fontWeight="600">
            {step === 0 ? "4 × 10" : "40"}
          </text>
        </g>

        {/* Small block: 4 x 2 = 8 (slides slightly apart on split, merges on sum) */}
        <g
          className="svg-move"
          style={{
            transform:
              step === 1
                ? "translateX(12px)"
                : step === 2
                  ? "translateX(-2px)"
                  : "translateX(0px)",
          }}
        >
          <rect
            x="220"
            y="34"
            width="84"
            height="58"
            rx="10"
            fill={step >= 1 ? "#2b2414" : "#1f1f1f"}
            stroke={step >= 1 ? "#e5a93b" : "#444"}
            strokeWidth="1.5"
            className="svg-move"
          />
          <text x="262" y="69" textAnchor="middle" fill={step >= 1 ? "#e5a93b" : "#fff"} fontSize="22" fontWeight="600">
            {step === 0 ? "4 × 2" : "8"}
          </text>
        </g>

        <text
          x="170"
          y="122"
          textAnchor="middle"
          fill={step === 2 ? "#c6f24e" : "#b4b4b4"}
          fontSize={step === 2 ? "16" : "12"}
          fontWeight={step === 2 ? "700" : "400"}
        >
          {step === 0
            ? "12 dipecah jadi kotak 10 dan 2"
            : step === 1
              ? "4 × 10 = 40   dan   4 × 2 = 8"
              : "40 + 8 = 48"}
        </text>
      </svg>
    ),
  },

  DIV: {
    exampleLabel: <span className="num">Contoh soal: 12 ÷ 3 = ?</span>,
    steps: [
      "Ada 12 titik yang akan dibagi rata ke dalam 3 wadah.",
      "Bagikan satu per satu sampai semua titik habis di 3 wadah.",
      "Setiap wadah berisi 4 titik. Cek balik: 3 × 4 = 12.",
    ],
    render: (step) => (
      <svg viewBox="0 0 340 144" className="h-auto w-full" aria-hidden="true">
        {/* 3 baskets */}
        {[0, 1, 2].map((b) => (
          <g key={b}>
            <rect
              x={36 + b * 96}
              y="66"
              width="78"
              height="52"
              rx="10"
              fill={step === 2 ? "#222a10" : "#181818"}
              stroke={step === 2 ? "#c6f24e" : "#444"}
              strokeWidth="1.5"
              className="svg-move"
            />
            {step === 2 && (
              <text x={75 + b * 96} y="136" textAnchor="middle" fill="#c6f24e" fontSize="12" fontWeight="600">
                4
              </text>
            )}
          </g>
        ))}

        {/* 12 dots physically move from top pool into the 3 baskets */}
        {DOT_SOURCE.map((d) => {
          const tx = 58 + d.basket * 96 + (d.slot % 2) * 34;
          const ty = 82 + Math.floor(d.slot / 2) * 20;
          const dx = step >= 1 ? tx - d.sx : 0;
          const dy = step >= 1 ? ty - d.sy : 0;
          return (
            <circle
              key={d.id}
              cx={d.sx}
              cy={d.sy}
              r="5.5"
              fill={step === 2 ? "#c6f24e" : "#e5a93b"}
              className="svg-move"
              style={{
                transform: `translate(${dx}px, ${dy}px)`,
                transitionDelay: step === 1 ? `${d.id * 45}ms` : "0ms",
              }}
            />
          );
        })}

        {step >= 1 && (
          <text x="170" y="34" textAnchor="middle" fill="#b4b4b4" fontSize="12">
            {step === 1 ? "Bagi rata ke 3 wadah..." : "12 ÷ 3 = 4   (karena 3 × 4 = 12)"}
          </text>
        )}
      </svg>
    ),
  },

  MIXED: {
    exampleLabel: <span className="num">Strategi cepat mode Campuran</span>,
    steps: [
      "Langkah pertama: cek simbolnya dulu (+, −, ×, atau ÷), jangan langsung menebak.",
      "Tambah / kurang → pakai angka bulat terdekat. Kali → pecah puluhan & satuan.",
      "Bagi → balik jadi perkalian agar jauh lebih cepat di kepala.",
    ],
    render: (step) => (
      <svg viewBox="0 0 340 132" className="h-auto w-full" aria-hidden="true">
        {[
          { sym: "+", ex: "18+7", active: step === 1 },
          { sym: "−", ex: "23−7", active: step === 1 },
          { sym: "×", ex: "4×12", active: step === 1 },
          { sym: "÷", ex: "12÷3", active: step === 2 },
        ].map((item, i) => (
          <g key={item.sym} className="svg-move" style={{ opacity: step === 0 || item.active ? 1 : 0.4 }}>
            <rect
              x={22 + i * 76}
              y="26"
              width="66"
              height="68"
              rx="12"
              fill={item.active ? "#222a10" : "#1f1f1f"}
              stroke={item.active ? "#c6f24e" : step === 0 ? "#e5a93b" : "#444"}
              strokeWidth="1.5"
              className="svg-move"
            />
            <text x={55 + i * 76} y="60" textAnchor="middle" fill={item.active ? "#c6f24e" : "#fff"} fontSize="26" fontWeight="600">
              {item.sym}
            </text>
            <text x={55 + i * 76} y="82" textAnchor="middle" fill="#b4b4b4" fontSize="11">
              {item.ex}
            </text>
          </g>
        ))}
        <text x="170" y="118" textAnchor="middle" fill="#b4b4b4" fontSize="12">
          {step === 0
            ? "Lihat tandanya dulu sebelum mulai menghitung"
            : step === 1
              ? "Pecah puluhan untuk +, −, ×"
              : "Ubah ÷ jadi pertanyaan perkalian balik"}
        </text>
      </svg>
    ),
  },

  PERCENT: {
    exampleLabel: <span className="num">Contoh soal: 25% × 80 = ?</span>,
    steps: [
      "Bayangkan seluruh angka 80 sebagai satu batang penuh (100%).",
      "Karena 25% adalah seperempat dari 100%, potong batang jadi 4 bagian sama besar.",
      "80 ÷ 4 = 20 per kotak. Ambil 1 kotak (25%), jadi hasilnya 20.",
    ],
    render: (step) => (
      <svg viewBox="0 0 340 140" className="h-auto w-full" aria-hidden="true">
        <text x="170" y="24" textAnchor="middle" fill="#b4b4b4" fontSize="12">
          {step === 0 ? "1 batang penuh = 80 (100%)" : step === 1 ? "25% = 1/4 → bagi jadi 4 bagian" : "1 bagian = 80 ÷ 4 = 20"}
        </text>

        {/* Full bar */}
        <rect x="28" y="40" width="284" height="48" rx="10" fill="#1a1a1a" stroke="#444" strokeWidth="1.5" />

        {/* 4 quarters */}
        {[0, 1, 2, 3].map((q) => (
          <g key={q}>
            <rect
              x={28 + q * 71}
              y="40"
              width="71"
              height="48"
              rx={q === 0 || q === 3 ? 8 : 0}
              fill={q === 0 && step >= 1 ? (step === 2 ? "#c6f24e" : "#e5a93b") : "#1f1f1f"}
              opacity={q === 0 && step >= 1 ? 0.92 : step === 0 ? 0.35 : 0.7}
              stroke="#000"
              strokeWidth={step >= 1 ? 2 : 0}
              className="svg-move"
            />
            {step >= 1 && (
              <text
                x={63.5 + q * 71}
                y="70"
                textAnchor="middle"
                fill={q === 0 ? "#000" : "#b4b4b4"}
                fontSize="15"
                fontWeight="700"
              >
                {step === 2 ? "20" : "25%"}
              </text>
            )}
          </g>
        ))}

        {step === 0 && (
          <text x="170" y="70" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="600">
            80 (100%)
          </text>
        )}

        <text x="170" y="118" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize={step === 2 ? "15" : "12"} fontWeight={step === 2 ? "700" : "400"}>
          {step === 0 ? "Patokan: 50% = ÷2 · 25% = ÷4 · 10% = ÷10" : step === 1 ? "Total 4 kotak sama rata" : "25% × 80 = 20"}
        </text>
      </svg>
    ),
  },

  CONVERSION: {
    exampleLabel: (
      <span className="inline-flex items-center gap-1.5">
        <span>Contoh soal:</span>
        <Fraction numerator={3} denominator={4} size="sm" />
        <span className="num">= ?%</span>
      </span>
    ),
    steps: [
      "1 utuh (4/4) sama dengan 100%, jadi tiap 1/4 bernilai 25%.",
      "Lihat pembilangnya (angka atas): ada 3 potong.",
      "Kalikan: 3 × 25% = 75%. Ketik angkanya saja: 75.",
    ],
    answerTip: "Cukup ketik angka persennya saja (tanpa simbol %).",
    render: (step) => (
      <svg viewBox="0 0 340 140" className="h-auto w-full" aria-hidden="true">
        {[0, 1, 2, 3].map((q) => {
          const filled = q < 3 && (step === 2 || (step === 1 && q < 3) || (step === 0 && q === 0));
          return (
            <g key={q}>
              <rect
                x={28 + q * 71}
                y="38"
                width="67"
                height="48"
                rx="8"
                fill={filled ? (step === 2 ? "#c6f24e" : "#e5a93b") : "#1a1a1a"}
                stroke={filled ? "transparent" : "#444"}
                strokeWidth="1.5"
                className="svg-move"
                style={{ transitionDelay: filled ? `${q * 110}ms` : "0ms" }}
              />
              <text
                x={61.5 + q * 71}
                y="67"
                textAnchor="middle"
                fill={filled ? "#000" : "#949494"}
                fontSize="14"
                fontWeight="700"
              >
                25%
              </text>
            </g>
          );
        })}
        <text x="170" y="118" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize={step === 2 ? "15" : "12"} fontWeight={step === 2 ? "700" : "400"}>
          {step === 0 ? "1/4 bagian = 25% (100% ÷ 4)" : step === 1 ? "Ambil 3 kotak (3/4)" : "25% + 25% + 25% = 75%"}
        </text>
      </svg>
    ),
  },

  ORDER: {
    exampleLabel: <span className="num">Contoh soal: 2 + 3 × 4 = ?</span>,
    steps: [
      "Cek urutan prioritas: Kurung ( ) dulu, lalu Kali/Bagi (× ÷), terakhir Tambah/Kurang.",
      "Kerjakan 3 × 4 dulu sehingga berubah jadi 12 (jangan 2 + 3 dulu!).",
      "Baru tambahkan: 2 + 12 = 14 (bukan 20).",
    ],
    render: (step) => (
      <svg viewBox="0 0 340 140" className="h-auto w-full" aria-hidden="true">
        {/* Highlight box on 3 x 4 */}
        <rect
          x={step === 2 ? 124 : 138}
          y="34"
          width={step === 2 ? 96 : 112}
          height="50"
          rx="10"
          fill={step === 1 ? "#2b2414" : step === 2 ? "#222a10" : "#181818"}
          stroke={step === 1 ? "#e5a93b" : step === 2 ? "#c6f24e" : "#444"}
          strokeWidth="1.5"
          className="svg-move"
        />

        <text
          x={step === 2 ? 92 : 96}
          y="67"
          textAnchor="middle"
          fill="#fff"
          fontSize="26"
          fontWeight="600"
          className="svg-move"
        >
          {step === 2 ? "2 +" : "2  +"}
        </text>

        <text
          x={step === 2 ? 172 : 194}
          y="67"
          textAnchor="middle"
          fill={step === 1 ? "#e5a93b" : step === 2 ? "#c6f24e" : "#fff"}
          fontSize="26"
          fontWeight="700"
          className="svg-move"
        >
          {step === 2 ? "12" : "3 × 4"}
        </text>

        {step === 2 && (
          <text x="256" y="67" textAnchor="middle" fill="#c6f24e" fontSize="26" fontWeight="700" className="svg-pop">
            = 14
          </text>
        )}

        <text x="170" y="116" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize="12" fontWeight={step === 2 ? "600" : "400"}>
          {step === 0
            ? "Prioritas: ( )  →  × / ÷  →  + / −"
            : step === 1
              ? "Hitung 3 × 4 = 12 lebih dulu"
              : "2 + 12 = 14  (bukan 5 × 4 = 20)"}
        </text>
      </svg>
    ),
  },

  NEGATIVE: {
    exampleLabel: <span className="num">Contoh soal: −4 + 9 = ?</span>,
    steps: [
      "Mulai di posisi −4 (sebelah kiri titik 0).",
      "Tambah (+) berarti jalan ke kanan: naik +4 sampai 0, lalu sisa +5 lagi.",
      "Berhenti di +5. (Untuk perkalian: sama tanda = +, beda tanda = −.)",
    ],
    answerTip: "Gunakan tombol ± di papan angka (atau tanda - di keyboard) untuk jawaban negatif.",
    render: (step) => (
      <svg viewBox="0 0 340 140" className="h-auto w-full" aria-hidden="true">
        <line x1="28" y1="88" x2="312" y2="88" stroke="#444" strokeWidth="2" />
        {[
          { x: 74, lbl: "−4" },
          { x: 162, lbl: "0" },
          { x: 266, lbl: "+5" },
        ].map((p) => (
          <g key={p.lbl}>
            <line x1={p.x} y1="82" x2={p.x} y2="94" stroke="#666" strokeWidth="2" />
            <text
              x={p.x}
              y="114"
              textAnchor="middle"
              fill={
                p.lbl === "+5" && step === 2
                  ? "#c6f24e"
                  : p.lbl === "−4" && step === 0
                    ? "#e5a93b"
                    : "#b4b4b4"
              }
              fontSize="14"
              fontWeight="600"
            >
              {p.lbl}
            </text>
          </g>
        ))}

        {/* Jump -4 -> 0 (+4) */}
        {step >= 1 && (
          <g key="neg-j1">
            <path d="M 74 82 Q 118 32 162 82" fill="none" stroke="#e5a93b" strokeWidth="2.5" pathLength="1" className="svg-draw" />
            <text x="118" y="48" textAnchor="middle" fill="#e5a93b" fontSize="12" fontWeight="600">+4</text>
          </g>
        )}

        {/* Jump 0 -> +5 (+5) */}
        {step >= 2 && (
          <g key="neg-j2">
            <path d="M 162 82 Q 214 32 266 82" fill="none" stroke="#c6f24e" strokeWidth="2.5" pathLength="1" className="svg-draw" />
            <text x="214" y="48" textAnchor="middle" fill="#c6f24e" fontSize="12" fontWeight="600">+5</text>
          </g>
        )}

        {/* Moving marker */}
        <circle
          cx="74"
          cy="88"
          r="7"
          fill={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#fff"}
          className="svg-move"
          style={{
            transform:
              step === 2
                ? "translateX(192px)"
                : step === 1
                  ? "translateX(88px)"
                  : "translateX(0px)",
          }}
        />

        <text x="170" y="132" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize="12" fontWeight={step === 2 ? "600" : "400"}>
          {step === 0
            ? "Berdiri di −4, akan melangkah 9 ke kanan"
            : step === 1
              ? "−4 + 4 = 0 (sisa +5 langkah lagi)"
              : "0 + 5 = 5"}
        </text>
      </svg>
    ),
  },

  POWERS: {
    exampleLabel: <span className="num">Contoh soal: 4² dan √16</span>,
    steps: [
      "4² artinya persegi dengan sisi 4 × 4 kotak.",
      "Hitung seluruh kotaknya: 4 × 4 = 16, jadi 4² = 16.",
      "Akar (√16) adalah kebalikannya: panjang 1 sisinya = 4.",
    ],
    render: (step) => (
      <svg viewBox="0 0 340 144" className="h-auto w-full" aria-hidden="true">
        {/* Side labels */}
        <text x="108" y="64" textAnchor="end" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize="14" fontWeight="700">4</text>
        <text x="166" y="14" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize="14" fontWeight="700">4</text>

        {/* 4x4 grid */}
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => {
            const delay = (r * 4 + c) * 28;
            const highlightEdge = step === 2 && (r === 0 || c === 0);
            return (
              <rect
                key={`${r}-${c}`}
                x={120 + c * 24}
                y={22 + r * 22}
                width="20"
                height="18"
                rx="4"
                fill={
                  highlightEdge
                    ? "#c6f24e"
                    : step === 1
                      ? "#e5a93b"
                      : step === 2
                        ? "#222a10"
                        : "#262626"
                }
                className="svg-move"
                style={{ transitionDelay: `${delay}ms` }}
              />
            );
          })
        )}

        <text x="170" y="132" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize="13" fontWeight={step === 2 ? "700" : "400"}>
          {step === 0
            ? "Persegi 4 baris × 4 kolom"
            : step === 1
              ? "Total 16 kotak → 4² = 16"
              : "Sisi persegi → √16 = 4"}
        </text>
      </svg>
    ),
  },
};

const FRACTION_SCENES: Record<FracMode, GuideScene> = {
  ADDSUB: {
    exampleLabel: (
      <span className="inline-flex items-center gap-1.5">
        <span>Contoh:</span>
        <Fraction numerator={1} denominator={2} size="sm" />
        <span>+</span>
        <Fraction numerator={1} denominator={4} size="sm" />
        <span>= ?</span>
      </span>
    ),
    steps: [
      "Ukuran potongan belum sama (1/2 dan 1/4). Tidak boleh langsung dijumlah!",
      "Belah batang 1/2 menjadi 4 bagian agar sama besar → berubah jadi 2/4.",
      "Sekarang gabungkan bagiannya: 2/4 + 1/4 = 3/4.",
    ],
    answerTip: "Ketik pembilang, ketuk / untuk pindah ke penyebut, lalu Cek jawaban.",
    render: (step) => (
      <svg viewBox="0 0 340 148" className="h-auto w-full" aria-hidden="true">
        {/* Bar 1: 1/2 -> 2/4 */}
        <text x="20" y="34" fill="#e5a93b" fontSize="12" fontWeight="600">
          {step >= 1 ? "2/4" : "1/2"}
        </text>
        <rect x="52" y="18" width="256" height="24" rx="6" fill="#1a1a1a" stroke="#444" strokeWidth="1.2" />
        <rect x="52" y="18" width="128" height="24" rx="6" fill="#e5a93b" />
        {step >= 1 && (
          <>
            <line x1="116" y1="18" x2="116" y2="42" stroke="#000" strokeWidth="2.5" />
            <line x1="180" y1="18" x2="180" y2="42" stroke="#000" strokeWidth="2.5" />
            <line x1="244" y1="18" x2="244" y2="42" stroke="#000" strokeWidth="2.5" />
          </>
        )}

        {/* Bar 2: 1/4 */}
        <text x="20" y="68" fill="#c6f24e" fontSize="12" fontWeight="600">
          1/4
        </text>
        <rect x="52" y="52" width="256" height="24" rx="6" fill="#1a1a1a" stroke="#444" strokeWidth="1.2" />
        <rect x="52" y="52" width="64" height="24" rx="6" fill="#c6f24e" />
        <line x1="116" y1="52" x2="116" y2="76" stroke="#000" strokeWidth="2.5" />
        <line x1="180" y1="52" x2="180" y2="76" stroke="#000" strokeWidth="2.5" />
        <line x1="244" y1="52" x2="244" y2="76" stroke="#000" strokeWidth="2.5" />

        {/* Result bar: merged 3/4 */}
        {step === 2 && (
          <g className="svg-pop">
            <text x="20" y="108" fill="#c6f24e" fontSize="12" fontWeight="700">
              3/4
            </text>
            <rect x="52" y="92" width="256" height="26" rx="6" fill="#1a1a1a" stroke="#c6f24e" strokeWidth="1.5" />
            <rect x="52" y="92" width="128" height="26" rx="4" fill="#e5a93b" />
            <rect x="180" y="92" width="64" height="26" rx="4" fill="#c6f24e" />
            <line x1="116" y1="92" x2="116" y2="118" stroke="#000" strokeWidth="2.5" />
            <line x1="180" y1="92" x2="180" y2="118" stroke="#000" strokeWidth="2.5" />
            <line x1="244" y1="92" x2="244" y2="118" stroke="#000" strokeWidth="2.5" />
          </g>
        )}

        <text x="180" y="138" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize="12" fontWeight={step === 2 ? "600" : "400"}>
          {step === 0
            ? "Potongan berbeda ukuran"
            : step === 1
              ? "Samakan jadi 4 bagian (2/4 dan 1/4)"
              : "2/4 + 1/4 = 3/4"}
        </text>
      </svg>
    ),
  },

  MUL: {
    exampleLabel: (
      <span className="inline-flex items-center gap-1.5">
        <span>Contoh:</span>
        <Fraction numerator={1} denominator={2} size="sm" />
        <span>×</span>
        <Fraction numerator={1} denominator={3} size="sm" />
        <span>= ?</span>
      </span>
    ),
    steps: [
      "Untuk perkalian pecahan, tidak perlu menyamakan penyebut.",
      "Kalikan lurus atas × atas: 1 × 1 = 1.",
      "Kalikan lurus bawah × bawah: 2 × 3 = 6. Hasilnya 1/6.",
    ],
    answerTip: "Selalu sederhanakan hasil akhir ke bentuk paling kecil.",
    render: (step) => (
      <svg viewBox="0 0 340 144" className="h-auto w-full" aria-hidden="true">
        {/* Top guide arrow: 1 x 1 -> 1 */}
        {step >= 1 && (
          <path
            d="M 78 30 Q 158 6 244 30"
            fill="none"
            stroke="#c6f24e"
            strokeWidth="2"
            pathLength="1"
            className="svg-draw"
          />
        )}
        {/* Bottom guide arrow: 2 x 3 -> 6 */}
        {step >= 2 && (
          <path
            d="M 78 96 Q 158 122 244 96"
            fill="none"
            stroke="#e5a93b"
            strokeWidth="2"
            pathLength="1"
            className="svg-draw"
          />
        )}

        {/* Fraction 1: 1/2 */}
        <text x="72" y="54" textAnchor="middle" fill={step === 1 ? "#c6f24e" : "#fff"} fontSize="22" fontWeight="600">1</text>
        <line x1="54" y1="63" x2="90" y2="63" stroke="#fff" strokeWidth="2" />
        <text x="72" y="88" textAnchor="middle" fill={step === 2 ? "#e5a93b" : "#fff"} fontSize="22" fontWeight="600">2</text>

        <text x="116" y="70" textAnchor="middle" fill="#949494" fontSize="20">×</text>

        {/* Fraction 2: 1/3 */}
        <text x="160" y="54" textAnchor="middle" fill={step === 1 ? "#c6f24e" : "#fff"} fontSize="22" fontWeight="600">1</text>
        <line x1="142" y1="63" x2="178" y2="63" stroke="#fff" strokeWidth="2" />
        <text x="160" y="88" textAnchor="middle" fill={step === 2 ? "#e5a93b" : "#fff"} fontSize="22" fontWeight="600">3</text>

        <text x="206" y="70" textAnchor="middle" fill="#949494" fontSize="20">=</text>

        {/* Result fraction: 1/6 */}
        <text x="254" y="54" textAnchor="middle" fill="#c6f24e" fontSize="24" fontWeight="700">
          {step >= 1 ? "1" : "?"}
        </text>
        <line x1="234" y1="63" x2="274" y2="63" stroke="#c6f24e" strokeWidth="2.5" />
        <text x="254" y="88" textAnchor="middle" fill={step >= 2 ? "#c6f24e" : "#949494"} fontSize="24" fontWeight="700">
          {step >= 2 ? "6" : "?"}
        </text>

        <text x="170" y="132" textAnchor="middle" fill="#b4b4b4" fontSize="12">
          {step === 0 ? "Kalikan lurus saja" : step === 1 ? "Atas: 1 × 1 = 1" : "Bawah: 2 × 3 = 6  →  hasil 1/6"}
        </text>
      </svg>
    ),
  },

  DIV: {
    exampleLabel: (
      <span className="inline-flex items-center gap-1.5">
        <span>Contoh:</span>
        <Fraction numerator={1} denominator={2} size="sm" />
        <span>÷</span>
        <Fraction numerator={1} denominator={4} size="sm" />
        <span>= ?</span>
      </span>
    ),
    steps: [
      "Tulis soal pembagian pecahannya apa adanya.",
      "Balik pecahan kanan (atas jadi bawah: 1/4 → 4/1) dan ubah ÷ menjadi ×.",
      "Kalikan lurus: (1×4) / (2×1) = 4/2, lalu sederhanakan jadi 2.",
    ],
    answerTip: "Jika hasilnya bilangan bulat (mis. 2), cukup isi atas = 2 dan bawah = 1.",
    render: (step) => (
      <svg viewBox="0 0 340 144" className="h-auto w-full" aria-hidden="true">
        {/* Left fraction: 1/2 */}
        <text x="64" y="54" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="600">1</text>
        <line x1="46" y1="63" x2="82" y2="63" stroke="#fff" strokeWidth="2" />
        <text x="64" y="88" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="600">2</text>

        {/* Operator ÷ -> × */}
        <text x="110" y="71" textAnchor="middle" fill={step >= 1 ? "#c6f24e" : "#e5a93b"} fontSize="24" fontWeight="700" className="svg-move">
          {step >= 1 ? "×" : "÷"}
        </text>

        {/* Right fraction flips vertically! */}
        {step >= 1 && (
          <path d="M 184 36 Q 200 63 184 90" fill="none" stroke="#e5a93b" strokeWidth="1.5" pathLength="1" className="svg-draw" />
        )}
        <text
          x="158"
          y="54"
          textAnchor="middle"
          fill="#e5a93b"
          fontSize="22"
          fontWeight="700"
          className="svg-move"
          style={{ transform: step >= 1 ? "translateY(34px)" : "translateY(0px)" }}
        >
          1
        </text>
        <line x1="140" y1="63" x2="176" y2="63" stroke="#e5a93b" strokeWidth="2" />
        <text
          x="158"
          y="88"
          textAnchor="middle"
          fill="#c6f24e"
          fontSize="22"
          fontWeight="700"
          className="svg-move"
          style={{ transform: step >= 1 ? "translateY(-34px)" : "translateY(0px)" }}
        >
          4
        </text>

        <text x="218" y="70" textAnchor="middle" fill="#949494" fontSize="20">=</text>

        {/* Result: 4/2 -> 2 */}
        <text x="268" y={step === 2 ? 71 : 54} textAnchor="middle" fill="#c6f24e" fontSize={step === 2 ? "28" : "20"} fontWeight="700" className="svg-move">
          {step === 2 ? "2" : step === 1 ? "4" : "?"}
        </text>
        {step < 2 && (
          <>
            <line x1="250" y1="63" x2="286" y2="63" stroke={step === 1 ? "#c6f24e" : "#666"} strokeWidth="2" />
            <text x="268" y="88" textAnchor="middle" fill={step === 1 ? "#c6f24e" : "#666"} fontSize="20" fontWeight="700">
              {step === 1 ? "2" : "?"}
            </text>
          </>
        )}

        <text x="170" y="132" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize="12" fontWeight={step === 2 ? "600" : "400"}>
          {step === 0
            ? "Bagi pecahan? Ingat: BALIK & KALI"
            : step === 1
              ? "1/4 dibalik jadi 4/1, lalu 1×4 / 2×1 = 4/2"
              : "4/2 disederhanakan menjadi 2"}
        </text>
      </svg>
    ),
  },
};

export function MathGuideSvg({ operation }: { operation: MathOperationValue }) {
  const [step, setStep] = useState(0);
  const [fracMode, setFracMode] = useState<FracMode>("ADDSUB");
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep((prev) => (prev + 1) % 3);
    }, 2400);
    return () => clearInterval(id);
  }, [playing]);

  const scene =
    operation === "FRACTION" ? FRACTION_SCENES[fracMode] : GUIDE_SCENES[operation];

  return (
    <div className="space-y-3.5">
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

      {/* Prominent Worked Example Banner */}
      <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--ground)] px-3.5 py-2.5 text-sm font-medium text-[var(--text)]">
        {scene.exampleLabel}
        <span className="num text-xs text-[var(--muted)]">
          Langkah {step + 1}/3
        </span>
      </div>

      {/* Animated SVG Stage */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] px-2 py-3">
        {scene.render(step)}
      </div>

      {/* Controls */}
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
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--control)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
        >
          {playing ? (
            <>
              <Pause aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Jeda</span>
            </>
          ) : (
            <>
              <Play aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Putar</span>
            </>
          )}
        </button>
      </div>

      {/* Active Step Explanation */}
      <ol className="space-y-1.5 text-xs leading-relaxed">
        {scene.steps.map((text, idx) => (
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

      {scene.answerTip && (
        <p className="rounded-lg bg-[var(--ground)] px-3 py-2 text-xs text-[var(--muted)]">
          <span className="font-medium text-[var(--text)]">Cara jawab: </span>
          {scene.answerTip}
        </p>
      )}
    </div>
  );
}
