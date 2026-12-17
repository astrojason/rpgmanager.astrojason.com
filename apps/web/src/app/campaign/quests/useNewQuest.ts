"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toErrorMessage } from "@/components/ErrorBlock";
import { authFetch } from "@/utils/authFetch";
import { assertOk } from "@/utils/httpError";

/** The inline "new errand" form. */
export function useNewQuest() {
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [newQuestName, setNewQuestName] = useState("");
  const [newQuestStatus, setNewQuestStatus] = useState("active");
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreateQuest = async () => {
    if (!newQuestName.trim()) {
      setCreateError("An errand must have a name.");
      return;
    }
    setCreateError("");
    setCreating(true);
    try {
      const payload = { id: `quest-${Date.now()}`, name: newQuestName.trim(), status: newQuestStatus, notes: [] };
      const response = await authFetch('/api/data/quests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      await assertOk(response, 'Create quest');
      await queryClient.invalidateQueries({ queryKey: ['/api/data/quests'] });
      setIsCreating(false);
      setNewQuestName("");
      setNewQuestStatus("active");
    } catch (error) {
      setCreateError(toErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewQuestName("");
    setNewQuestStatus("active");
    setCreateError("");
  };

  return {
    isCreating, setIsCreating, newQuestName, setNewQuestName, newQuestStatus, setNewQuestStatus,
    createError, setCreateError, creating, handleCreateQuest, handleCancelCreate,
  };
}
