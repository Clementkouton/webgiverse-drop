"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type BatchTaskStatus = "pending" | "processing" | "done" | "error";

export interface BatchTask {
  id: string;
  name: string;
  tool: string;
  toolLabel: string;
  kind: "video" | "audio" | "image";
  status: BatchTaskStatus;
  detail?: string;
  createdAt: number;
  updatedAt: number;
}

interface BatchState {
  tasks: BatchTask[];
  /** Fichiers images en attente transférés depuis la Dropzone universelle (mémoire vive, non persistés) */
  pendingFiles: { file: File; suggestedTool?: string }[];
  addTask: (task: Omit<BatchTask, "id" | "createdAt" | "updatedAt">) => string;
  updateTask: (id: string, patch: Partial<Pick<BatchTask, "status" | "detail">>) => void;
  removeTask: (id: string) => void;
  clearDone: () => void;
  setPendingFiles: (files: { file: File; suggestedTool?: string }[]) => void;
  consumePendingFiles: () => { file: File; suggestedTool?: string }[];
}

function id(): string {
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const useBatchStore = create<BatchState>()(
  persist(
    (set, get) => ({
      tasks: [],
      pendingFiles: [],
      addTask: (task) => {
        const taskId = id();
        set((state) => ({
          tasks: [
            { ...task, id: taskId, createdAt: Date.now(), updatedAt: Date.now() },
            ...state.tasks,
          ].slice(0, 60),
        }));
        return taskId;
      },
      updateTask: (taskId, patch) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId ? { ...t, ...patch, updatedAt: Date.now() } : t
          ),
        })),
      removeTask: (taskId) => set((state) => ({ tasks: state.tasks.filter((t) => t.id !== taskId) })),
      clearDone: () => set((state) => ({ tasks: state.tasks.filter((t) => t.status !== "done") })),
      setPendingFiles: (files) => set({ pendingFiles: files }),
      consumePendingFiles: () => {
        const files = get().pendingFiles;
        set({ pendingFiles: [] });
        return files;
      },
    }),
    {
      name: "wd-batch-kanban",
      partialize: (state) => ({ tasks: state.tasks }),
    }
  )
);
