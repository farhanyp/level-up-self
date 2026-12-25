"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import {
  gcd,
  MATH_OPERATION_SYMBOLS,
  simplifyFraction,
  type MathOperationValue,
} from "@/lib/math-engine";
import {
  GUIDE_EXAMPLES,
  type AddExample,
  type ConversionExample,
  type DivExample,
  type FractionExample,
  type GuideExample,
  type MulExample,
  type NegativeExample,
  type OrderExample,
  type PercentExample,
  type PowersExample,
  type SubExample,
} from "@/lib/math-guide-examples";
import { Fraction } from "./math-fraction";

interface RenderedWalkthrough {
  steps: string[];
  answerTip?: string;
  svg: React.ReactNode;
}

function fmtSigned(n: number): string {
  return String(n).replace(/-/g, "−");
}

// ── 1. PERCENT (Detailed, friendly, 7 real tricks!) ────────────────────────
function buildPercentWalkthrough(ex: PercentExample, step: number): RenderedWalkthrough {
  const ans = Math.round((ex.pct * ex.base) / 100);
  const ten = ex.base / 10;
  const five = ten / 2;
  const quarter = ex.base / 4;

  if (ex.trick === "HALF") {
    return {
      steps: [
        `50% itu artinya separuh (setengah) dari angka utuh ${ex.base}.`,
        `Jadi nggak usah mikir ribet—langsung aja bagi 2.`,
        `Hitung ${ex.base} ÷ 2 = ${ans}. Selesai!`,
      ],
      svg: (
        <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
          <text x="180" y="22" textAnchor="middle" fill="#b4b4b4" fontSize="12">
            {step === 0 ? `1 batang penuh = ${ex.base} (100%)` : step === 1 ? "50% = belah jadi 2 sama besar" : `Ambil 1 bagian → ${ans}`}
          </text>
          <rect x="30" y="38" width="300" height="54" rx="10" fill="#1a1a1a" stroke="#444" strokeWidth="1.5" />
          {/* Left half */}
          <rect
            x="30"
            y="38"
            width="150"
            height="54"
            rx="8"
            fill={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#2a2a2a"}
            className="svg-move"
          />
          {/* Center cut line */}
          {step >= 1 && (
            <line x1="180" y1="32" x2="180" y2="98" stroke="#000" strokeWidth="3" pathLength="1" className="svg-draw" />
          )}
          {step === 0 ? (
            <text x="180" y="71" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="700">{ex.base}</text>
          ) : (
            <>
              <text x="105" y="71" textAnchor="middle" fill="#000" fontSize="20" fontWeight="700">{step === 2 ? ans : "50%"}</text>
              <text x="255" y="71" textAnchor="middle" fill="#949494" fontSize="18" fontWeight="600">{step === 2 ? ans : "50%"}</text>
            </>
          )}
          <rect x="64" y="114" width="232" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
          <text x="180" y="141" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="15" fontWeight="700">
            {step === 0 ? `${ex.pct}% × ${ex.base}` : step === 1 ? `Trik: ${ex.base} ÷ 2` : `Hasilnya: ${ans}`}
          </text>
        </svg>
      ),
    };
  }

  if (ex.trick === "QUARTER" || ex.trick === "THREE_QUARTER") {
    const take = ex.trick === "THREE_QUARTER" ? 3 : 1;
    return {
      steps: [
        `Bayangin ${ex.base} itu 1 batang utuh. Karena ada ${ex.pct}%, potong jadi 4 kotak sama besar (tiap kotak 25%).`,
        `Cari isi 1 kotak dulu: ${ex.base} ÷ 4 = ${quarter}.`,
        take === 1
          ? `Karena cuma butuh 25% (1 kotak), jawabannya langsung ${quarter}!`
          : `Karena 75% itu 3 kotak, tinggal kali 3: ${quarter} × 3 = ${ans}!`,
      ],
      svg: (
        <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
          <text x="180" y="22" textAnchor="middle" fill="#b4b4b4" fontSize="12">
            {step === 0 ? `Potong ${ex.base} jadi 4 bagian (25% tiap kotak)` : step === 1 ? `1 kotak = ${ex.base} ÷ 4 = ${quarter}` : take === 3 ? `Ambil 3 kotak → ${quarter} + ${quarter} + ${quarter}` : `Ambil 1 kotak saja → ${quarter}`}
          </text>
          {[0, 1, 2, 3].map((q) => {
            const active = q < take && step >= 1;
            return (
              <g key={q}>
                <rect
                  x={28 + q * 77}
                  y="38"
                  width="73"
                  height="54"
                  rx="8"
                  fill={active ? (step === 2 ? "#c6f24e" : "#e5a93b") : "#1d1d1d"}
                  stroke={active ? "transparent" : "#444"}
                  strokeWidth="1.2"
                  className="svg-move"
                  style={{ transitionDelay: active ? `${q * 90}ms` : "0ms" }}
                />
                <text x={64.5 + q * 77} y="62" textAnchor="middle" fill={active ? "#000" : "#949494"} fontSize="11" fontWeight="600">
                  25%
                </text>
                <text x={64.5 + q * 77} y="82" textAnchor="middle" fill={active ? "#000" : "#b4b4b4"} fontSize="16" fontWeight="700">
                  {step >= 1 ? quarter : "?"}
                </text>
              </g>
            );
          })}
          <rect x="46" y="114" width="268" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
          <text x="180" y="141" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="15" fontWeight="700">
            {step === 0 ? `${ex.pct}% = ${take} dari 4 kotak` : step === 1 ? `${ex.base} ÷ 4 = ${quarter} per kotak` : `${ex.pct}% × ${ex.base} = ${ans}`}
          </text>
        </svg>
      ),
    };
  }

  if (ex.trick === "TEN" || ex.trick === "MULT_TEN") {
    const mult = ex.pct / 10;
    const baseStr = String(ex.base);
    const prefix = baseStr.slice(0, -1);
    return {
      steps: [
        `Cari 10% itu paling gampang: cukup buang 1 angka nol di belakang!`,
        `${ex.base} dibuang nol-nya langsung jadi ${ten} (ini nilai 10%).`,
        mult === 1
          ? `Karena soalnya memang 10%, jawabannya langsung ${ten}!`
          : `Karena soalnya ${ex.pct}% (${mult} × 10%), tinggal kali ${mult}: ${ten} × ${mult} = ${ans}!`,
      ],
      svg: (
        <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
          <text x="180" y="22" textAnchor="middle" fill="#b4b4b4" fontSize="12">
            {step === 0 ? "Trik 10%: buang 1 angka nol di kanan" : step === 1 ? `10% dari ${ex.base} = ${ten}` : mult > 1 ? `Kali ${mult} buat jadi ${ex.pct}%` : `Langsung ketemu ${ten}`}
          </text>

          {/* Digit boxes showing the trailing 0 getting crossed out & sliding away */}
          <rect x="88" y="38" width="112" height="54" rx="10" fill={step >= 1 ? "#222a10" : "#1f1f1f"} stroke={step >= 1 ? "#c6f24e" : "#444"} strokeWidth="1.5" className="svg-move" />
          <text x="144" y="73" textAnchor="middle" fill={step >= 1 ? "#c6f24e" : "#fff"} fontSize="28" fontWeight="700">{prefix}</text>

          <g
            className="svg-move"
            style={{
              transform: step >= 1 ? "translate(24px, -6px)" : "translate(0px, 0px)",
              opacity: step >= 1 ? 0.35 : 1,
            }}
          >
            <rect x="206" y="38" width="52" height="54" rx="10" fill="#2c1a20" stroke="#e5484d" strokeWidth="1.5" />
            <text x="232" y="73" textAnchor="middle" fill="#e5566f" fontSize="28" fontWeight="700">0</text>
            {step >= 1 && (
              <line x1="214" y1="84" x2="250" y2="46" stroke="#e5484d" strokeWidth="3" pathLength="1" className="svg-draw" />
            )}
          </g>

          <rect x="44" y="114" width="272" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
          <text x="180" y="141" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="15" fontWeight="700">
            {step === 0 ? `${ex.base}  →  buang 0` : step === 1 ? `10% = ${ten}` : mult > 1 ? `${ten} × ${mult} = ${ans}` : `${ex.pct}% × ${ex.base} = ${ans}`}
          </text>
        </svg>
      ),
    };
  }

  // FIVE or FIFTEEN: 10% first, half it for 5%, optionally add them for 15%!
  const is15 = ex.trick === "FIFTEEN";
  return {
    steps: [
      `Jangan langsung hitung ${ex.pct}%. Cari 10% dulu (buang 1 nol): ${ex.base} → ${ten}.`,
      `5% itu cuma setengahnya 10%. Jadi ${ten} ÷ 2 = ${five}.`,
      is15
        ? `Nah, 15% = 10% + 5%. Tinggal gabungin: ${ten} + ${five} = ${ans}!`
        : `Langsung ketemu: 5% × ${ex.base} = ${five}!`,
    ],
    svg: (
      <svg viewBox="0 0 360 180" className="h-auto w-full" aria-hidden="true">
        {/* Top box: 10% */}
        <rect x="30" y="24" width="136" height="56" rx="10" fill={step >= 0 ? "#222a10" : "#1f1f1f"} stroke={step === 0 || (is15 && step === 2) ? "#c6f24e" : "#444"} strokeWidth="1.5" className="svg-move" />
        <text x="98" y="45" textAnchor="middle" fill="#b4b4b4" fontSize="11">10% (buang nol)</text>
        <text x="98" y="69" textAnchor="middle" fill="#c6f24e" fontSize="22" fontWeight="700">{ten}</text>

        {/* Curved arrow ÷2 */}
        {step >= 1 && (
          <g key="half-arrow">
            <path d="M 168 52 L 194 52" fill="none" stroke="#e5a93b" strokeWidth="2.5" pathLength="1" className="svg-draw" />
            <text x="181" y="44" textAnchor="middle" fill="#e5a93b" fontSize="11" fontWeight="700">÷2</text>
          </g>
        )}

        {/* Right box: 5% */}
        <rect x="196" y="24" width="134" height="56" rx="10" fill={step >= 1 ? "#2b2414" : "#1a1a1a"} stroke={step >= 1 ? "#e5a93b" : "#333"} strokeWidth="1.5" className="svg-move" />
        <text x="263" y="45" textAnchor="middle" fill="#b4b4b4" fontSize="11">5% (setengahnya)</text>
        <text x="263" y="69" textAnchor="middle" fill={step >= 1 ? "#e5a93b" : "#666"} fontSize="22" fontWeight="700">{step >= 1 ? five : "?"}</text>

        {/* Bottom result banner */}
        <rect x="36" y="108" width="288" height="50" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} strokeWidth="1.5" className="svg-move" />
        <text x="180" y="138" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="16" fontWeight="700">
          {step === 0
            ? `Langkah 1: 10% dari ${ex.base} = ${ten}`
            : step === 1
              ? `Langkah 2: 5% = ${ten} ÷ 2 = ${five}`
              : is15
                ? `15% = ${ten} + ${five} = ${ans}`
                : `5% × ${ex.base} = ${five}`}
        </text>
      </svg>
    ),
  };
}

// ── 2. FRACTION (Detailed cross-multiply, straight mul, flip div + simplify!) ──
function buildFractionWalkthrough(ex: FractionExample, step: number): RenderedWalkthrough {
  const sym = MATH_OPERATION_SYMBOLS[ex.subOp];

  if (ex.subOp === "ADD" || ex.subOp === "SUB") {
    const rawDen = ex.d1 * ex.d2;
    const leftTop = ex.n1 * ex.d2;
    const rightTop = ex.n2 * ex.d1;
    const rawNum = ex.subOp === "ADD" ? leftTop + rightTop : leftTop - rightTop;
    const g = gcd(rawNum, rawDen);
    const simp = simplifyFraction(rawNum, rawDen);
    const needsSimp = g > 1;

    const steps = [
      `Bawahnya beda (${ex.d1} dan ${ex.d2}), jadi nggak boleh langsung ${ex.subOp === "ADD" ? "ditambah" : "dikurang"}. Kaliin dulu bawahnya: ${ex.d1} × ${ex.d2} = ${rawDen}.`,
      `Sekarang KALI SILANG: kiri atas × kanan bawah (${ex.n1}×${ex.d2} = ${leftTop}), lalu kanan atas × kiri bawah (${ex.n2}×${ex.d1} = ${rightTop}).`,
      `Atasnya tinggal ${ex.subOp === "ADD" ? "ditambah" : "dikurang"}: ${leftTop} ${sym} ${rightTop} = ${rawNum}. Jadinya ${rawNum}/${rawDen}.`,
      ...(needsSimp
        ? [`Masih bisa dikecilin! Bagi atas dan bawah sama ${g}: (${rawNum}÷${g})/(${rawDen}÷${g}) = ${simp.den === 1 ? simp.num : `${simp.num}/${simp.den}`}.`]
        : [`${rawNum}/${rawDen} sudah paling kecil, jadi langsung selesai!`]),
    ];

    return {
      steps,
      answerTip: "Ketik angka atas, ketuk / buat pindah ke bawah, lalu tekan Cek jawaban.",
      svg: (
        <svg viewBox="0 0 360 194" className="h-auto w-full" aria-hidden="true">
          {/* Left fraction */}
          <text x="64" y="48" textAnchor="middle" fill={step === 1 ? "#c6f24e" : "#fff"} fontSize="22" fontWeight="700">{ex.n1}</text>
          <line x1="46" y1="58" x2="82" y2="58" stroke="#fff" strokeWidth="2" />
          <text x="64" y="84" textAnchor="middle" fill={step === 0 || step === 1 ? "#e5a93b" : "#fff"} fontSize="22" fontWeight="700">{ex.d1}</text>

          <text x="108" y="66" textAnchor="middle" fill="#949494" fontSize="20">{sym}</text>

          {/* Right fraction */}
          <text x="152" y="48" textAnchor="middle" fill={step === 1 ? "#e5a93b" : "#fff"} fontSize="22" fontWeight="700">{ex.n2}</text>
          <line x1="134" y1="58" x2="170" y2="58" stroke="#fff" strokeWidth="2" />
          <text x="152" y="84" textAnchor="middle" fill={step === 0 || step === 1 ? "#c6f24e" : "#fff"} fontSize="22" fontWeight="700">{ex.d2}</text>

          {/* Step 0: Bottom multiply arc */}
          {step === 0 && (
            <g key="bot-arc">
              <path d="M 68 92 Q 108 118 148 92" fill="none" stroke="#e5a93b" strokeWidth="2.5" pathLength="1" className="svg-draw" />
              <text x="108" y="120" textAnchor="middle" fill="#e5a93b" fontSize="12" fontWeight="700">
                bawah × bawah = {rawDen}
              </text>
            </g>
          )}

          {/* Step 1: Cross-multiply X arrows! */}
          {step === 1 && (
            <g key="cross-arcs">
              <line x1="76" y1="44" x2="140" y2="80" stroke="#c6f24e" strokeWidth="2.5" pathLength="1" className="svg-draw" />
              <line x1="140" y1="44" x2="76" y2="80" stroke="#e5a93b" strokeWidth="2.5" pathLength="1" className="svg-draw" />
              <text x="108" y="114" textAnchor="middle" fill="#c6f24e" fontSize="12" fontWeight="600">
                {ex.n1}×{ex.d2} = {leftTop}  ·  {ex.n2}×{ex.d1} = {rightTop}
              </text>
            </g>
          )}

          <text x="196" y="66" textAnchor="middle" fill="#949494" fontSize="20">=</text>

          {/* Working result fraction on the right */}
          {step === 0 && (
            <g>
              <text x="266" y="48" textAnchor="middle" fill="#666" fontSize="20">?</text>
              <line x1="224" y1="58" x2="308" y2="58" stroke="#666" strokeWidth="2" />
              <text x="266" y="84" textAnchor="middle" fill="#e5a93b" fontSize="22" fontWeight="700">{rawDen}</text>
            </g>
          )}
          {step === 1 && (
            <g className="svg-pop">
              <text x="266" y="48" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="700">
                <tspan fill="#c6f24e">{leftTop}</tspan> {sym} <tspan fill="#e5a93b">{rightTop}</tspan>
              </text>
              <line x1="220" y1="58" x2="312" y2="58" stroke="#fff" strokeWidth="2" />
              <text x="266" y="84" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="700">{rawDen}</text>
            </g>
          )}
          {step === 2 && (
            <g className="svg-pop">
              <text x="266" y="48" textAnchor="middle" fill="#c6f24e" fontSize="24" fontWeight="700">{rawNum}</text>
              <line x1="240" y1="58" x2="292" y2="58" stroke="#c6f24e" strokeWidth="2.5" />
              <text x="266" y="84" textAnchor="middle" fill="#c6f24e" fontSize="24" fontWeight="700">{rawDen}</text>
            </g>
          )}
          {step >= 3 && (
            <g className="svg-pop">
              {needsSimp && (
                <text x="228" y="46" textAnchor="end" fill="#e5a93b" fontSize="11" fontWeight="600">÷{g}</text>
              )}
              {needsSimp && (
                <text x="228" y="84" textAnchor="end" fill="#e5a93b" fontSize="11" fontWeight="600">÷{g}</text>
              )}
              {simp.den === 1 ? (
                <text x="266" y="68" textAnchor="middle" fill="#c6f24e" fontSize="28" fontWeight="700">{simp.num}</text>
              ) : (
                <>
                  <text x="266" y="48" textAnchor="middle" fill="#c6f24e" fontSize="26" fontWeight="700">{simp.num}</text>
                  <line x1="240" y1="58" x2="292" y2="58" stroke="#c6f24e" strokeWidth="2.5" />
                  <text x="266" y="84" textAnchor="middle" fill="#c6f24e" fontSize="26" fontWeight="700">{simp.den}</text>
                </>
              )}
            </g>
          )}

          {/* Bottom summary box */}
          <rect x="24" y="136" width="312" height="42" rx="10" fill={step >= 3 ? "#222a10" : "#181818"} stroke={step >= 3 ? "#c6f24e" : "#333"} className="svg-move" />
          <text x="180" y="162" textAnchor="middle" fill={step >= 3 ? "#c6f24e" : "#fff"} fontSize="13" fontWeight="600">
            {step === 0
              ? `1. Kaliin bawahnya dulu: ${ex.d1} × ${ex.d2} = ${rawDen}`
              : step === 1
                ? `2. Kali silang: (${ex.n1}×${ex.d2}) ${sym} (${ex.n2}×${ex.d1})`
                : step === 2
                  ? `3. Hitung atasnya: ${leftTop} ${sym} ${rightTop} = ${rawNum} → ${rawNum}/${rawDen}`
                  : needsSimp
                    ? `4. Kecilin (÷${g}): jadi ${simp.den === 1 ? simp.num : `${simp.num}/${simp.den}`}`
                    : `Sudah paling sederhana: ${simp.num}/${simp.den}`}
          </text>
        </svg>
      ),
    };
  }

  if (ex.subOp === "MUL") {
    const rawNum = ex.n1 * ex.n2;
    const rawDen = ex.d1 * ex.d2;
    const g = gcd(rawNum, rawDen);
    const simp = simplifyFraction(rawNum, rawDen);
    const needsSimp = g > 1;

    return {
      steps: [
        `Perkalian pecahan itu paling santai—nggak perlu samain bawahnya.`,
        `Kaliin lurus atas × atas: ${ex.n1} × ${ex.n2} = ${rawNum}.`,
        `Kaliin lurus bawah × bawah: ${ex.d1} × ${ex.d2} = ${rawDen}. Hasil mentahnya ${rawNum}/${rawDen}.`,
        ...(needsSimp
          ? [`Bisa dikecilin! Bagi atas-bawah sama ${g} → jadi ${simp.den === 1 ? simp.num : `${simp.num}/${simp.den}`}.`]
          : [`${rawNum}/${rawDen} sudah paling kecil, langsung selesai!`]),
      ],
      answerTip: "Ketik pembilang, ketuk /, ketik penyebut, lalu Cek jawaban.",
      svg: (
        <svg viewBox="0 0 360 194" className="h-auto w-full" aria-hidden="true">
          {step >= 1 && (
            <path d="M 74 34 Q 164 8 256 34" fill="none" stroke="#c6f24e" strokeWidth="2.5" pathLength="1" className="svg-draw" />
          )}
          {step >= 2 && (
            <path d="M 74 102 Q 164 128 256 102" fill="none" stroke="#e5a93b" strokeWidth="2.5" pathLength="1" className="svg-draw" />
          )}

          <text x="68" y="56" textAnchor="middle" fill={step === 1 ? "#c6f24e" : "#fff"} fontSize="24" fontWeight="700">{ex.n1}</text>
          <line x1="48" y1="67" x2="88" y2="67" stroke="#fff" strokeWidth="2" />
          <text x="68" y="94" textAnchor="middle" fill={step === 2 ? "#e5a93b" : "#fff"} fontSize="24" fontWeight="700">{ex.d1}</text>

          <text x="116" y="75" textAnchor="middle" fill="#949494" fontSize="22">×</text>

          <text x="164" y="56" textAnchor="middle" fill={step === 1 ? "#c6f24e" : "#fff"} fontSize="24" fontWeight="700">{ex.n2}</text>
          <line x1="144" y1="67" x2="184" y2="67" stroke="#fff" strokeWidth="2" />
          <text x="164" y="94" textAnchor="middle" fill={step === 2 ? "#e5a93b" : "#fff"} fontSize="24" fontWeight="700">{ex.d2}</text>

          <text x="212" y="75" textAnchor="middle" fill="#949494" fontSize="22">=</text>

          {step >= 3 && needsSimp ? (
            <g className="svg-pop">
              <text x="268" y="56" textAnchor="middle" fill="#c6f24e" fontSize="26" fontWeight="700">{simp.num}</text>
              <line x1="244" y1="67" x2="292" y2="67" stroke="#c6f24e" strokeWidth="2.5" />
              <text x="268" y="94" textAnchor="middle" fill="#c6f24e" fontSize="26" fontWeight="700">{simp.den}</text>
              <text x="314" y="74" textAnchor="middle" fill="#e5a93b" fontSize="11" fontWeight="600">(÷{g})</text>
            </g>
          ) : (
            <g>
              <text x="268" y="56" textAnchor="middle" fill={step >= 1 ? "#c6f24e" : "#666"} fontSize="24" fontWeight="700">
                {step >= 1 ? rawNum : "?"}
              </text>
              <line x1="244" y1="67" x2="292" y2="67" stroke={step >= 1 ? "#c6f24e" : "#666"} strokeWidth="2.5" />
              <text x="268" y="94" textAnchor="middle" fill={step >= 2 ? "#e5a93b" : "#666"} fontSize="24" fontWeight="700">
                {step >= 2 ? rawDen : "?"}
              </text>
            </g>
          )}

          <rect x="24" y="138" width="312" height="42" rx="10" fill={step >= 3 ? "#222a10" : "#181818"} stroke={step >= 3 ? "#c6f24e" : "#333"} className="svg-move" />
          <text x="180" y="164" textAnchor="middle" fill={step >= 3 ? "#c6f24e" : "#fff"} fontSize="13" fontWeight="600">
            {step === 0
              ? "Atas kali atas, bawah kali bawah"
              : step === 1
                ? `Atas: ${ex.n1} × ${ex.n2} = ${rawNum}`
                : step === 2
                  ? `Bawah: ${ex.d1} × ${ex.d2} = ${rawDen} → ${rawNum}/${rawDen}`
                  : needsSimp
                    ? `Sederhanakan (÷${g}): jadi ${simp.num}/${simp.den}`
                    : `Hasil akhir: ${simp.num}/${simp.den}`}
          </text>
        </svg>
      ),
    };
  }

  // FRACTION DIV: flip right fraction + multiply + simplify
  const rawNum = ex.n1 * ex.d2;
  const rawDen = ex.d1 * ex.n2;
  const g = gcd(rawNum, rawDen);
  const simp = simplifyFraction(rawNum, rawDen);
  const needsSimp = g > 1;

  return {
    steps: [
      `Ketemu bagi pecahan (÷)? Jangan bingung—triknya cuma satu: BALIK & KALI.`,
      `Pecahan kanan (${ex.n2}/${ex.d2}) dibalik jadi ${ex.d2}/${ex.n2}, dan tanda ÷ berubah jadi ×.`,
      `Sekarang tinggal kali lurus: (${ex.n1}×${ex.d2}) / (${ex.d1}×${ex.n2}) = ${rawNum}/${rawDen}.`,
      ...(needsSimp
        ? [`Kecilin dengan bagi ${g}: hasilnya jadi ${simp.den === 1 ? simp.num : `${simp.num}/${simp.den}`}!`]
        : [`Sudah paling sederhana: ${simp.num}/${simp.den}!`]),
    ],
    answerTip: simp.den === 1 ? `Karena hasilnya bilangan bulat (${simp.num}), cukup isi atas = ${simp.num} dan bawah = 1.` : "Sederhanakan dulu sebelum menekan Cek jawaban.",
    svg: (
      <svg viewBox="0 0 360 194" className="h-auto w-full" aria-hidden="true">
        {/* Left stays untouched */}
        <text x="64" y="56" textAnchor="middle" fill="#fff" fontSize="24" fontWeight="700">{ex.n1}</text>
        <line x1="44" y1="67" x2="84" y2="67" stroke="#fff" strokeWidth="2" />
        <text x="64" y="94" textAnchor="middle" fill="#fff" fontSize="24" fontWeight="700">{ex.d1}</text>

        {/* ÷ flips to × */}
        <text x="112" y="75" textAnchor="middle" fill={step >= 1 ? "#c6f24e" : "#e5a93b"} fontSize="26" fontWeight="700" className="svg-move">
          {step >= 1 ? "×" : "÷"}
        </text>

        {/* Right fraction physically swaps top <-> bottom! */}
        {step >= 1 && (
          <path d="M 188 44 Q 208 68 188 92" fill="none" stroke="#e5a93b" strokeWidth="2" pathLength="1" className="svg-draw" />
        )}
        <text
          x="160"
          y="56"
          textAnchor="middle"
          fill="#e5a93b"
          fontSize="24"
          fontWeight="700"
          className="svg-move"
          style={{ transform: step >= 1 ? "translateY(38px)" : "translateY(0px)" }}
        >
          {ex.n2}
        </text>
        <line x1="140" y1="67" x2="180" y2="67" stroke="#e5a93b" strokeWidth="2" />
        <text
          x="160"
          y="94"
          textAnchor="middle"
          fill="#c6f24e"
          fontSize="24"
          fontWeight="700"
          className="svg-move"
          style={{ transform: step >= 1 ? "translateY(-38px)" : "translateY(0px)" }}
        >
          {ex.d2}
        </text>

        <text x="220" y="75" textAnchor="middle" fill="#949494" fontSize="22">=</text>

        {/* Result */}
        {step >= 3 && simp.den === 1 ? (
          <text x="278" y="76" textAnchor="middle" fill="#c6f24e" fontSize="30" fontWeight="700" className="svg-pop">
            {simp.num}
          </text>
        ) : (
          <g>
            <text x="278" y="56" textAnchor="middle" fill={step >= 2 ? "#c6f24e" : "#666"} fontSize="24" fontWeight="700">
              {step >= 3 ? simp.num : step === 2 ? rawNum : "?"}
            </text>
            <line x1="254" y1="67" x2="302" y2="67" stroke={step >= 2 ? "#c6f24e" : "#666"} strokeWidth="2.5" />
            <text x="278" y="94" textAnchor="middle" fill={step >= 2 ? "#c6f24e" : "#666"} fontSize="24" fontWeight="700">
              {step >= 3 ? simp.den : step === 2 ? rawDen : "?"}
            </text>
          </g>
        )}

        <rect x="24" y="138" width="312" height="42" rx="10" fill={step >= 3 ? "#222a10" : "#181818"} stroke={step >= 3 ? "#c6f24e" : "#333"} className="svg-move" />
        <text x="180" y="164" textAnchor="middle" fill={step >= 3 ? "#c6f24e" : "#fff"} fontSize="13" fontWeight="600">
          {step === 0
            ? "Ingat jurusnya: BALIK pecahan kanan lalu KALI"
            : step === 1
              ? `${ex.n2}/${ex.d2} dibalik jadi ${ex.d2}/${ex.n2}, tanda jadi ×`
              : step === 2
                ? `Kali lurus: (${ex.n1}×${ex.d2})/(${ex.d1}×${ex.n2}) = ${rawNum}/${rawDen}`
                : needsSimp
                  ? `Bagi ${g} → hasil akhir ${simp.den === 1 ? simp.num : `${simp.num}/${simp.den}`}`
                  : `Hasil akhir: ${simp.num}/${simp.den}`}
        </text>
      </svg>
    ),
  };
}

// ── 3. ADD / SUB / MUL / DIV ───────────────────────────────────────────────
function buildAddWalkthrough(ex: AddExample, step: number): RenderedWalkthrough {
  const onesSum = ex.ones + ex.b;
  const total = ex.a + ex.b;
  return {
    steps: [
      `Biar enteng, pecah ${ex.a} jadi ${ex.tens} dan ${ex.ones}.`,
      `Tambah angka kecilnya dulu: ${ex.ones} + ${ex.b} = ${onesSum}.`,
      `Tinggal gabungin sama ${ex.tens}: ${ex.tens} + ${onesSum} = ${total}!`,
    ],
    svg: (
      <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
        <g className="svg-move" style={{ transform: step === 2 ? "translateX(30px)" : "translateX(0px)" }}>
          <rect x="24" y="38" width="88" height="52" rx="10" fill={step === 2 ? "#222a10" : "#1f1f1f"} stroke={step === 2 ? "#c6f24e" : "#444"} strokeWidth="1.5" className="svg-move" />
          <text x="68" y="71" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="700">{ex.tens}</text>
        </g>

        <text x={step === 2 ? 158 : 126} y="71" textAnchor="middle" fill="#949494" fontSize="20" className="svg-move">+</text>

        <g className="svg-move" style={{ transform: step === 1 ? "translateX(26px)" : "translateX(0px)", opacity: step === 2 ? 0 : 1 }}>
          <rect x="140" y="38" width="60" height="52" rx="10" fill={step === 1 ? "#2b2414" : "#1f1f1f"} stroke={step === 1 ? "#e5a93b" : "#444"} strokeWidth="1.5" className="svg-move" />
          <text x="170" y="71" textAnchor="middle" fill={step === 1 ? "#e5a93b" : "#fff"} fontSize="22" fontWeight="700">{ex.ones}</text>
        </g>

        <text x="218" y="71" textAnchor="middle" fill="#949494" fontSize="20" opacity={step === 0 ? 1 : 0} className="svg-move">+</text>

        <g className="svg-move" style={{ transform: step === 1 ? "translateX(-16px)" : step === 2 ? "translateX(-58px)" : "translateX(0px)" }}>
          <rect x="238" y="38" width={step >= 1 ? 76 : 60} height="52" rx="10" fill={step === 2 ? "#222a10" : step === 1 ? "#2b2414" : "#1f1f1f"} stroke={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#444"} strokeWidth="1.5" className="svg-move" />
          <text x={step >= 1 ? 276 : 268} y="71" textAnchor="middle" fill={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#fff"} fontSize="22" fontWeight="700">
            {step >= 1 ? onesSum : ex.b}
          </text>
        </g>

        <rect x="34" y="114" width="292" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
        <text x="180" y="141" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="14" fontWeight="600">
          {step === 0 ? `${ex.a} dipecah jadi ${ex.tens} + ${ex.ones}` : step === 1 ? `Satuan dulu: ${ex.ones} + ${ex.b} = ${onesSum}` : `Gabungkan: ${ex.tens} + ${onesSum} = ${total}`}
        </text>
      </svg>
    ),
  };
}

function buildSubWalkthrough(ex: SubExample, step: number): RenderedWalkthrough {
  const drop1 = ex.start - ex.pivot;
  const drop2 = ex.sub - drop1;
  const finalVal = ex.start - ex.sub;
  return {
    steps: [
      `Mulai di ${ex.start}. Cari puluhan paling dekat di bawahnya, yaitu ${ex.pivot} (mundur ${drop1}).`,
      `Karena harus mundur ${ex.sub} dan baru mundur ${drop1}, sisanya tinggal mundur ${drop2} lagi.`,
      `Dari ${ex.pivot} mundur ${drop2} → langsung ketemu ${finalVal}!`,
    ],
    svg: (
      <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
        <line x1="28" y1="88" x2="332" y2="88" stroke="#444" strokeWidth="2" />
        {[
          { x: 64, lbl: String(finalVal) },
          { x: 184, lbl: String(ex.pivot) },
          { x: 292, lbl: String(ex.start) },
        ].map((p) => (
          <g key={p.lbl}>
            <line x1={p.x} y1="82" x2={p.x} y2="94" stroke="#666" strokeWidth="2" />
            <text x={p.x} y="114" textAnchor="middle" fill="#b4b4b4" fontSize="14" fontWeight="600">{p.lbl}</text>
          </g>
        ))}

        {step >= 1 && (
          <g key={`sub1-${ex.label}`}>
            <path d="M 292 82 Q 238 24 184 82" fill="none" stroke="#e5a93b" strokeWidth="2.5" pathLength="1" className="svg-draw" />
            <text x="238" y="42" textAnchor="middle" fill="#e5a93b" fontSize="14" fontWeight="700">−{drop1}</text>
          </g>
        )}
        {step >= 2 && (
          <g key={`sub2-${ex.label}`}>
            <path d="M 184 82 Q 124 24 64 82" fill="none" stroke="#c6f24e" strokeWidth="2.5" pathLength="1" className="svg-draw" />
            <text x="124" y="42" textAnchor="middle" fill="#c6f24e" fontSize="14" fontWeight="700">−{drop2}</text>
          </g>
        )}

        <circle
          cx="292"
          cy="88"
          r="7"
          fill={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#fff"}
          className="svg-move"
          style={{ transform: step === 2 ? "translateX(-228px)" : step === 1 ? "translateX(-108px)" : "translateX(0px)" }}
        />

        <rect x="34" y="126" width="292" height="38" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
        <text x="180" y="150" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="13" fontWeight="600">
          {step === 0 ? `Pecah −${ex.sub} jadi −${drop1} lalu −${drop2}` : step === 1 ? `${ex.start} − ${drop1} = ${ex.pivot} (sisa −${drop2})` : `${ex.pivot} − ${drop2} = ${finalVal}`}
        </text>
      </svg>
    ),
  };
}

function buildMulWalkthrough(ex: MulExample, step: number): RenderedWalkthrough {
  const p1 = ex.a * ex.part1;
  const p2 = ex.a * ex.part2;
  const total = ex.a * ex.b;
  return {
    steps: [
      `Pecah ${ex.b} jadi dua angka yang lebih enak dikali: ${ex.part1} dan ${ex.part2}.`,
      `Kaliin masing-masing kotak: ${ex.a} × ${ex.part1} = ${p1}, lalu ${ex.a} × ${ex.part2} = ${p2}.`,
      `Gabungin hasil dua kotaknya: ${p1} + ${p2} = ${total}!`,
    ],
    svg: (
      <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
        <text x="24" y="68" textAnchor="middle" fill="#b4b4b4" fontSize="16" fontWeight="700">{ex.a}</text>
        <text x="134" y="24" textAnchor="middle" fill="#b4b4b4" fontSize="13">{ex.a} × {ex.part1}</text>
        <text x={step >= 1 ? 276 : 268} y="24" textAnchor="middle" fill="#b4b4b4" fontSize="13" className="svg-move">{ex.a} × {ex.part2}</text>

        <rect x="44" y="34" width="180" height="60" rx="10" fill={step >= 1 ? "#222a10" : "#1f1f1f"} stroke={step >= 1 ? "#c6f24e" : "#444"} strokeWidth="1.5" className="svg-move" />
        <text x="134" y="71" textAnchor="middle" fill={step >= 1 ? "#c6f24e" : "#fff"} fontSize="22" fontWeight="700">
          {step === 0 ? `${ex.a} × ${ex.part1}` : p1}
        </text>

        <g className="svg-move" style={{ transform: step === 1 ? "translateX(10px)" : "translateX(0px)" }}>
          <rect x="230" y="34" width="90" height="60" rx="10" fill={step >= 1 ? "#2b2414" : "#1f1f1f"} stroke={step >= 1 ? "#e5a93b" : "#444"} strokeWidth="1.5" className="svg-move" />
          <text x="275" y="71" textAnchor="middle" fill={step >= 1 ? "#e5a93b" : "#fff"} fontSize="22" fontWeight="700">
            {step === 0 ? `${ex.a} × ${ex.part2}` : p2}
          </text>
        </g>

        <rect x="34" y="116" width="292" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
        <text x="180" y="143" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="14" fontWeight="600">
          {step === 0 ? `Pecah ${ex.b} = ${ex.part1} + ${ex.part2}` : step === 1 ? `Kotak 1 = ${p1}   ·   Kotak 2 = ${p2}` : `${p1} + ${p2} = ${total}`}
        </text>
      </svg>
    ),
  };
}

function buildDivWalkthrough(ex: DivExample, step: number): RenderedWalkthrough {
  const ans = ex.dividend / ex.divisor;
  if (ex.part1 && ex.part2) {
    const q1 = ex.part1 / ex.divisor;
    const q2 = ex.part2 / ex.divisor;
    return {
      steps: [
        `Angka ${ex.dividend} terasa besar? Pecah jadi kelipatan 10-nya ${ex.divisor}, yaitu ${ex.part1} + ${ex.part2}.`,
        `Bagi masing-masing: ${ex.part1} ÷ ${ex.divisor} = ${q1}, dan sisanya ${ex.part2} ÷ ${ex.divisor} = ${q2}.`,
        `Tinggal gabungin hasilnya: ${q1} + ${q2} = ${ans}!`,
      ],
      svg: (
        <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
          <rect x="30" y="34" width="144" height="58" rx="10" fill={step >= 1 ? "#222a10" : "#1f1f1f"} stroke={step >= 1 ? "#c6f24e" : "#444"} strokeWidth="1.5" className="svg-move" />
          <text x="102" y="55" textAnchor="middle" fill="#b4b4b4" fontSize="11">{ex.part1} ÷ {ex.divisor}</text>
          <text x="102" y="79" textAnchor="middle" fill={step >= 1 ? "#c6f24e" : "#fff"} fontSize="22" fontWeight="700">{step >= 1 ? q1 : ex.part1}</text>

          <text x="186" y="69" textAnchor="middle" fill="#949494" fontSize="18">+</text>

          <rect x="198" y="34" width="132" height="58" rx="10" fill={step >= 1 ? "#2b2414" : "#1f1f1f"} stroke={step >= 1 ? "#e5a93b" : "#444"} strokeWidth="1.5" className="svg-move" />
          <text x="264" y="55" textAnchor="middle" fill="#b4b4b4" fontSize="11">{ex.part2} ÷ {ex.divisor}</text>
          <text x="264" y="79" textAnchor="middle" fill={step >= 1 ? "#e5a93b" : "#fff"} fontSize="22" fontWeight="700">{step >= 1 ? q2 : ex.part2}</text>

          <rect x="34" y="114" width="292" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
          <text x="180" y="141" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="14" fontWeight="600">
            {step === 0 ? `Pecah ${ex.dividend} = ${ex.part1} + ${ex.part2}` : step === 1 ? `Bagi satu-satu: ${q1} dan ${q2}` : `Gabungkan: ${q1} + ${q2} = ${ans}`}
          </text>
        </svg>
      ),
    };
  }

  return {
    steps: [
      `Pembagian itu kebalikan dari perkalian. Jangan bingung sama tanda ÷.`,
      `Tanya ke diri sendiri: "${ex.divisor} dikali berapa supaya jadi ${ex.dividend}?"`,
      `Karena ${ex.divisor} × ${ans} = ${ex.dividend}, jawabannya langsung ${ans}!`,
    ],
    svg: (
      <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
        <rect x="36" y="34" width="288" height="56" rx="12" fill={step === 2 ? "#222a10" : "#1a1a1a"} stroke={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#444"} strokeWidth="1.5" className="svg-move" />
        <text x="180" y="70" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="24" fontWeight="700">
          {step === 0 ? `${ex.dividend} ÷ ${ex.divisor} = ?` : step === 1 ? `${ex.divisor} ×  ?  = ${ex.dividend}` : `${ex.divisor} × ${ans} = ${ex.dividend}`}
        </text>
        <rect x="52" y="114" width="256" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
        <text x="180" y="141" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="14" fontWeight="600">
          {step === 0 ? "Ubah soal bagi jadi soal kali" : step === 1 ? `Cari angka pengali ${ex.divisor}` : `Jawabannya: ${ans}`}
        </text>
      </svg>
    ),
  };
}

// ── 4. CONVERSION / ORDER / NEGATIVE / POWERS ──────────────────────────────
function buildConversionWalkthrough(ex: ConversionExample, step: number): RenderedWalkthrough {
  const perPart = Math.round(100 / ex.den);
  const ans = ex.num * perPart;
  const maxVisualParts = Math.min(ex.den, 10);
  const barW = 300 / maxVisualParts;
  return {
    steps: [
      `1 utuh sama dengan 100%. Bagi 100% ke ${ex.den} bagian: 100 ÷ ${ex.den} = ${perPart}% per bagian.`,
      `Lihat angka atasnya (pembilang): ada ${ex.num} bagian yang diambil.`,
      `Kalikan ${ex.num} × ${perPart}% = ${ans}%. Ketik angkanya saja: ${ans}.`,
    ],
    answerTip: "Cukup ketik angka persennya saja tanpa tanda %.",
    svg: (
      <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
        {Array.from({ length: maxVisualParts }, (_, i) => {
          const active = i < ex.num && (step >= 1 || i === 0);
          return (
            <g key={i}>
              <rect
                x={30 + i * barW}
                y="36"
                width={barW - 3}
                height="54"
                rx="6"
                fill={active ? (step === 2 ? "#c6f24e" : "#e5a93b") : "#1b1b1b"}
                stroke={active ? "transparent" : "#444"}
                strokeWidth="1"
                className="svg-move"
                style={{ transitionDelay: active ? `${i * 65}ms` : "0ms" }}
              />
              {maxVisualParts <= 5 && (
                <text x={30 + i * barW + (barW - 3) / 2} y="68" textAnchor="middle" fill={active ? "#000" : "#949494"} fontSize="13" fontWeight="700">
                  {perPart}%
                </text>
              )}
            </g>
          );
        })}
        <rect x="34" y="114" width="292" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
        <text x="180" y="141" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="14" fontWeight="600">
          {step === 0 ? `1/${ex.den} = 100% ÷ ${ex.den} = ${perPart}%` : step === 1 ? `Ambil ${ex.num} bagian × ${perPart}%` : `${ex.num}/${ex.den} = ${ans}%`}
        </text>
      </svg>
    ),
  };
}

function buildOrderWalkthrough(ex: OrderExample, step: number): RenderedWalkthrough {
  const firstExpr =
    ex.type === "PAREN"
      ? `(${ex.a} ${ex.op} ${ex.b})`
      : ex.type === "MUL_RIGHT"
        ? `${ex.b} × ${ex.c}`
        : `${ex.a} × ${ex.b}`;
  const firstVal =
    ex.type === "PAREN"
      ? ex.op === "+" ? ex.a + ex.b : ex.a - ex.b
      : ex.type === "MUL_RIGHT"
        ? ex.b * ex.c
        : ex.a * ex.b;
  const finalVal =
    ex.type === "PAREN"
      ? firstVal * ex.c
      : ex.type === "MUL_RIGHT"
        ? ex.op === "+" ? ex.a + firstVal : ex.a - firstVal
        : ex.op === "+" ? firstVal + ex.c : firstVal - ex.c;
  const step2Expr =
    ex.type === "PAREN"
      ? `${firstVal} × ${ex.c}`
      : ex.type === "MUL_RIGHT"
        ? `${ex.a} ${ex.op} ${firstVal}`
        : `${firstVal} ${ex.op} ${ex.c}`;

  return {
    steps: [
      `Ingat urutan KABATAKU: yang di dalam kurung ( ) paling duluan, lalu × / ÷, baru + / −.`,
      `Kerjakan ${firstExpr} lebih dulu → hasilnya ${firstVal}.`,
      `Sekarang hitung sisanya: ${step2Expr} = ${finalVal}!`,
    ],
    svg: (
      <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
        <rect x="32" y="32" width="296" height="58" rx="12" fill={step === 2 ? "#222a10" : step === 1 ? "#2b2414" : "#1a1a1a"} stroke={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#444"} strokeWidth="1.5" className="svg-move" />
        <text x="180" y="69" textAnchor="middle" fill={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#fff"} fontSize="24" fontWeight="700">
          {step === 0 ? ex.label : step === 1 ? `${firstExpr} = ${firstVal}` : `${step2Expr} = ${finalVal}`}
        </text>
        <rect x="34" y="114" width="292" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
        <text x="180" y="141" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="13" fontWeight="600">
          {step === 0 ? `Prioritas pertama: kerjakan ${firstExpr}` : step === 1 ? `Ganti ${firstExpr} jadi ${firstVal}` : `Hasil akhir: ${finalVal}`}
        </text>
      </svg>
    ),
  };
}

function buildNegativeWalkthrough(ex: NegativeExample, step: number): RenderedWalkthrough {
  if (ex.subOp === "MUL") {
    const ans = ex.a * ex.b;
    const sameSign = (ex.a < 0 && ex.b < 0) || (ex.a > 0 && ex.b > 0);
    return {
      steps: [
        `Abaikan dulu tanda minusnya, kaliin angkanya biasa: ${Math.abs(ex.a)} × ${Math.abs(ex.b)} = ${Math.abs(ans)}.`,
        sameSign
          ? `Lihat tandanya: sama-sama negatif → hasilnya jadi POSITIF (+).`
          : `Lihat tandanya: satu negatif, satu positif (beda tanda) → hasilnya NEGATIF (−).`,
        `Gabungin tanda + angkanya: ${fmtSigned(ans)}!`,
      ],
      answerTip: "Pakai tombol ± di papan angka (atau tombol - di keyboard) untuk memasukkan tanda minus.",
      svg: (
        <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
          <rect x="36" y="32" width="134" height="58" rx="10" fill={step === 0 ? "#2b2414" : "#1b1b1b"} stroke={step === 0 ? "#e5a93b" : "#444"} strokeWidth="1.5" className="svg-move" />
          <text x="103" y="53" textAnchor="middle" fill="#b4b4b4" fontSize="11">Angka dulu</text>
          <text x="103" y="77" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="700">{Math.abs(ex.a)} × {Math.abs(ex.b)} = {Math.abs(ans)}</text>

          <rect x="190" y="32" width="134" height="58" rx="10" fill={step >= 1 ? "#222a10" : "#1b1b1b"} stroke={step >= 1 ? "#c6f24e" : "#444"} strokeWidth="1.5" className="svg-move" />
          <text x="257" y="53" textAnchor="middle" fill="#b4b4b4" fontSize="11">Cek tanda</text>
          <text x="257" y="77" textAnchor="middle" fill={step >= 1 ? "#c6f24e" : "#666"} fontSize="18" fontWeight="700">
            {sameSign ? "(−) × (−) = +" : "(−) × (+) = −"}
          </text>

          <rect x="52" y="114" width="256" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
          <text x="180" y="141" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="16" fontWeight="700">
            {step === 2 ? `Hasil akhir: ${fmtSigned(ans)}` : "Sama tanda = (+) · Beda tanda = (−)"}
          </text>
        </svg>
      ),
    };
  }

  const delta = ex.subOp === "ADD" ? ex.b : -ex.b;
  const ans = ex.a + delta;
  const goingRight = delta > 0;
  return {
    steps: [
      `Mulai berdiri di titik ${fmtSigned(ex.a)} pada garis bilangan.`,
      goingRight
        ? `Karena ditambah ${ex.b}, jalan ${ex.b} langkah ke KANAN.`
        : `Karena dikurangi ${ex.b}, jalan ${ex.b} langkah ke KIRI.`,
      `Berhenti di angka ${fmtSigned(ans)}!`,
    ],
    answerTip: "Pakai tombol ± di papan angka untuk menulis hasil negatif.",
    svg: (
      <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
        <line x1="28" y1="88" x2="332" y2="88" stroke="#444" strokeWidth="2" />
        <text x={goingRight ? 76 : 284} y="114" textAnchor="middle" fill="#b4b4b4" fontSize="14" fontWeight="600">{fmtSigned(ex.a)}</text>
        <text x="180" y="114" textAnchor="middle" fill="#949494" fontSize="13">0</text>
        <text x={goingRight ? 284 : 76} y="114" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#b4b4b4"} fontSize="14" fontWeight="700">{fmtSigned(ans)}</text>

        {step >= 1 && (
          <path
            key={`neg-${ex.label}`}
            d={goingRight ? "M 76 82 Q 180 18 284 82" : "M 284 82 Q 180 18 76 82"}
            fill="none"
            stroke="#c6f24e"
            strokeWidth="2.5"
            pathLength="1"
            className="svg-draw"
          />
        )}
        <text x="180" y="42" textAnchor="middle" fill="#c6f24e" fontSize="13" fontWeight="700" opacity={step >= 1 ? 1 : 0.2}>
          {goingRight ? `+${ex.b} ke kanan` : `−${ex.b} ke kiri`}
        </text>

        <circle
          cx={goingRight ? 76 : 284}
          cy="88"
          r="7"
          fill={step === 2 ? "#c6f24e" : "#e5a93b"}
          className="svg-move"
          style={{
            transform:
              step >= 1
                ? `translateX(${goingRight ? 208 : -208}px)`
                : "translateX(0px)",
          }}
        />

        <rect x="44" y="128" width="272" height="36" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
        <text x="180" y="151" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="13" fontWeight="600">
          {step === 2 ? `${ex.label} = ${fmtSigned(ans)}` : goingRight ? "Tambah (+) = geser ke kanan" : "Kurang (−) = geser ke kiri"}
        </text>
      </svg>
    ),
  };
}

function buildPowersWalkthrough(ex: PowersExample, step: number): RenderedWalkthrough {
  const sq = ex.base * ex.base;
  const isSqrt = ex.mode === "SQRT";
  return {
    steps: isSqrt
      ? [
          `Akar √${sq} artinya mencari satu angka yang kalau dikali dirinya sendiri jadi ${sq}.`,
          `Coba cek perkalian kembar: ${ex.base} × ${ex.base} = ${sq}.`,
          `Cocok! Jadi √${sq} = ${ex.base}.`,
        ]
      : [
          `${ex.base}² bukan ${ex.base} × 2, tapi ${ex.base} dikalikan dirinya sendiri!`,
          `Tulis ulang biar jelas: ${ex.base} × ${ex.base}.`,
          `Hasilnya: ${sq}!`,
        ],
    svg: (
      <svg viewBox="0 0 360 176" className="h-auto w-full" aria-hidden="true">
        <rect x="116" y="20" width="128" height="74" rx="12" fill={step === 2 ? "#222a10" : "#1b1b1b"} stroke={step === 2 ? "#c6f24e" : step === 1 ? "#e5a93b" : "#444"} strokeWidth="1.5" className="svg-move" />
        <text x="100" y="62" textAnchor="end" fill={step >= 1 ? "#e5a93b" : "#949494"} fontSize="15" fontWeight="700">{step >= 1 || !isSqrt ? ex.base : "?"}</text>
        <text x="180" y="14" textAnchor="middle" fill={step >= 1 ? "#e5a93b" : "#949494"} fontSize="15" fontWeight="700">{step >= 1 || !isSqrt ? ex.base : "?"}</text>
        <text x="180" y="66" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="26" fontWeight="700">
          {isSqrt ? (step === 2 ? ex.base : `√${sq}`) : step === 2 ? sq : `${ex.base} × ${ex.base}`}
        </text>

        <rect x="34" y="114" width="292" height="44" rx="10" fill={step === 2 ? "#222a10" : "#181818"} stroke={step === 2 ? "#c6f24e" : "#333"} className="svg-move" />
        <text x="180" y="141" textAnchor="middle" fill={step === 2 ? "#c6f24e" : "#fff"} fontSize="14" fontWeight="600">
          {isSqrt
            ? step === 0 ? `Angka kembar mana yang hasil kalinya ${sq}?` : step === 1 ? `${ex.base} × ${ex.base} = ${sq}` : `√${sq} = ${ex.base}`
            : step === 0 ? `${ex.base}² = ${ex.base} dikali ${ex.base}` : step === 1 ? `Hitung ${ex.base} × ${ex.base}` : `${ex.base}² = ${sq}`}
        </text>
      </svg>
    ),
  };
}

function renderWalkthrough(example: GuideExample, step: number): RenderedWalkthrough {
  switch (example.kind) {
    case "ADD":
      return buildAddWalkthrough(example, step);
    case "SUB":
      return buildSubWalkthrough(example, step);
    case "MUL":
      return buildMulWalkthrough(example, step);
    case "DIV":
      return buildDivWalkthrough(example, step);
    case "PERCENT":
      return buildPercentWalkthrough(example, step);
    case "FRACTION":
      return buildFractionWalkthrough(example, step);
    case "CONVERSION":
      return buildConversionWalkthrough(example, step);
    case "ORDER":
      return buildOrderWalkthrough(example, step);
    case "NEGATIVE":
      return buildNegativeWalkthrough(example, step);
    case "POWERS":
      return buildPowersWalkthrough(example, step);
  }
}

export function MathGuideSvg({ operation }: { operation: MathOperationValue }) {
  const examples = GUIDE_EXAMPLES[operation];
  const [exampleIdx, setExampleIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);

  const currentExample = examples[exampleIdx] ?? examples[0];
  const walkthrough = renderWalkthrough(currentExample, step);
  const totalSteps = walkthrough.steps.length;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep((prev) => (prev + 1) % totalSteps);
    }, 2800);
    return () => clearInterval(id);
  }, [playing, totalSteps]);

  return (
    <div className="space-y-3.5">
      {/* Multi-example picker (6-8 worked examples) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[var(--muted)]">
          <span>Pilih contoh soal ({examples.length})</span>
          <span className="num text-[var(--faint)]">
            Langkah {step + 1}/{totalSteps}
          </span>
        </div>
        <div
          role="group"
          aria-label="Pilih contoh soal"
          className="flex flex-wrap gap-1.5"
        >
          {examples.map((ex, idx) => {
            const active = idx === exampleIdx;
            return (
              <button
                key={ex.label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setExampleIdx(idx);
                  setStep(0);
                }}
                className={`num inline-flex min-h-8 items-center rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                {ex.kind === "FRACTION" ? (
                  <span className="inline-flex items-center gap-1 py-0.5">
                    <Fraction numerator={ex.n1} denominator={ex.d1} size="sm" />
                    <span>{MATH_OPERATION_SYMBOLS[ex.subOp]}</span>
                    <Fraction numerator={ex.n2} denominator={ex.d2} size="sm" />
                  </span>
                ) : (
                  ex.label
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated SVG Stage */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] px-2 py-2.5">
        {walkthrough.svg}
      </div>

      {/* Step-by-step Navigation + Play/Pause */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Langkah sebelumnya"
            onClick={() => {
              setPlaying(false);
              setStep((prev) => (prev - 1 + totalSteps) % totalSteps);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>

          {walkthrough.steps.map((_, i) => (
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

          <button
            type="button"
            aria-label="Langkah berikutnya"
            onClick={() => {
              setPlaying(false);
              setStep((prev) => (prev + 1) % totalSteps);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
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

      {/* Casual Step-by-Step Explanation */}
      <ol className="space-y-1.5 text-xs leading-relaxed">
        {walkthrough.steps.map((text, idx) => (
          <li key={`${currentExample.label}-${idx}`}>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStep(idx);
              }}
              className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${
                step === idx
                  ? "bg-[var(--raised)] text-[var(--text)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <span className="num mr-1.5 font-semibold text-[var(--faint)]">
                {idx + 1}.
              </span>
              {text}
            </button>
          </li>
        ))}
      </ol>

      {walkthrough.answerTip && (
        <p className="rounded-lg bg-[var(--ground)] px-3 py-2 text-xs text-[var(--muted)]">
          <span className="font-medium text-[var(--text)]">Cara ketik: </span>
          {walkthrough.answerTip}
        </p>
      )}
    </div>
  );
}
