import { useEffect } from 'react'

export default function Modal({
  open,
  title,
  onClose,
  onSubmit,
  children,
  submitLabel = 'Enregistrer',
  cancelLabel = 'Annuler',
  submitting = false,
}) {
  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  function handleSubmit(e) {
    e.preventDefault()
    onSubmit?.(e)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div
        className="absolute inset-0 bg-text/40"
        onClick={onClose}
        aria-hidden
      />
      <form
        onSubmit={handleSubmit}
        className="relative bg-surface rounded-card w-full max-w-md p-6 shadow-lg"
      >
        <h2 className="font-poppins text-lg text-text mb-4">{title}</h2>
        <div className="space-y-4">{children}</div>
        <div className="flex justify-end gap-2 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="bg-chip text-text rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? '…' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  )
}
