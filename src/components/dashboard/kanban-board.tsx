"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  IconCircleCheck,
  IconLoader2,
  IconClock,
  IconAlertCircle,
  IconX,
  IconTrash,
} from "@tabler/icons-react";
import { useBatchStore, type BatchTaskStatus } from "@/lib/batch-store";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<
  BatchTaskStatus,
  { label: string; icon: React.ComponentType<{ size?: number; className?: string }>; className: string }
> = {
  pending: {
    label: "En attente",
    icon: IconClock,
    className: "bg-secondary text-muted-foreground border-border",
  },
  processing: {
    label: "En traitement",
    icon: IconLoader2,
    className: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#16203A] dark:border-[#1E3A8A] dark:text-[#93B4FF]",
  },
  done: {
    label: "Terminé",
    icon: IconCircleCheck,
    className: "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0] dark:bg-[#0D1E17] dark:border-[#065F46] dark:text-[#6EE7B7]",
  },
  error: {
    label: "Erreur",
    icon: IconAlertCircle,
    className: "bg-[#FEF2F2] text-[#DC2626] border-[#FECACA] dark:bg-[#1F1213] dark:border-[#7F1D1D] dark:text-[#FCA5A5]",
  },
};

/** Tableau Kanban de suivi des tâches par lot (persisté en localStorage) */
export function KanbanBoard({ compact = false }: { compact?: boolean }) {
  const tasks = useBatchStore((s) => s.tasks);
  const removeTask = useBatchStore((s) => s.removeTask);
  const clearDone = useBatchStore((s) => s.clearDone);

  const grouped: Record<BatchTaskStatus, typeof tasks> = {
    pending: tasks.filter((t) => t.status === "pending"),
    processing: tasks.filter((t) => t.status === "processing"),
    done: tasks.filter((t) => t.status === "done"),
    error: tasks.filter((t) => t.status === "error"),
  };

  const columns: BatchTaskStatus[] = compact ? ["pending", "processing", "done"] : ["pending", "processing", "done", "error"];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Suivi des tâches par lot</h2>
          <p className="text-sm text-muted-foreground">Téléchargements et traitements d&apos;images en cours</p>
        </div>
        {grouped.done.length > 0 && (
          <button
            onClick={clearDone}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary transition-colors"
          >
            <IconTrash size={13} /> Nettoyer terminés
          </button>
        )}
      </div>

      <div className={cn("grid gap-3", compact ? "grid-cols-3" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4")}>
        {columns.map((status) => {
          const cfg = STATUS_CONFIG[status];
          const items = grouped[status];
          return (
            <div key={status} className="rounded-xl border border-border bg-background p-3">
              <div className="mb-3 flex items-center justify-between">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold", cfg.className)}>
                  <cfg.icon size={13} className={status === "processing" ? "animate-spin" : undefined} />
                  {cfg.label}
                </span>
                <span className="text-xs font-bold text-muted-foreground">{items.length}</span>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto">
                <AnimatePresence initial={false}>
                  {items.length === 0 && (
                    <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground/60">
                      Aucune tâche
                    </p>
                  )}
                  {items.map((task) => (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      className="group rounded-lg border border-border bg-card p-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 flex-1 truncate text-xs font-medium" title={task.name}>
                          {task.name}
                        </p>
                        <button
                          onClick={() => removeTask(task.id)}
                          aria-label="Supprimer la tâche"
                          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                        >
                          <IconX size={13} />
                        </button>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-muted-foreground/70 truncate">{task.toolLabel}</span>
                        {task.detail && (
                          <span className="shrink-0 text-[10px] font-medium text-muted-foreground">{task.detail}</span>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
