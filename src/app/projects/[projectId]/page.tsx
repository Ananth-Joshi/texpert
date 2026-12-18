'use client';

import React, { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import AceEditor from 'react-ace';
import 'ace-builds/src-noconflict/mode-latex';
import 'ace-builds/src-noconflict/theme-github_dark';
import 'ace-builds/src-noconflict/theme-github_light_default';
import CompilationError from '@/components/CompilationError';
import FileList from '@/components/FileList';
import SaveButton from '@/components/SaveButton';
import { auth } from '@/firebase/firebaseconfig';
import { fetchProjectDetails } from '@/firebase/functions';
import { codeGenerator } from '@/gemini/geminiConfig';
import { onAuthStateChanged } from 'firebase/auth';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  FiArrowLeft,
  FiDownload,
  FiExternalLink,
  FiLoader,
  FiMoon,
  FiPlay,
  FiRotateCcw,
  FiSend,
  FiSun,
} from 'react-icons/fi';

const SAMPLE_PDF_URL = 'https://pdfobject.com/pdf/sample.pdf';

type MobilePane = 'assets' | 'editor' | 'preview';
type EditorTheme = 'github_dark' | 'github_light_default';

const STARTER_PROMPTS = [
  'Create an IEEE-style two-section research paper with an abstract and equation',
  'Write a formal project proposal with a booktabs milestone table',
  'Draft a clean one-page technical resume',
];

function Page() {
  const [content, setContent] = useState('');
  const [projectName, setProjectName] = useState('Loading project...');
  const [loadingProject, setLoadingProject] = useState(true);
  const [projectNotFound, setProjectNotFound] = useState(false);
  const [assetNames, setAssetNames] = useState<string[]>([]);
  const [aiUndoSnapshot, setAiUndoSnapshot] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const [promptInput, setPromptInput] = useState('');
  const [error, setError] = useState(false);
  const [compileDetails, setCompileDetails] = useState<string[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pdf, setPdf] = useState(SAMPLE_PDF_URL);
  const [hasCompiledPdf, setHasCompiledPdf] = useState(false);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [compilingPdf, setCompilingPdf] = useState(false);
  const [mobilePane, setMobilePane] = useState<MobilePane>('editor');
  const [editorTheme, setEditorTheme] = useState<EditorTheme>('github_dark');

  const previousBlobUrlRef = useRef<string | null>(null);
  const router = useRouter();
  const params = useParams();
  const projectId = params.projectId as string;

  const loadProject = useCallback(async () => {
    if (!projectId) return;
    setLoadingProject(true);
    try {
      const details = await fetchProjectDetails(projectId);
      if (!details) {
        setProjectNotFound(true);
      } else {
        setProjectNotFound(false);
        setProjectName(details.name);
        setContent(details.content);
      }
    } catch (e) {
      console.error('Error fetching project details:', e);
      setProjectNotFound(true);
    } finally {
      setLoadingProject(false);
    }
  }, [projectId]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace('/');
      } else {
        loadProject();
      }
    });
    return () => unsubscribe();
  }, [router, loadProject]);

  useEffect(() => {
    return () => {
      if (previousBlobUrlRef.current) {
        URL.revokeObjectURL(previousBlobUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const isBusy = generatingCode || compilingPdf;

  const submitPrompt = async () => {
    const trimmed = promptInput.trim();
    if (!trimmed || isBusy) return;

    setGeneratingCode(true);
    setAiError(null);
    const previousBuffer = content;

    try {
      const aiResponse = await codeGenerator({
        prompt: trimmed,
        currentContent: content,
        assetNames,
      });
      setAiUndoSnapshot(previousBuffer);
      setContent(aiResponse);
      setPromptInput('');
    } catch (err) {
      console.error('Error generating LaTeX:', err);
      setAiError(
        err instanceof Error
          ? err.message
          : 'Could not update LaTeX from that prompt. Try again.'
      );
    } finally {
      setGeneratingCode(false);
    }
  };

  const handlePromptSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await submitPrompt();
  };

  const undoAiEdit = () => {
    if (aiUndoSnapshot === null) return;
    setContent(aiUndoSnapshot);
    setAiUndoSnapshot(null);
  };

  const getPDF = useCallback(async () => {
    if (isBusy) return;
    const token = await auth.currentUser?.getIdToken();
    if (!token) {
      router.replace('/');
      return;
    }

    setCompilingPdf(true);
    setError(false);
    setCompileDetails([]);

    try {
      const res = await fetch('/api/pdfgenerator', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          latex: content,
          projectId,
        }),
      });

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as {
          error?: string;
          details?: string[];
        };
        setCompileDetails(
          Array.isArray(errPayload.details) && errPayload.details.length > 0
            ? errPayload.details
            : [errPayload.error || 'Compilation failed.']
        );
        setError(true);
        setMobilePane('preview');
        return;
      }

      const pdfBlob = await res.blob();
      const pdfUrl = URL.createObjectURL(pdfBlob);

      if (previousBlobUrlRef.current) {
        URL.revokeObjectURL(previousBlobUrlRef.current);
      }
      previousBlobUrlRef.current = pdfUrl;

      setPdf(pdfUrl);
      setHasCompiledPdf(true);
      setError(false);
      setMobilePane('preview');
    } catch (err) {
      console.error('Compilation request failed:', err);
      setCompileDetails(['Network error while reaching the compiler service.']);
      setError(true);
    } finally {
      setCompilingPdf(false);
    }
  }, [content, projectId, isBusy, router]);

  if (!loadingProject && projectNotFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-obsidian px-4 text-txt">
        <div className="w-full max-w-md rounded-lg border border-line bg-panel p-6 text-center">
          <h1 className="text-lg font-semibold text-txt">Project not found</h1>
          <p className="mt-2 text-[13.5px] text-txt-muted">
            This document does not exist or you do not have permission to open it.
          </p>
          <Link
            href="/projects"
            className="mt-5 inline-flex items-center gap-2 rounded bg-brand px-4 py-2 text-[13px] font-medium text-white hover:bg-brand-hover"
          >
            <FiArrowLeft className="h-3.5 w-3.5" />
            <span>Back to projects</span>
          </Link>
        </div>
      </div>
    );
  }

  const lineCount = content ? content.split('\n').length : 1;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-obsidian text-txt">
      {/* Studio Top Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line bg-panel px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/projects"
            title="Back to projects"
            className="inline-flex h-8 items-center gap-1.5 rounded border border-line bg-obsidian px-2.5 text-[12.5px] font-medium text-txt-muted transition-colors hover:border-line-strong hover:text-txt"
          >
            <FiArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Projects</span>
          </Link>

          <div className="h-4 w-px bg-line" />

          <span className="truncate text-[14px] font-semibold tracking-tight text-txt">
            {projectName}
          </span>
        </div>

        {/* Mobile Pane Switcher */}
        <div className="flex items-center rounded border border-line bg-obsidian p-0.5 text-[12px] lg:hidden">
          {(['assets', 'editor', 'preview'] as MobilePane[]).map((pane) => (
            <button
              key={pane}
              type="button"
              onClick={() => setMobilePane(pane)}
              className={`rounded-sm px-2.5 py-1 font-medium capitalize transition-colors ${
                mobilePane === pane
                  ? 'bg-elevated text-txt'
                  : 'text-txt-muted'
              }`}
            >
              {pane}
            </button>
          ))}
        </div>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2">
          {aiUndoSnapshot !== null && (
            <button
              type="button"
              onClick={undoAiEdit}
              title="Revert the last prompt edit"
              className="hidden items-center gap-1.5 rounded border border-line bg-obsidian px-2.5 py-1.5 text-[12px] font-medium text-txt-muted transition-colors hover:border-line-strong hover:text-txt md:inline-flex"
            >
              <FiRotateCcw className="h-3.5 w-3.5" />
              <span>Undo edit</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setEditorTheme((prev) =>
                prev === 'github_dark'
                  ? 'github_light_default'
                  : 'github_dark'
              )
            }
            title="Toggle editor color theme"
            className="hidden h-8 w-8 items-center justify-center rounded border border-line bg-obsidian text-txt-muted transition-colors hover:border-line-strong hover:text-txt sm:inline-flex"
          >
            {editorTheme === 'github_dark' ? (
              <FiSun className="h-3.5 w-3.5" />
            ) : (
              <FiMoon className="h-3.5 w-3.5" />
            )}
          </button>

          <SaveButton data={content} onDirtyChange={setIsDirty} />

          <button
            type="button"
            disabled={isBusy || !content.trim()}
            onClick={getPDF}
            className="inline-flex items-center gap-1.5 rounded bg-brand px-3.5 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-55"
          >
            {compilingPdf ? (
              <FiLoader className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FiPlay className="h-3.5 w-3.5" />
            )}
            <span>{compilingPdf ? 'Compiling...' : 'Compile PDF'}</span>
          </button>

          {hasCompiledPdf && !error && (
            <a
              href={pdf}
              download={`${projectName.replace(/\s+/g, '_') || 'document'}.pdf`}
              title="Download compiled PDF"
              className="hidden items-center gap-1.5 rounded border border-line-strong bg-elevated px-3 py-1.5 text-[12.5px] font-medium text-txt transition-colors hover:border-txt-subtle sm:inline-flex"
            >
              <FiDownload className="h-3.5 w-3.5" />
              <span>Download</span>
            </a>
          )}
        </div>
      </header>

      {/* 3-Pane Studio */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left: Project Files */}
        <div
          className={`${
            mobilePane === 'assets' ? 'flex w-full' : 'hidden'
          } h-full shrink-0 border-r border-line lg:flex lg:w-60`}
        >
          <div className="h-full w-full">
            <FileList onFilesChange={setAssetNames} />
          </div>
        </div>

        {/* Center: LaTeX Editor + Prompt Bar */}
        <section
          className={`${
            mobilePane === 'editor' ? 'flex' : 'hidden'
          } min-w-0 flex-1 flex-col border-r border-line bg-obsidian lg:flex`}
        >
          <div className="flex items-center justify-between border-b border-line bg-panel/70 px-3.5 py-1.5 text-[12px] text-txt-muted">
            <span className="font-mono font-medium text-txt">document.tex</span>
            <span className="text-[11.5px] text-txt-subtle">
              {lineCount} lines, XeLaTeX
            </span>
          </div>

          <div className="relative min-h-0 flex-1">
            <AceEditor
              showPrintMargin={false}
              fontSize={14}
              wrapEnabled
              setOptions={{
                newLineMode: 'auto',
                useWorker: false,
                tabSize: 2,
              }}
              height="100%"
              width="100%"
              value={content}
              theme={editorTheme}
              mode="latex"
              placeholder="% Write LaTeX here or describe what to draft below"
              onChange={(value) => setContent(value)}
            />
          </div>

          <form
            onSubmit={handlePromptSubmit}
            className="border-t border-line bg-panel p-3"
          >
            {content.trim() === '' && (
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11.5px] text-txt-subtle">Starters:</span>
                {STARTER_PROMPTS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => setPromptInput(starter)}
                    className="rounded border border-line bg-elevated px-2 py-0.5 text-[11.5px] text-txt-muted transition-colors hover:border-line-strong hover:text-txt"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            )}

            {aiError && (
              <div className="mb-2 rounded border border-red-800 bg-red-950/60 px-3 py-1.5 text-[12px] text-red-200">
                {aiError}
              </div>
            )}

            <div className="flex items-end gap-2 rounded-md border border-line-strong bg-obsidian p-2 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
              <textarea
                id="userInput"
                name="prompt"
                rows={2}
                required
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submitPrompt();
                  }
                }}
                placeholder="Describe a section, equation, table, or edit to apply to document.tex"
                className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent px-1.5 py-1 text-[13px] leading-relaxed text-txt placeholder:text-txt-subtle focus:outline-none"
              />
              <button
                id="sendButton"
                type="submit"
                disabled={isBusy || !promptInput.trim()}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded bg-brand px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45"
              >
                {generatingCode ? (
                  <>
                    <FiLoader className="h-3.5 w-3.5 animate-spin" />
                    <span>Updating...</span>
                  </>
                ) : (
                  <>
                    <FiSend className="h-3.5 w-3.5" />
                    <span>Apply</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Right: PDF Preview */}
        <section
          className={`${
            mobilePane === 'preview' ? 'flex w-full' : 'hidden'
          } h-full flex-col bg-viewer lg:flex lg:w-[43%] lg:min-w-[360px]`}
        >
          <div className="flex items-center justify-between border-b border-line bg-panel/70 px-3.5 py-1.5 text-[12px]">
            <div className="flex items-center gap-2">
              <span className="font-medium text-txt">PDF preview</span>
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                  error
                    ? 'bg-red-950 text-red-300'
                    : hasCompiledPdf
                    ? 'bg-emerald-950 text-emerald-300'
                    : 'bg-elevated text-txt-muted'
                }`}
              >
                {error
                  ? 'Build failed'
                  : hasCompiledPdf
                  ? 'Compiled'
                  : 'Sample'}
              </span>
            </div>

            {!error && (
              <a
                href={pdf}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-txt-muted hover:text-txt"
              >
                <span>Open in tab</span>
                <FiExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          <div className="min-h-0 flex-1 p-3">
            {error ? (
              <CompilationError details={compileDetails} onRetry={getPDF} />
            ) : (
              <div className="h-full w-full overflow-hidden rounded border border-line-strong bg-white shadow-lg">
                <embed
                  type="application/pdf"
                  className="h-full w-full"
                  src={`${pdf}#zoom=85&toolbar=0`}
                />
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default Page;
