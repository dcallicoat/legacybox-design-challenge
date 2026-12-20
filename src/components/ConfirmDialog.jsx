import { useRef } from 'react'
import Modal, { ModalActions } from './Modal'
import { Button } from './ui'

/** Small alert dialog stacked over another modal. Focus starts on the safe choice. */
export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }) {
  const cancelRef = useRef(null)
  return (
    <Modal title={title} onClose={onCancel} initialFocusRef={cancelRef} width={520} role="alertdialog">
      <p className="mt-[18px] text-[17px] leading-[1.35] text-black">{message}</p>
      <ModalActions className="mt-[30px]">
        <Button ref={cancelRef} size="lg" className="w-[98px]" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="lg" variant="danger" className="w-[110px]" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </ModalActions>
    </Modal>
  )
}
