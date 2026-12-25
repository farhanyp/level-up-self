"use client";

import {
  MATH_OPERATION_LABELS,
  type MathOperationValue,
} from "@/lib/math-engine";
import { Modal } from "@/components/ui/modal";
import { MathGuideSvg } from "./math-guide-svg";

export function MathGuideModal({
  operation,
  onClose,
}: {
  operation: MathOperationValue;
  onClose: () => void;
}) {
  return (
    <Modal
      title={`Panduan ${MATH_OPERATION_LABELS[operation]}`}
      subtitle="Contoh umum — bukan jawaban dari soal yang sedang aktif."
      onClose={onClose}
    >
      <MathGuideSvg operation={operation} />
    </Modal>
  );
}
