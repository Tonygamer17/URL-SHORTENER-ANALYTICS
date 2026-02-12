import { useEffect } from "react";

type ToastProps = {
  message: string;
  onClose: () => void;
  duration?: number;
};

export default function Toast({ message, onClose, duration = 2200 }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(onClose, duration);
    return () => clearTimeout(timeout);
  }, [message, onClose, duration]);

  if (!message) return null;

  return (
    <div className="toast" role="status" aria-live="polite">
      {message}
    </div>
  );
}
