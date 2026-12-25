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
      title={`Cara mudah: ${MATH_OPERATION_LABELS[operation]}`}
      subtitle="Pilih contoh soal di bawah lalu ikuti animasinya pelan-pelan."
      size="lg"
      onClose={onClose}
    >
      <MathGuideSvg operation={operation} />
    </Modal>
  );
}
