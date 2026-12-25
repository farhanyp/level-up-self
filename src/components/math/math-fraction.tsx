import {
  MATH_OPERATION_SYMBOLS,
  type BaseMathOperation,
  type MathAttemptOperation,
} from "@/lib/math-engine";

/**
 * Vertically stacked mathematical fraction (numerator over horizontal bar over denominator).
 */
export function Fraction({
  numerator,
  denominator,
  size = "md",
  className = "",
}: {
  numerator: number | string;
  denominator: number | string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const numSize =
    size === "lg"
      ? "text-4xl sm:text-5xl leading-none"
      : size === "sm"
        ? "text-xs leading-none"
        : "text-sm leading-none";
  const barPad =
    size === "lg" ? "px-3 pb-1.5" : size === "sm" ? "px-1 pb-0.5" : "px-1.5 pb-0.5";
  const barWidth = size === "lg" ? "border-b-2" : "border-b";

  return (
    <span
      className={`num inline-flex flex-col items-center align-middle ${className}`}
      aria-label={`${numerator} per ${denominator}`}
    >
      <span className={`${numSize} ${barPad} ${barWidth} border-current`}>
        {numerator}
      </span>
      <span className={`${numSize} ${size === "lg" ? "pt-1.5" : "pt-0.5"}`}>
        {denominator}
      </span>
    </span>
  );
}

/**
 * Renders any math expression consistently (arithmetic, percent, stacked fraction, conversion, etc.).
 */
export function MathPrompt({
  operation,
  leftOperand,
  rightOperand,
  subOperation,
  promptText,
  leftDen,
  rightDen,
  size = "md",
}: {
  operation: MathAttemptOperation;
  leftOperand: number;
  rightOperand: number;
  subOperation?: string | null;
  promptText?: string | null;
  leftDen?: number | null;
  rightDen?: number | null;
  size?: "sm" | "md" | "lg";
}) {
  const gap = size === "lg" ? "gap-3 sm:gap-4" : "gap-1.5";

  if (operation === "FRACTION") {
    const sym =
      MATH_OPERATION_SYMBOLS[(subOperation as BaseMathOperation) ?? "ADD"] ?? "+";
    return (
      <span className={`num inline-flex items-center ${gap}`}>
        <Fraction
          numerator={leftOperand}
          denominator={leftDen ?? 1}
          size={size}
        />
        <span className={size === "lg" ? "text-4xl text-[var(--muted)]" : "text-[var(--faint)]"}>
          {sym}
        </span>
        <Fraction
          numerator={rightOperand}
          denominator={rightDen ?? 1}
          size={size}
        />
      </span>
    );
  }

  if (operation === "CONVERSION") {
    return (
      <span className={`num inline-flex items-center ${gap}`}>
        <Fraction
          numerator={leftOperand}
          denominator={leftDen ?? 1}
          size={size}
        />
        <span className={size === "lg" ? "text-2xl text-[var(--muted)]" : "text-xs text-[var(--faint)]"}>
          = ?%
        </span>
      </span>
    );
  }

  if (promptText) {
    return <span className="num">{promptText}</span>;
  }

  if (operation === "PERCENT") {
    return (
      <span className="num">
        {leftOperand}% <span className="text-[var(--muted)]">×</span> {rightOperand}
      </span>
    );
  }

  if (operation === "POWERS") {
    return (
      <span className="num">
        {subOperation === "SQRT" ? `√${leftOperand}` : `${leftOperand}²`}
      </span>
    );
  }

  const baseOp =
    operation === "NEGATIVE"
      ? ((subOperation as BaseMathOperation) ?? "ADD")
      : (operation as BaseMathOperation);
  const sym = MATH_OPERATION_SYMBOLS[baseOp] ?? "+";
  const rightStr = rightOperand < 0 ? `(${rightOperand})` : String(rightOperand);
  return (
    <span className="num">
      {`${leftOperand} ${sym} ${rightStr}`.replace(/-/g, "−")}
    </span>
  );
}

/**
 * Formats a fraction answer or plain integer answer visually.
 */
export function MathAnswer({
  value,
  denominator,
  size = "sm",
  suffix,
  className = "",
}: {
  value: number;
  denominator?: number | null;
  size?: "sm" | "md";
  suffix?: string;
  className?: string;
}) {
  if (denominator && denominator > 1) {
    return (
      <Fraction
        numerator={value}
        denominator={denominator}
        size={size}
        className={className}
      />
    );
  }
  const formatted = String(value).replace(/-/g, "−");
  return (
    <span className={`num ${className}`}>
      {formatted}
      {suffix ?? ""}
    </span>
  );
}
