"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useRecordActions } from "@/hooks/useRecords";
import type { UserNote } from "@/types/interfaces";

interface Options<T> {
  url: string;
  /** Where to go once the record is deleted. */
  listPath: string;
  noun: string;
  record: T | null;
}

/** The edit form, delete confirmation and note updates of a detail page. */
export function useRecordEditor<T extends { id?: string | number }>({ url, listPath, noun, record }: Options<T>) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [showEditForm, setShowEditForm] = useState(false);
  const [editing, setEditing] = useState<Partial<T>>({});
  const [confirmState, setConfirmState] = useState<{ message: string; onConfirm: () => Promise<void> } | null>(null);
  const actions = useRecordActions(url, setError);

  const startEditing = () => {
    if (!record) return;
    setEditing({ ...record });
    setShowEditForm(true);
  };

  const save = async (data: Partial<T>) => {
    if (!(await actions.save(data))) return;
    setShowEditForm(false);
    setEditing({});
  };

  const askDelete = () => {
    if (!record) return;
    setConfirmState({
      message: `Are you sure you want to delete this ${noun}?`,
      onConfirm: async () => {
        if (await actions.remove(String(record.id))) router.push(listPath);
        else setConfirmState(null);
      },
    });
  };

  const saveNotes = async (notes: UserNote[]) => {
    if (record) await actions.saveNotes(String(record.id), notes);
  };

  return {
    error, setError, showEditForm, setShowEditForm, editing, setEditing,
    startEditing, save, askDelete, saveNotes, confirmState, closeConfirm: () => setConfirmState(null),
  };
}
