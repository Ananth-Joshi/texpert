'use client';

import AddProjectCard from '@/components/AddProjectCard';
import NavBar from '@/components/NavBar';
import ProjectNameCard from '@/components/ProjectNameCard';
import { auth } from '@/firebase/firebaseconfig';
import {
  deleteProject,
  fetchProjects,
  ProjectSummary,
  renameProject,
} from '@/firebase/functions';
import { onAuthStateChanged } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FiAlertCircle, FiCheckCircle, FiPlus, FiSearch } from 'react-icons/fi';

type SortOrder = 'newest' | 'name';

function Page() {
  const router = useRouter();
  const [projectList, setProjectList] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [notice, setNotice] = useState<string | null>(null);

  const getProjects = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await fetchProjects();
      setProjectList(data);
    } catch (error) {
      console.error('Error loading projects:', error);
      setLoadError('Could not load projects. Check Firestore rules and connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace('/');
        return;
      }
      getProjects();
    });
    return () => unsubscribe();
  }, [router, getProjects]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleRename = async (docId: string, newName: string) => {
    try {
      await renameProject(docId, newName);
      await getProjects();
      setNotice(`Renamed project to "${newName}".`);
    } catch (err) {
      console.error('Rename failed:', err);
      setLoadError('Could not rename project.');
    }
  };

  const handleDelete = async (docId: string, name: string) => {
    try {
      await deleteProject(docId);
      await getProjects();
      setNotice(`Deleted "${name}".`);
    } catch (err) {
      console.error('Delete failed:', err);
      setLoadError('Could not delete project.');
    }
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? projectList.filter((p) => p.name.toLowerCase().includes(q))
      : [...projectList];

    filtered.sort((a, b) => {
      if (sortOrder === 'name') {
        return a.name.localeCompare(b.name);
      }
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });

    return filtered;
  }, [projectList, searchQuery, sortOrder]);

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-txt">
      <NavBar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {/* Header Bar */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-txt sm:text-[28px]">
              Projects
            </h1>
            <p className="mt-1 text-[14px] text-txt-muted">
              {loading
                ? 'Loading your documents...'
                : `${projectList.length} ${
                    projectList.length === 1 ? 'document' : 'documents'
                  } in your workspace`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-txt-subtle" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by title..."
                className="w-48 rounded border border-line-strong bg-panel py-1.5 pl-8 pr-3 text-[13px] text-txt placeholder:text-txt-subtle focus:border-brand focus:outline-none sm:w-56"
              />
            </div>

            <div className="flex items-center rounded border border-line-strong bg-panel p-0.5 text-[12.5px]">
              <button
                type="button"
                onClick={() => setSortOrder('newest')}
                className={`rounded-sm px-2.5 py-1 font-medium transition-colors ${
                  sortOrder === 'newest'
                    ? 'bg-elevated text-txt'
                    : 'text-txt-muted hover:text-txt'
                }`}
              >
                Recent
              </button>
              <button
                type="button"
                onClick={() => setSortOrder('name')}
                className={`rounded-sm px-2.5 py-1 font-medium transition-colors ${
                  sortOrder === 'name'
                    ? 'bg-elevated text-txt'
                    : 'text-txt-muted hover:text-txt'
                }`}
              >
                Title
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded bg-brand px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-brand-hover"
            >
              <FiPlus className="h-4 w-4" />
              <span>New project</span>
            </button>
          </div>
        </div>

        {/* Inline Creation Bar */}
        {showCreateForm && (
          <div className="mt-5">
            <AddProjectCard
              refreshFunction={getProjects}
              onCancel={() => setShowCreateForm(false)}
              onCreated={(name) => {
                setShowCreateForm(false);
                setNotice(`Created "${name}". Click Open to begin editing.`);
              }}
            />
          </div>
        )}

        {/* Banners */}
        {notice && (
          <div className="mt-5 flex items-center gap-2 rounded border border-emerald-800 bg-emerald-950/60 px-3.5 py-2.5 text-[13px] text-emerald-200">
            <FiCheckCircle className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{notice}</span>
          </div>
        )}

        {loadError && (
          <div className="mt-5 flex items-center gap-2 rounded border border-red-800 bg-red-950/60 px-3.5 py-2.5 text-[13px] text-red-200">
            <FiAlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Project List Container */}
        <div className="mt-6 overflow-hidden rounded-lg border border-line bg-panel">
          <div className="hidden grid-cols-12 gap-4 border-b border-line bg-elevated/80 px-5 py-2.5 text-[12px] font-medium text-txt-muted sm:grid">
            <div className="col-span-6">Document</div>
            <div className="col-span-3">Updated</div>
            <div className="col-span-3 text-right">Actions</div>
          </div>

          {loading ? (
            <div className="divide-y divide-line">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="flex animate-pulse items-center justify-between px-5 py-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded bg-elevated" />
                    <div>
                      <div className="h-4 w-44 rounded bg-elevated" />
                      <div className="mt-1.5 h-3 w-24 rounded bg-elevated" />
                    </div>
                  </div>
                  <div className="h-7 w-16 rounded bg-elevated" />
                </div>
              ))}
            </div>
          ) : filteredProjects.length > 0 ? (
            <div className="divide-y divide-line">
              {filteredProjects.map((project) => (
                <ProjectNameCard
                  key={project.id}
                  name={project.name}
                  createdAt={project.createdAt}
                  updatedAt={project.updatedAt}
                  docId={project.id}
                  onRename={handleRename}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          ) : projectList.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <h2 className="text-[15px] font-semibold text-txt">
                No documents yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-[13.5px] text-txt-muted">
                Create your first project to open the LaTeX editor, upload figures,
                and compile PDFs with XeLaTeX.
              </p>
              {!showCreateForm && (
                <div className="mx-auto mt-5 max-w-lg text-left">
                  <AddProjectCard
                    refreshFunction={getProjects}
                    onCreated={(name) =>
                      setNotice(`Created "${name}". Click Open to begin editing.`)
                    }
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="px-6 py-10 text-center">
              <p className="text-[14px] font-medium text-txt">
                No documents match &ldquo;{searchQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-2 text-[13px] font-medium text-brand hover:underline"
              >
                Clear filter
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Page;
