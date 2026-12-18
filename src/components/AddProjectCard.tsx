'use client';

import React, { useState } from 'react';
import { createProject } from '@/firebase/functions';
import { FiPlus, FiX } from 'react-icons/fi';

interface AddProjectCardProps {
  refreshFunction: () => Promise<void>;
  onCreated?: (projectName: string, projectId: string) => void;
  onCancel?: () => void;
}

const AddProjectCard: React.FunctionComponent<AddProjectCardProps> = ({
  refreshFunction,
  onCreated,
  onCancel,
}) => {
  const [projectName, setProjectName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = projectName.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const createdId = await createProject(trimmed);
      setProjectName('');
      await refreshFunction();
      onCreated?.(trimmed, createdId);
    } catch (err) {
      console.error('Error adding project:', err);
      setError('Could not create the project. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-line-strong bg-panel p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-txt">
            Create a new document
          </h2>
          <p className="mt-0.5 text-[13px] text-txt-muted">
            Initializes an empty <code className="font-mono text-[12px] text-txt">document.tex</code> workspace ready for XeLaTeX.
          </p>
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close new project form"
            className="rounded p-1.5 text-txt-muted transition-colors hover:bg-elevated hover:text-txt"
          >
            <FiX className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <label htmlFor="new-project-name" className="sr-only">
          Project name
        </label>
        <input
          id="new-project-name"
          type="text"
          maxLength={120}
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="Document title, e.g. Thesis Chapter 2"
          required
          autoFocus
          className="flex-1 rounded border border-line-strong bg-obsidian px-3 py-2 text-[13.5px] text-txt placeholder:text-txt-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
        />

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={submitting || !projectName.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded bg-brand px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiPlus className="h-3.5 w-3.5" />
            <span>{submitting ? 'Creating...' : 'Create project'}</span>
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded border border-line-strong bg-elevated px-3 py-2 text-[13px] font-medium text-txt-muted transition-colors hover:text-txt"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-2.5 text-[12.5px] text-red-400">{error}</p>}
    </form>
  );
};

export default AddProjectCard;
