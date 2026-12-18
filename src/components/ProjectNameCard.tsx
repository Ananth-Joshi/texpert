'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import { FiCheck, FiEdit2, FiFileText, FiTrash2, FiX } from 'react-icons/fi';

interface ProjectCardProps {
  name: string;
  createdAt: Date;
  updatedAt?: Date;
  docId: string;
  onRename?: (docId: string, newName: string) => Promise<void>;
  onDelete?: (docId: string, name: string) => Promise<void>;
}

const ProjectNameCard: React.FunctionComponent<ProjectCardProps> = ({
  name,
  createdAt,
  updatedAt,
  docId,
  onRename,
  onDelete,
}) => {
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const displayDate = updatedAt ?? createdAt;
  const formattedDate = displayDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = displayDate.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  const submitRename = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed || !onRename || busy) return;
    setBusy(true);
    try {
      await onRename(docId, trimmed);
      setRenaming(false);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!onDelete || busy) return;
    setBusy(true);
    try {
      await onDelete(docId, name);
    } finally {
      setBusy(false);
    }
  };

  if (renaming) {
    return (
      <form
        onSubmit={submitRename}
        className="flex flex-col gap-2 bg-elevated/60 px-4 py-3 sm:grid sm:grid-cols-12 sm:items-center sm:gap-4 sm:px-5"
      >
        <div className="sm:col-span-8">
          <input
            type="text"
            maxLength={120}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            autoFocus
            required
            className="w-full rounded border border-brand bg-obsidian px-3 py-1.5 text-[13.5px] text-txt focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2 sm:col-span-4">
          <button
            type="submit"
            disabled={busy || !draftName.trim()}
            className="inline-flex items-center gap-1 rounded bg-brand px-3 py-1 text-[12.5px] font-medium text-white hover:bg-brand-hover disabled:opacity-50"
          >
            <FiCheck className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRenaming(false);
              setDraftName(name);
            }}
            className="inline-flex items-center gap-1 rounded border border-line-strong bg-panel px-2.5 py-1 text-[12.5px] text-txt-muted hover:text-txt"
          >
            <FiX className="h-3.5 w-3.5" />
            <span>Cancel</span>
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="group flex flex-col gap-2 bg-panel px-4 py-3.5 transition-colors hover:bg-elevated/70 sm:grid sm:grid-cols-12 sm:items-center sm:gap-4 sm:px-5">
      <Link
        href={`/projects/${docId}`}
        className="flex min-w-0 items-center gap-3 sm:col-span-6"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-line-strong bg-obsidian text-brand">
          <FiFileText className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="truncate text-[14.5px] font-semibold text-txt group-hover:text-white">
            {name}
          </div>
          <div className="font-mono text-[11.5px] text-txt-subtle">
            document.tex
          </div>
        </div>
      </Link>

      <div className="text-[13px] text-txt-muted sm:col-span-3">
        <span>{formattedDate}</span>
        <span className="ml-2 text-txt-subtle">{formattedTime}</span>
      </div>

      <div className="flex items-center justify-end gap-2 sm:col-span-3">
        {confirmingDelete ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={confirmDelete}
              className="rounded border border-red-800 bg-red-950/70 px-2.5 py-1 text-[12px] font-medium text-red-200 hover:bg-red-900/70 disabled:opacity-50"
            >
              {busy ? 'Deleting...' : 'Confirm delete'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="rounded border border-line bg-obsidian px-2 py-1 text-[12px] text-txt-muted hover:text-txt"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            {onRename && (
              <button
                type="button"
                onClick={() => {
                  setDraftName(name);
                  setRenaming(true);
                }}
                title="Rename project"
                className="rounded p-1.5 text-txt-subtle opacity-75 transition-colors hover:bg-obsidian hover:text-txt group-hover:opacity-100"
              >
                <FiEdit2 className="h-3.5 w-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                title="Delete project"
                className="rounded p-1.5 text-txt-subtle opacity-75 transition-colors hover:bg-red-950/60 hover:text-red-400 group-hover:opacity-100"
              >
                <FiTrash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <Link
              href={`/projects/${docId}`}
              className="rounded border border-line-strong bg-obsidian px-3 py-1 text-[12.5px] font-medium text-txt transition-colors hover:border-brand hover:bg-brand hover:text-white"
            >
              Open
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default ProjectNameCard;
