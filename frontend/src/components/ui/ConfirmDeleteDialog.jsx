import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Dialog from "./Dialog";
import { errorMessage } from "../../utils/errors";

// Confirmation before a deletion; replaces window.confirm.
//
// `onConfirm` sends the request. On success it closes the dialog itself (by
// unmounting it) and returns nothing; on failure it returns
// { body, fallbackKey } for errorMessage, and the reason shows in this dialog.
export default function ConfirmDeleteDialog({ title, message, opener, onConfirm, onClose }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const sending = useRef(false);
  const cancelRef = useRef(null);

  // The disabled buttons lost focus during the request: back to the safe one.
  useEffect(() => {
    if (failure) cancelRef.current?.focus();
  }, [failure]);

  const confirm = async () => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setFailure(null);

    const result = await onConfirm();
    if (result) {
      sending.current = false;
      setBusy(false);
      setFailure(result);
    }
  };

  return (
    <Dialog
      title={title}
      onClose={onClose}
      closeDisabled={busy}
      opener={opener}
      initialFocusRef={cancelRef}
    >
      <p className="wrap-anywhere">{message}</p>

      {failure && (
        <p
          role="alert"
          className="mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-100 dark:border-red-900/40 type-secondary"
        >
          {errorMessage(failure.body, failure.fallbackKey)}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          ref={cancelRef}
          type="button"
          onClick={onClose}
          disabled={busy}
          className="py-3 rounded-2xl border border-gray-200 dark:border-gray-700 font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/60 transition-colors disabled:opacity-50"
        >
          {t("common.cancel")}
        </button>
        <button
          type="button"
          onClick={confirm}
          disabled={busy}
          className="py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors disabled:opacity-50"
        >
          {busy ? t("settings.deleting") : t("common.delete")}
        </button>
      </div>
    </Dialog>
  );
}
