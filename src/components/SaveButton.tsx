'use client';

import { auth } from '@/firebase/firebaseconfig';
import { fetchProjectContent, saveProjectContent } from '@/firebase/functions';
import { onAuthStateChanged } from 'firebase/auth';
import { useParams } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { FiCheck, FiSave } from 'react-icons/fi';

interface SaveButtonProps {
  data: string;
  onDirtyChange?: (dirty: boolean) => void;
}

function SaveButton({ data, onDirtyChange }: SaveButtonProps) {
  const [serverContent, setServerContent] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const params = useParams();
  const projectId = params.projectId as string | undefined;

  const fetchContent = useCallback(async () => {
    if (!projectId || !auth.currentUser) return;
    try {
      const content = await fetchProjectContent(projectId);
      setServerContent(content ?? '');
    } catch (e) {
      console.error('Error fetching latest content:', e);
    }
  }, [projectId]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        fetchContent();
      }
    });
    return () => unsubscribe();
  }, [fetchContent]);

  const isDirty = serverContent !== null && serverContent !== data;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const handleSave = useCallback(async () => {
    if (!projectId || saving) return;
    setSaving(true);
    setSaveError(false);
    try {
      await saveProjectContent({ projectId, content: data });
      setServerContent(data);
    } catch (e) {
      console.error('Failed to save project:', e);
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }, [projectId, data, saving]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  if (!isDirty && serverContent !== null) {
    return (
      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        title="All changes saved (Ctrl+S)"
        className="inline-flex items-center gap-1.5 rounded border border-line bg-obsidian px-3 py-1.5 text-[12.5px] font-medium text-txt-muted transition-colors hover:border-line-strong hover:text-txt"
      >
        <FiCheck className="h-3.5 w-3.5 text-emerald-400" />
        <span>Saved</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSave}
      disabled={saving}
      title={saveError ? 'Save failed — click to retry (Ctrl+S)' : 'Save changes (Ctrl+S)'}
      className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-[12.5px] font-medium transition-colors disabled:opacity-60 ${
        saveError
          ? 'border-red-700 bg-red-950/70 text-red-200 hover:bg-red-900/70'
          : 'border-amber-700/70 bg-amber-950/60 text-amber-200 hover:bg-amber-900/60'
      }`}
    >
      <FiSave
        className={`h-3.5 w-3.5 ${saveError ? 'text-red-400' : 'text-amber-400'}`}
      />
      <span>{saving ? 'Saving...' : saveError ? 'Retry save' : 'Save changes'}</span>
    </button>
  );
}

export default SaveButton;
