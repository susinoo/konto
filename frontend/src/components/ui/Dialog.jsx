import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

const FOCUSABLE = "button:not(:disabled), select:not(:disabled), input:not(:disabled), a[href]";

// Centered modal dialog with a title and a close button. Mount it to open it,
// unmount it to close it.
//
// Focus moves to `initialFocusRef` (default: the close button) and goes back to
// `opener` on close. Pass the opener from the click event: Safari doesn't focus
// a tapped button, so document.activeElement is only a fallback.
// `closeDisabled` blocks the close button, Escape and the backdrop.
export default function Dialog({
  title,
  onClose,
  closeDisabled = false,
  opener = null,
  initialFocusRef = null,
  children,
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const focusTargets = useRef({ opener, initialFocusRef });
  const closing = useRef({ onClose, closeDisabled });

  useEffect(() => {
    closing.current = { onClose, closeDisabled };
  });

  useEffect(() => {
    const { opener, initialFocusRef } = focusTargets.current;
    const returnTo = opener ?? document.activeElement;
    (initialFocusRef ?? closeRef).current?.focus();

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (!closing.current.closeDisabled) closing.current.onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      // Keep Tab inside the dialog.
      const items = [...panelRef.current.querySelectorAll(FOCUSABLE)];
      const index = items.indexOf(document.activeElement);
      const leaving = index === -1 || index === (e.shiftKey ? 0 : items.length - 1);
      if (leaving) {
        e.preventDefault();
        items.at(e.shiftKey ? -1 : 0)?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (returnTo?.isConnected) returnTo.focus();
    };
  }, []);

  // In a portal, above the bottom sheets (z-50) that can open a dialog.
  return createPortal(
    <div className="relative z-[60]">
      <button
        type="button"
        tabIndex={-1}
        className="fixed inset-0 bg-black/40"
        onClick={onClose}
        disabled={closeDisabled}
        aria-label={t("common.close")}
      />

      {/* The wrapper lets taps through to the backdrop (pointer-events-none);
          only the panel catches them. */}
      <div
        className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div
          ref={panelRef}
          className="pointer-events-auto w-full max-w-sm max-h-[85dvh] overflow-y-auto bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-2xl p-4"
        >
          <div className="flex items-center justify-between gap-3 mb-3">
            <h3 id={titleId} className="type-section text-gray-900 dark:text-white">
              {title}
            </h3>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              disabled={closeDisabled}
              className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
              aria-label={t("common.close")}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
