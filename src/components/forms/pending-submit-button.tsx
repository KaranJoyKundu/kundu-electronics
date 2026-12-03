"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

interface PendingSubmitButtonProps {
  children: ReactNode;
  className: string;
  pendingLabel?: string;
  name?: string;
  value?: string;
  disabled?: boolean;
}

export function PendingSubmitButton({
  children,
  className,
  pendingLabel = "Saving…",
  name,
  value,
  disabled = false,
}: PendingSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      className={className}
      type="submit"
      name={name}
      value={value}
      disabled={disabled || pending}
      aria-busy={pending}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
