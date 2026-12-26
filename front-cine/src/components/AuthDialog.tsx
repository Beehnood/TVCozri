import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import "./AuthDialog.css";

type Props = {
  title: "Connexion" | "Inscription";
  onClose: () => void;
  children: ReactNode;
};

export function AuthDialog({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
    return () => dialog.close?.();
  }, []);

  return createPortal(
    <dialog
      ref={ref}
      aria-label={title}
      className={title === "Inscription" ? "auth-card auth-wide" : "auth-card"}
      onCancel={onClose}
    >
      <button className="auth-close" type="button" aria-label="Fermer" onClick={onClose}>
        <X size={20} />
      </button>
      <h2>{title}</h2>
      {children}
    </dialog>,
    document.body,
  );
}
