import { ReactNode } from "react";

interface DangerActionButtonProps {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  className?: string;
}

export function DangerActionButton({ label, onClick, icon, className }: DangerActionButtonProps) {
  return (
    <button onClick={onClick} className={`w-full mt-4 ui-btn ui-btn-danger py-3 ${className ?? ""}`.trim()}>
      {icon}
      {label}
    </button>
  );
}
