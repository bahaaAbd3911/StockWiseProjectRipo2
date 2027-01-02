import { useLang } from "../../../hooks/useLang";
import Button from "./Button";
import Modal from "./Modal";

// Asks before something that cannot be undone. cancelLabel, confirmLabel and
// icon default to the wording of a delete.
export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel,
  icon = "fa-solid fa-trash",
  onConfirm,
  onCancel,
}) {
  const { tr } = useLang();

  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button variant="ghost" autoFocus onClick={onCancel}>
            {cancelLabel ?? tr("Cancel", "إلغاء")}
          </Button>
          <Button variant="danger" icon={icon} onClick={onConfirm}>
            {confirmLabel ?? tr("Delete", "حذف")}
          </Button>
        </>
      }
    >
      <p style={{ margin: 0, lineHeight: 1.6 }}>{message}</p>
    </Modal>
  );
}
