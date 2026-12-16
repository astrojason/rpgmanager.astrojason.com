"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import MarkdownEditor from "@/components/MarkdownEditor";
import type { AutoLinkEntity } from "@/utils/markdown";
import { renderMarkdownWithLinks } from "@/utils/markdown";

export const fieldClass =
  "w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl py-2 px-3.5 outline-none";

export function Field({ label, children, className = "mb-4" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="grim-label block mb-1.5">{label}</span>
      {children}
    </label>
  );
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  label: string;
  value: string | number | undefined | null;
  onChange: (value: string) => void;
};

export function TextField({ label, value, onChange, className, type = "text", ...input }: TextFieldProps) {
  return (
    <Field label={label} className={className}>
      <input {...input} type={type} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={fieldClass} />
    </Field>
  );
}

export type Option = string | { value: string; label: string };

interface SelectFieldProps {
  label: string;
  value: string | undefined | null;
  onChange: (value: string) => void;
  options: readonly Option[];
  /** Label of a leading empty-value option. */
  blank?: string;
}

export function SelectField({ label, value, onChange, options, blank }: SelectFieldProps) {
  return (
    <Field label={label}>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={fieldClass}>
        {blank !== undefined && <option value="">{blank}</option>}
        {options.map((option) => {
          const { value: v, label: text } = typeof option === "string" ? { value: option, label: option } : option;
          return <option key={v} value={v}>{text}</option>;
        })}
      </select>
    </Field>
  );
}

interface MarkdownFieldProps {
  label: string;
  value: string | undefined | null;
  onChange: (value: string) => void;
  rows?: number;
  linkEntities?: AutoLinkEntity[];
  placeholder?: string;
}

export function MarkdownField({ label, value, onChange, rows = 4, linkEntities, placeholder }: MarkdownFieldProps) {
  return (
    <div className="mb-4">
      <MarkdownEditor
        value={value || ""}
        onChange={onChange}
        rows={rows}
        label={label}
        linkEntities={linkEntities}
        placeholder={placeholder}
      />
    </div>
  );
}

export function Checkbox({ label, checked, onChange }: { label: string; checked: boolean | undefined; onChange: (checked: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer font-body text-lg text-grim-ink-2 mb-4">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="accent-grim-blood" />
      <span>{label}</span>
    </label>
  );
}

export function MarkdownSection({ title, text }: { title: string; text: string | undefined | null }) {
  if (!text) return null;
  return (
    <div className="mb-5">
      <div className="grim-label mb-2">{title}</div>
      <div className="grim-flavor" dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(text, true) }} />
    </div>
  );
}
