import React from "react";
import { AlertTriangle, CheckCircle2, Info, LogOut, X } from "lucide-react";

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => {
        const Icon =
          toast.type === "error"
            ? AlertTriangle
            : toast.type === "info"
              ? Info
              : CheckCircle2;
        return (
          <div key={toast.id} className={`toast toast-${toast.type || "success"}`}>
            <Icon size={18} className="toast-icon" />
            <span>{toast.message}</span>
            <button
              type="button"
              className="toast-close"
              aria-label="Close notification"
              onClick={() => onDismiss(toast.id)}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ConfirmDialog({ dialog, loading, onCancel, onConfirm }) {
  if (!dialog) return null;

  const isDanger = dialog.tone === "danger";
  const Icon = dialog.icon === "logout" ? LogOut : AlertTriangle;

  return (
    <div className="overlay" onMouseDown={loading ? undefined : onCancel}>
      <div
        className="modal confirm-modal"
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className={`confirm-icon ${isDanger ? "danger" : "primary-tone"}`}>
          <Icon size={24} />
        </div>
        <h3>{dialog.title}</h3>
        <p className="muted">{dialog.message}</p>
        <div className="confirm-actions">
          <button
            type="button"
            className="secondary"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className={isDanger ? "danger-btn" : "primary"}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Please wait..." : dialog.confirmText || "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
