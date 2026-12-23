import { useRef } from "react";
import { useTranslation } from "react-i18next";
import Dialog from "./Dialog";
import { errorMessage } from "../../utils/errors";

// A failure the user has to acknowledge; replaces alert(). `error` is
// { body, fallbackKey }, translated at render time by errorMessage, plus an
// optional opener (see Dialog).
export default function MessageDialog({ error, onClose }) {
  const { t } = useTranslation();
  const buttonRef = useRef(null);

  return (
    <Dialog
      title={t("common.error")}
      onClose={onClose}
      opener={error.opener}
      initialFocusRef={buttonRef}
    >
      <p className="wrap-anywhere">{errorMessage(error.body, error.fallbackKey)}</p>
      <button
        ref={buttonRef}
        type="button"
        onClick={onClose}
        className="mt-4 w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-2xl transition-colors"
      >
        {t("common.close")}
      </button>
    </Dialog>
  );
}
