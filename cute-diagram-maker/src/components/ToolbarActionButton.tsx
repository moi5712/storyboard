import { ReactNode } from "react";
import { cn } from "../lib/utils";

interface ToolbarActionButtonProps {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  tone: "pink" | "blue";
}

export function ToolbarActionButton({ label, icon, onClick, tone }: ToolbarActionButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "ui-btn px-4 py-2 shrink-0 hover:opacity-90",
        tone === "pink" ? "ui-btn-primary-pink" : "ui-btn-primary-blue"
      )}
    >
      {icon}
      <span className="whitespace-nowrap ui-tight-text">{label}</span>
    </button>
  );
}
