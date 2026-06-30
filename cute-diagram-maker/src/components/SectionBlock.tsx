import { ReactNode } from "react";

interface SectionBlockProps {
  label: string;
  className?: string;
  children: ReactNode;
}

export function SectionBlock({ label, className, children }: SectionBlockProps) {
  return (
    <div className={className}>
      <label className="ui-section-label">{label}</label>
      {children}
    </div>
  );
}
