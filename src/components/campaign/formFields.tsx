"use client";

import { useState, type ReactNode } from "react";
import MarkdownEditor from "@/components/MarkdownEditor";
import type { LinkEntity } from "@/components/EntityLinkPicker";

const inputClass = "w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl py-2 px-3 outline-none";
const labelClass = "block font-mono text-sm tracking-widest-2 uppercase text-grim-ink-3 mb-1.5";

function Labelled({ label, full, children }: { label: string; full?: boolean; children: ReactNode }) {
  return (
    <label className={`block ${full ? "col-span-full" : ""}`}>
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

interface InputProps {
  label: string;
  value: string | undefined | null;
  onChange: (value: string) => void;
  full?: boolean;
}

export function ModalInput({ label, value, onChange, full }: InputProps) {
  return (
    <Labelled label={label} full={full}>
      <input type="text" value={value || ""} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </Labelled>
  );
}

export function ModalSelect({ label, value, onChange, options }: InputProps & { options: ReadonlyArray<string | { value: string; label: string }> }) {
  return (
    <Labelled label={label}>
      <select value={value || ""} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        {options.map((option) => {
          const { value: v, label: text } = typeof option === "string" ? { value: option, label: option } : option;
          return <option key={v} value={v}>{text}</option>;
        })}
      </select>
    </Labelled>
  );
}

interface MarkdownProps {
  label: string;
  value: string | undefined | null;
  onChange: (value: string) => void;
  rows: number;
  linkEntities: LinkEntity[];
}

export function ModalMarkdown({ label, value, onChange, rows, linkEntities }: MarkdownProps) {
  return (
    <div>
      <MarkdownEditor value={value || ""} onChange={onChange} rows={rows} label={label} linkEntities={linkEntities} />
    </div>
  );
}

export function ModalCheckbox({ label, checked, onChange }: { label: string; checked: boolean | undefined; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer font-head text-lg text-grim-ink-2 tracking-wider">
      <input type="checkbox" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} className="accent-grim-ember" />
      {label}
    </label>
  );
}

interface CheckListProps {
  label: string;
  options: Array<{ id: string; name: string }>;
  selected: string[] | undefined;
  onChange: (ids: string[]) => void;
  /** Placeholder of a box that filters the options by name. */
  filterPlaceholder?: string;
}

/** A scrolling list of checkboxes for picking linked records. */
export function CheckList({ label, options, selected = [], onChange, filterPlaceholder }: CheckListProps) {
  const [filter, setFilter] = useState("");
  const shown = options.filter((option) => option.name.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div>
      <div className={labelClass}>{label}</div>
      {filterPlaceholder && (
        <input type="text" placeholder={filterPlaceholder} value={filter} onChange={(e) => setFilter(e.target.value)}
          className="w-full bg-grim-bg-3 border border-grim-line-2 border-b-0 text-grim-ink font-body text-lg py-1.5 px-2.5 outline-none" />
      )}
      <div className="max-h-40 overflow-y-auto border border-grim-line-2 py-1.5 bg-grim-bg-3">
        {shown.map(({ id, name }) => {
          const checked = selected.includes(id);
          return (
            <label key={id} className={`flex items-center gap-2.5 py-1 px-3.5 cursor-pointer ${checked ? "bg-grim-ember/12" : "odd:bg-gray-500/10 hover:bg-gray-500/20 transition-colors"}`}>
              <input type="checkbox" checked={checked} className="accent-grim-ember"
                onChange={(e) => onChange(e.target.checked ? [...selected, id] : selected.filter((x) => x !== id))} />
              <span className="font-body text-lg text-grim-ink-2">{name}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
