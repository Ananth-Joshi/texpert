'use client';

import NavBar, { GoogleMark } from '@/components/NavBar';
import { auth } from '@/firebase/firebaseconfig';
import {
  browserSessionPersistence,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
} from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  FiCheck,
  FiChevronDown,
  FiDownload,
  FiFileText,
  FiImage,
  FiPlay,
  FiSend,
  FiType,
} from 'react-icons/fi';

interface TemplatePreset {
  id: string;
  title: string;
  documentClass: string;
  summary: string;
  packages: string[];
  assets: { name: string; kind: 'image' | 'font' }[];
  tex: string;
}

const TEMPLATES: TemplatePreset[] = [
  {
    id: 'paper',
    title: 'Research paper',
    documentClass: 'article (a4paper, 11pt)',
    summary:
      'Structured academic preprint with title block, abstract, numbered sections, and display equations.',
    packages: ['amsmath', 'amssymb', 'geometry', 'fontspec'],
    assets: [
      { name: 'convergence_plot.png', kind: 'image' },
      { name: 'LatinModern-Regular.otf', kind: 'font' },
    ],
    tex: `\\documentclass[11pt,a4paper]{article}
\\usepackage{amsmath,geometry,graphicx}
\\geometry{margin=1in}

\\title{Adaptive Step Sizes in Convex Optimization}
\\author{Department of Applied Mathematics}
\\date{December 2026}

\\begin{document}
\\maketitle

\\begin{abstract}
We establish local convergence bounds for first-order methods under mild smoothness assumptions without backtracking line search.
\\end{abstract}

\\section{Problem Formulation}
Consider minimizing a differentiable convex objective over finite-dimensional Euclidean space using the iterative rule:
\\begin{equation}
x_{k+1} = x_k - \\eta_k \\nabla f(x_k), \\quad \\eta_k > 0.
\\end{equation}

\\section{Empirical Convergence}
Figure 1 compares adaptive step schedules against fixed-rate baselines across poorly conditioned quadratic objectives.
\\end{document}`,
  },
  {
    id: 'proposal',
    title: 'Engineering proposal',
    documentClass: 'article (11pt, booktabs)',
    summary:
      'Technical architecture brief with project scope, milestone deliverables, and clean margin rules.',
    packages: ['geometry', 'booktabs', 'xcolor', 'hyperref'],
    assets: [
      { name: 'architecture_diagram.png', kind: 'image' },
      { name: 'IBM-Plex-Sans.ttf', kind: 'font' },
    ],
    tex: `\\documentclass[11pt]{article}
\\usepackage{geometry,booktabs,xcolor}
\\geometry{margin=0.9in}

\\title{Stateless XeLaTeX Build Workers}
\\author{Platform Architecture Group}
\\date{Revision 2.1}

\\begin{document}
\\maketitle

\\begin{abstract}
Consolidate regional typesetting workers into isolated build containers with per-project asset staging and deterministic temporary cleanup.
\\end{abstract}

\\section{Scope and Deliverables}
Each compilation request provisions a temporary working directory, downloads project images and fonts from storage, and executes XeLaTeX under a 10-second timeout.

\\section{Rollout Schedule}
Phase 1 validates isolated document builds; Phase 2 introduces font pre-caching across worker nodes.
\\end{document}`,
  },
  {
    id: 'resume',
    title: 'Technical CV',
    documentClass: 'article (10.5pt, fontspec)',
    summary:
      'Single-page engineering curriculum vitae using custom font files and compact section headers.',
    packages: ['geometry', 'fontspec', 'enumitem', 'hyperref'],
    assets: [{ name: 'Inter-Regular.ttf', kind: 'font' }],
    tex: `\\documentclass[11pt]{article}
\\usepackage{geometry,fontspec}
\\geometry{margin=0.75in}

\\title{Rohan Kulkarni — Curriculum Vitae}
\\author{Systems Engineer · Distributed Compilers}
\\date{Updated December 2026}

\\begin{document}
\\maketitle

\\section{Experience}
Led runtime execution and build sandboxing for cloud document pipelines serving 40,000 weekly PDF compilations with p95 latency under 1.4 seconds.

\\section{Publications and Tooling}
Designed deterministic font-resolution wrappers for XeLaTeX and contributed open-source TypeScript diagnostics for academic authoring tools.
\\end{document}`,
  },
  {
    id: 'letter',
    title: 'Formal notice & letter',
    documentClass: 'letter (11pt, graphicx)',
    summary:
      'Official correspondence or legal notice referencing uploaded letterhead seals and signature graphics.',
    packages: ['geometry', 'graphicx', 'parskip'],
    assets: [{ name: 'seal.png', kind: 'image' }],
    tex: `\\documentclass[11pt]{letter}
\\usepackage{graphicx,geometry}
\\geometry{margin=1in}

\\title{Official Academic Recommendation}
\\author{Dr. Elena Rostova, Senior Fellow}
\\date{December 2026}

\\begin{document}
\\maketitle

\\section{Endorsement}
I write in strong support of the candidate's application for doctoral study in computational typography and automated document layout.

\\begin{equation}
\\includegraphics[width=24mm]{seal.png}
\\end{equation}

\\section{Verification}
Signed and stamped for graduate admissions review; supporting portfolio materials are archived in the project workspace.
\\end{document}`,
  },
];

const QUICK_EDITS = [
  {
    label: 'Add sensitivity section',
    snippet: `\n\\section{Step-Size Sensitivity}\nUnder L-smoothness, bounded step sizes preserve monotonic descent across every iteration without manual tuning.`,
  },
  {
    label: 'Insert norm bound',
    snippet: `\n\\begin{equation}\n\\|\\nabla f(x_k)\\|_2^2 \\le \\frac{2L}{k + 1}\\bigl(f(x_0) - f^*\\bigr)\n\\end{equation}`,
  },
  {
    label: 'Attach seal.png',
    snippet: `\n\\begin{equation}\n\\includegraphics[width=28mm]{seal.png}\n\\end{equation}`,
  },
];

const BUILD_LOG_LINES = [
  '$ xelatex -interaction=nonstopmode /tmp/build-94c1/document.tex',
  'This is XeTeX, Version 3.141592653-2.6-0.999995 (TeX Live 2024)',
  'restricted \\write18 enabled.',
  'entering extended mode',
  '(/tmp/build-94c1/document.tex',
  'LaTeX2e <2024-06-01> patch level 2',
  '(/usr/share/texlive/texmf-dist/tex/latex/base/article.cls)',
  '(/usr/share/texlive/texmf-dist/tex/latex/amsmath/amsmath.sty)',
  '(/usr/share/texlive/texmf-dist/tex/latex/graphics/graphicx.sty)',
  'Fetching project assets: seal.png, LatinModern-Regular.otf ... done',
  '[1] [2] (/tmp/build-94c1/document.aux)',
  'Output written on document.pdf (2 pages, 58,412 bytes).',
  'Transcript written on document.log.',
];

const COMPARISON_ROWS = [
  {
    dimension: 'Environment setup',
    local: 'Download 4–6 GB TeX Live distribution and configure PATH',
    texpert: 'Zero installation — opens directly in the browser',
  },
  {
    dimension: 'Drafting tables & math',
    local: 'Write boilerplate tabular and align environments by hand',
    texpert: 'Describe edits in plain English and inspect the exact LaTeX diff',
  },
  {
    dimension: 'Images & custom fonts',
    local: 'Keep local directory paths synchronized across machines',
    texpert: 'Drag and drop assets per project; staged beside document.tex',
  },
  {
    dimension: 'Build & PDF preview',
    local: 'Run xelatex in a terminal and reload an external PDF reader',
    texpert: 'One-click XeLaTeX build with side-by-side preview and export',
  },
  {
    dimension: 'Source ownership',
    local: 'Plain .tex files on local disk',
    texpert: 'Plain .tex source saved to your account with full manual control',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Can I edit the LaTeX source manually after using a prompt?',
    answer:
      'Yes. Prompt outputs write pure LaTeX code directly into the Ace editor buffer without wrapping it in locked blocks. You can edit any macro, preamble package, or equation line by hand at any time.',
  },
  {
    question: 'How do figures and custom fonts resolve during compilation?',
    answer:
      'Any image or font file uploaded to the Project files sidebar is downloaded into the same temporary build folder as document.tex right before XeLaTeX runs. That means standard calls like \\includegraphics{seal.png} work without directory prefixes.',
  },
  {
    question: 'Which TeX compiler runs in the backend?',
    answer:
      'TeXpert compiles documents with XeLaTeX, giving you native Unicode support alongside modern fontspec typography and standard LaTeX packages such as amsmath, geometry, booktabs, and graphicx.',
  },
  {
    question: 'What happens if my LaTeX code has a syntax error?',
    answer:
      'Instead of wiping your code, the preview pane displays a compilation failure panel highlighting common issues such as missing \\end{document}, unescaped characters, or mismatched asset filenames so you can fix and recompile.',
  },
  {
    question: 'Are my documents and assets saved across sessions?',
    answer:
      'Yes. Each project stores its LaTeX source in Firestore and its uploaded images and fonts in Firebase Storage under your authenticated Google account.',
  },
];

function extractTag(tex: string, tag: string, fallback: string) {
  const match = tex.match(new RegExp(`\\\\${tag}\\{([^}]*)\\}`));
  return match?.[1]?.trim() || fallback;
}

function extractBlock(tex: string, env: string) {
  const match = tex.match(
    new RegExp(`\\\\begin\\{${env}\\}([\\s\\S]*?)\\\\end\\{${env}\\}`)
  );
  return match?.[1]?.trim() || '';
}

function extractSections(tex: string) {
  const body = extractBlock(tex, 'document') || tex;
  const cleaned = body
    .replace(/\\maketitle/g, '')
    .replace(/\\begin\{abstract\}[\s\S]*?\\end\{abstract\}/g, '')
    .trim();

  const sections: { heading?: string; text: string; equations: string[] }[] = [];
  const parts = cleaned.split(/\\section\*?\{([^}]*)\}/);

  const parseSegment = (raw: string) => {
    const equations: string[] = [];
    const eqRegex = /\\begin\{equation\}([\s\S]*?)\\end\{equation\}/g;
    let m: RegExpExecArray | null;
    while ((m = eqRegex.exec(raw)) !== null) {
      if (m[1]?.trim()) equations.push(m[1].trim());
    }
    const text = raw
      .replace(/\\begin\{equation\}[\s\S]*?\\end\{equation\}/g, '')
      .trim();
    return { text, equations };
  };

  if (parts[0]?.trim()) {
    const parsed = parseSegment(parts[0]);
    if (parsed.text || parsed.equations.length > 0) {
      sections.push(parsed);
    }
  }

  for (let i = 1; i < parts.length; i += 2) {
    const heading = parts[i]?.trim();
    const raw = (parts[i + 1] || '').trim();
    const parsed = parseSegment(raw);
    sections.push({ heading, ...parsed });
  }

  return sections;
}

export default function Home() {
  const router = useRouter();
  const [activeTemplateId, setActiveTemplateId] = useState<string>('paper');
  const [liveTex, setLiveTex] = useState<string>(TEMPLATES[0].tex);
  const [customPrompt, setCustomPrompt] = useState('');
  const [compileFlash, setCompileFlash] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.replace('/projects');
      }
    });
    return () => unsubscribe();
  }, [router]);

  const handleLogin = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      await auth.setPersistence(browserSessionPersistence);
      await signInWithPopup(auth, provider);
      router.push('/projects');
    } catch (error) {
      console.error('Error signing in with Google:', error);
      setAuthError(
        'Google sign-in did not complete. Allow popups for this site and try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const activeTemplate =
    TEMPLATES.find((item) => item.id === activeTemplateId) ?? TEMPLATES[0];

  const loadTemplateIntoWorkbench = (tpl: TemplatePreset) => {
    setActiveTemplateId(tpl.id);
    setLiveTex(tpl.tex);
  };

  const applySnippetToLiveTex = (snippet: string) => {
    setLiveTex((prev) => {
      if (prev.includes('\\end{document}')) {
        return prev.replace('\\end{document}', `${snippet}\n\\end{document}`);
      }
      return prev + snippet;
    });
    triggerCompileFlash();
  };

  const handleWorkbenchPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customPrompt.trim();
    if (!trimmed) return;
    const sectionBlock = `\n\\section{${trimmed.slice(0, 48)}}\nDrafted section content for: ${trimmed}.`;
    applySnippetToLiveTex(sectionBlock);
    setCustomPrompt('');
  };

  const triggerCompileFlash = () => {
    setCompileFlash(true);
    setTimeout(() => setCompileFlash(false), 900);
  };

  const parsedPreview = useMemo(() => {
    return {
      title: extractTag(liveTex, 'title', 'Untitled Document'),
      author: extractTag(liveTex, 'author', 'Author'),
      date: extractTag(liveTex, 'date', ''),
      abstract: extractBlock(liveTex, 'abstract'),
      sections: extractSections(liveTex),
    };
  }, [liveTex]);

  const lineNumbers = useMemo(() => {
    const count = liveTex.split('\n').length;
    return Array.from({ length: count }, (_, idx) => idx + 1);
  }, [liveTex]);

  return (
    <div className="min-h-screen bg-obsidian text-txt">
      <NavBar />

      <main>
        {/* Hero Header */}
        <section className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pt-16">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-txt sm:text-5xl lg:text-[54px]">
              Typeset complex LaTeX documents in the browser.
            </h1>

            <p className="mt-5 max-w-[60ch] text-base leading-relaxed text-txt-muted sm:text-[17.5px]">
              Write clean LaTeX source directly, generate tables and equations from
              plain English, attach images and custom fonts, and compile PDFs with
              server-side XeLaTeX without installing a local TeX distribution.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleLogin}
                disabled={signingIn}
                className="inline-flex items-center gap-2.5 rounded bg-brand px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
              >
                <GoogleMark className="h-4 w-4 rounded-full bg-white p-0.5" />
                <span>{signingIn ? 'Opening Google Sign-In...' : 'Continue with Google'}</span>
              </button>

              <a
                href="#templates"
                className="rounded border border-line-strong bg-panel px-4 py-2.5 text-[14px] font-medium text-txt transition-colors hover:border-txt-subtle hover:bg-elevated"
              >
                Browse templates
              </a>
            </div>

            {authError && (
              <p className="mt-3 text-[13px] text-red-400">{authError}</p>
            )}

            <p className="mt-4 text-[13px] text-txt-subtle">
              Free workspace backed by your Google account. Runs on TeX Live XeLaTeX.
            </p>
          </div>
        </section>

        {/* Full-Width Interactive 3-Pane IDE Workbench */}
        <section id="workbench" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="overflow-hidden rounded-lg border border-line-strong bg-panel shadow-2xl">
            {/* Studio Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-elevated px-4 py-2.5">
              <div className="flex items-center gap-3">
                <span className="text-[13.5px] font-semibold text-txt">
                  {activeTemplate.title}
                </span>
                <span className="rounded border border-line bg-obsidian px-2 py-0.5 font-mono text-[11.5px] text-txt-muted">
                  document.tex
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 rounded border border-line bg-panel px-2.5 py-1 text-[12px] text-txt-muted sm:inline-flex">
                  <FiCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Saved
                </span>

                <button
                  type="button"
                  onClick={triggerCompileFlash}
                  className="inline-flex items-center gap-1.5 rounded bg-brand px-3 py-1 text-[12.5px] font-medium text-white transition-colors hover:bg-brand-hover"
                >
                  <FiPlay className="h-3 w-3" />
                  <span>{compileFlash ? 'Compiled' : 'Compile PDF'}</span>
                </button>

                <span className="hidden items-center gap-1.5 rounded border border-line-strong bg-panel px-2.5 py-1 text-[12px] text-txt-muted md:inline-flex">
                  <FiDownload className="h-3.5 w-3.5" />
                  Download
                </span>
              </div>
            </div>

            {/* 3-Pane Studio Body */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Rail: Project Files */}
              <div className="border-b border-line bg-panel p-3.5 lg:col-span-2 lg:border-b-0 lg:border-r">
                <div className="text-[12px] font-semibold text-txt">
                  Project files
                </div>
                <p className="mt-0.5 text-[11.5px] text-txt-subtle">
                  Staged at build root
                </p>

                <ul className="mt-3 space-y-1">
                  <li className="flex items-center gap-2 rounded bg-elevated px-2.5 py-1.5 text-[12px] text-txt">
                    <FiFileText className="h-3.5 w-3.5 shrink-0 text-brand" />
                    <span className="truncate font-mono">document.tex</span>
                  </li>
                  {activeTemplate.assets.map((asset) => (
                    <li
                      key={asset.name}
                      className="flex items-center gap-2 rounded px-2.5 py-1.5 text-[12px] text-txt-muted hover:bg-elevated/60"
                    >
                      {asset.kind === 'font' ? (
                        <FiType className="h-3.5 w-3.5 shrink-0 text-txt-subtle" />
                      ) : (
                        <FiImage className="h-3.5 w-3.5 shrink-0 text-txt-subtle" />
                      )}
                      <span className="truncate font-mono">{asset.name}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 border-t border-line pt-3">
                  <div className="text-[11.5px] font-medium text-txt-muted">
                    Packages active
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {activeTemplate.packages.map((pkg) => (
                      <span
                        key={pkg}
                        className="rounded border border-line bg-obsidian px-1.5 py-0.5 font-mono text-[10.5px] text-txt-muted"
                      >
                        {pkg}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Center: Editable LaTeX Buffer + Quick Prompt Bar */}
              <div className="flex flex-col border-b border-line bg-obsidian lg:col-span-5 lg:border-b-0 lg:border-r">
                <div className="flex items-center justify-between border-b border-line bg-panel/70 px-3.5 py-1.5 text-[11.5px] text-txt-muted">
                  <span className="font-mono text-txt">document.tex</span>
                  <span>{lineNumbers.length} lines, editable</span>
                </div>

                <div className="flex min-h-[300px] flex-1 overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="select-none border-r border-line bg-obsidian px-2.5 py-3 text-right font-mono text-[11.5px] leading-[1.65] text-txt-subtle"
                  >
                    {lineNumbers.map((num) => (
                      <div key={num}>{num}</div>
                    ))}
                  </div>
                  <textarea
                    aria-label="Editable LaTeX workbench source"
                    value={liveTex}
                    onChange={(e) => setLiveTex(e.target.value)}
                    spellCheck={false}
                    className="w-full flex-1 resize-none bg-obsidian p-3 font-mono text-[12px] leading-[1.65] text-txt focus:outline-none"
                  />
                </div>

                {/* Quick edits + prompt bar */}
                <div className="border-t border-line bg-panel p-3">
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11.5px] text-txt-subtle">Try inserting:</span>
                    {QUICK_EDITS.map((edit) => (
                      <button
                        key={edit.label}
                        type="button"
                        onClick={() => applySnippetToLiveTex(edit.snippet)}
                        className="rounded border border-line bg-elevated px-2 py-0.5 text-[11.5px] text-txt-muted transition-colors hover:border-line-strong hover:text-txt"
                      >
                        {edit.label}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={handleWorkbenchPrompt}
                    className="flex items-center gap-2 rounded border border-line-strong bg-obsidian px-2.5 py-1.5 focus-within:border-brand"
                  >
                    <input
                      type="text"
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      placeholder="Describe a section to append to document.tex..."
                      className="flex-1 bg-transparent text-[12.5px] text-txt placeholder:text-txt-subtle focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded bg-elevated px-2.5 py-1 text-[12px] font-medium text-txt transition-colors hover:bg-brand hover:text-white"
                    >
                      <FiSend className="h-3 w-3" />
                      <span>Apply</span>
                    </button>
                  </form>
                </div>
              </div>

              {/* Right: Rendered Paper Sheet inside Dark Viewer Tray */}
              <div className="flex flex-col bg-viewer lg:col-span-5">
                <div className="flex items-center justify-between border-b border-line bg-panel/70 px-3.5 py-1.5 text-[11.5px] text-txt-muted">
                  <span>PDF preview</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                      compileFlash
                        ? 'bg-emerald-950 text-emerald-300'
                        : 'bg-elevated text-txt-muted'
                    }`}
                  >
                    {compileFlash ? 'Build updated' : 'XeLaTeX output'}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                  <div className="mx-auto min-h-[340px] max-w-md rounded-sm bg-white p-6 font-tex text-[#18202C] shadow-lg sm:p-7">
                    <h2 className="text-center text-[17px] font-semibold leading-snug">
                      {parsedPreview.title}
                    </h2>
                    <p className="mt-1 text-center text-[12px] text-[#526075]">
                      {parsedPreview.author}
                      {parsedPreview.date ? `, ${parsedPreview.date}` : ''}
                    </p>

                    {parsedPreview.abstract && (
                      <div className="mt-4 border-y border-[#E2E6EE] py-2.5 text-[12px] leading-relaxed text-[#3B4659]">
                        <span className="font-semibold text-[#18202C]">
                          Abstract.{' '}
                        </span>
                        {parsedPreview.abstract}
                      </div>
                    )}

                    <div className="mt-4 space-y-3 text-[12.5px] leading-relaxed">
                      {parsedPreview.sections.map((sec, idx) => (
                        <div key={idx}>
                          {sec.heading && (
                            <h3 className="text-[13px] font-semibold text-[#18202C]">
                              {idx + 1}. {sec.heading}
                            </h3>
                          )}
                          {sec.text && (
                            <p className="mt-1 text-[#3B4659]">{sec.text}</p>
                          )}
                          {sec.equations.map((eq, eqIdx) => (
                            <div
                              key={eqIdx}
                              className="mt-2 rounded bg-[#F5F7FA] px-3 py-2 text-center font-mono text-[11px] text-[#18202C]"
                            >
                              {eq}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Document Templates & Use-Case Explorer */}
        <section id="templates" className="border-t border-line bg-panel">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-txt sm:text-3xl">
                Built for real document formats
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-txt-muted">
                Switch between common LaTeX document classes below and load any
                starting structure directly into the interactive workbench above.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Selector List */}
              <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-obsidian lg:col-span-5">
                {TEMPLATES.map((tpl) => {
                  const selected = tpl.id === activeTemplate.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => loadTemplateIntoWorkbench(tpl)}
                      className={`block w-full px-5 py-4 text-left transition-colors ${
                        selected
                          ? 'bg-elevated'
                          : 'hover:bg-elevated/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] font-semibold text-txt">
                          {tpl.title}
                        </span>
                        <span className="font-mono text-[11.5px] text-txt-subtle">
                          {tpl.documentClass}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-txt-muted">
                        {tpl.summary}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Template Specification Panel */}
              <div className="flex flex-col justify-between rounded-lg border border-line bg-obsidian p-6 lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-txt">
                        {activeTemplate.title}
                      </h3>
                      <p className="mt-0.5 font-mono text-[12px] text-txt-muted">
                        {activeTemplate.documentClass}
                      </p>
                    </div>
                    <a
                      href="#workbench"
                      className="rounded border border-line-strong bg-elevated px-3 py-1.5 text-[12.5px] font-medium text-txt transition-colors hover:border-brand hover:text-white"
                    >
                      Edit in workbench
                    </a>
                  </div>

                  <pre className="mt-4 overflow-x-auto rounded border border-line bg-panel p-4 font-mono text-[12px] leading-relaxed text-txt-muted">
                    {activeTemplate.tex}
                  </pre>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-[12.5px] text-txt-muted">
                  <span>
                    Included packages:{' '}
                    <span className="font-mono text-txt">
                      {activeTemplate.packages.join(', ')}
                    </span>
                  </span>
                  <span>Ready for XeLaTeX</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Compiler & Build Architecture */}
        <section id="compiler" className="border-t border-line bg-obsidian">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <h2 className="text-2xl font-semibold tracking-tight text-txt sm:text-3xl">
                  Real XeLaTeX compilation, isolated per build
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-txt-muted">
                  Every time you click Compile PDF, the backend allocates an
                  isolated temporary workspace, fetches your project&apos;s uploaded
                  images and fonts, writes <code className="font-mono text-[13px] text-txt">document.tex</code>,
                  and compiles with <code className="font-mono text-[13px] text-txt">xelatex</code>.
                </p>

                <div className="mt-6 divide-y divide-line border-y border-line">
                  <div className="py-3.5">
                    <h3 className="text-[14.5px] font-semibold text-txt">
                      Direct source control in Ace Editor
                    </h3>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-txt-muted">
                      Syntax-highlighted LaTeX editing with light and dark editor
                      themes, Ctrl+S persistence, and full access to the preamble.
                    </p>
                  </div>
                  <div className="py-3.5">
                    <h3 className="text-[14.5px] font-semibold text-txt">
                      Drag-and-drop asset resolution
                    </h3>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-txt-muted">
                      Upload PNG, JPEG, SVG figures or TTF/OTF fonts once per project
                      and reference them by filename without path gymnastics.
                    </p>
                  </div>
                  <div className="py-3.5">
                    <h3 className="text-[14.5px] font-semibold text-txt">
                      Actionable compiler recovery
                    </h3>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-txt-muted">
                      When a macro or missing asset blocks compilation, your buffer stays
                      intact alongside clear syntax checks and one-click retry.
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-line-strong bg-panel lg:col-span-7">
                <div className="flex items-center justify-between border-b border-line bg-elevated px-4 py-2.5">
                  <span className="font-mono text-[12px] text-txt">
                    xelatex build output
                  </span>
                  <span className="text-[12px] text-emerald-400">Exit 0</span>
                </div>

                <div className="space-y-1 p-5 font-mono text-[12px] leading-relaxed">
                  {BUILD_LOG_LINES.map((line, index) => (
                    <div
                      key={index}
                      className={
                        line.startsWith('$')
                          ? 'text-brand'
                          : line.startsWith('Output written')
                          ? 'pt-2 font-medium text-emerald-400'
                          : 'text-txt-muted'
                      }
                    >
                      {line}
                    </div>
                  ))}
                </div>

                <div className="border-t border-line bg-obsidian/70 px-5 py-4">
                  <div className="text-[12.5px] font-medium text-txt">
                    Commonly used packages available on build workers
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {[
                      'amsmath',
                      'amssymb',
                      'fontspec',
                      'geometry',
                      'graphicx',
                      'booktabs',
                      'hyperref',
                      'xcolor',
                      'enumitem',
                      'listings',
                    ].map((pkg) => (
                      <span
                        key={pkg}
                        className="rounded border border-line bg-panel px-2.5 py-1 font-mono text-[11.5px] text-txt-muted"
                      >
                        {pkg}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Local Setup vs TeXpert Comparison Table */}
        <section className="border-t border-line bg-panel">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-txt sm:text-3xl">
                Local TeX installation vs. TeXpert
              </h2>
              <p className="mt-2.5 text-[15px] text-txt-muted">
                Keep standard LaTeX portability without managing multi-gigabyte local
                distributions across machines.
              </p>
            </div>

            <div className="mt-8 overflow-x-auto rounded-lg border border-line bg-obsidian">
              <table className="w-full min-w-[640px] border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-line bg-elevated text-txt">
                    <th className="px-5 py-3.5 font-semibold">Workflow step</th>
                    <th className="px-5 py-3.5 font-semibold text-txt-muted">
                      Local TeX Live + editor
                    </th>
                    <th className="px-5 py-3.5 font-semibold text-brand">
                      TeXpert studio
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.dimension}>
                      <td className="px-5 py-3.5 font-medium text-txt">
                        {row.dimension}
                      </td>
                      <td className="px-5 py-3.5 text-txt-muted">{row.local}</td>
                      <td className="px-5 py-3.5 text-txt">{row.texpert}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Practical FAQ Accordion */}
        <section id="faq" className="border-t border-line bg-obsidian">
          <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
            <h2 className="text-2xl font-semibold tracking-tight text-txt sm:text-3xl">
              Frequently asked questions
            </h2>
            <p className="mt-2 text-[15px] text-txt-muted">
              Details on editing, uploaded assets, compilation, and account storage.
            </p>

            <div className="mt-8 divide-y divide-line border-y border-line">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-medium text-txt transition-colors hover:text-white"
                    >
                      <span>{item.question}</span>
                      <FiChevronDown
                        className={`h-4 w-4 shrink-0 text-txt-muted transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-4 pr-8 text-[14px] leading-relaxed text-txt-muted">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Closing CTA Band */}
        <section className="border-t border-line bg-panel">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-txt">
                Start your next document in TeXpert
              </h2>
              <p className="mt-1.5 text-[14.5px] text-txt-muted">
                Sign in with Google to create a workspace and compile your first PDF.
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogin}
              disabled={signingIn}
              className="inline-flex shrink-0 items-center gap-2.5 rounded bg-brand px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
            >
              <GoogleMark className="h-4 w-4 rounded-full bg-white p-0.5" />
              <span>{signingIn ? 'Signing in...' : 'Open workspace'}</span>
            </button>
          </div>
        </section>
      </main>

      {/* Multi-Column Footer */}
      <footer className="border-t border-line bg-obsidian">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 text-[13px] text-txt-muted sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="font-semibold text-txt">TeXpert</div>
            <p className="mt-2 max-w-sm leading-relaxed text-txt-subtle">
              Cloud LaTeX editor and XeLaTeX compilation studio for papers,
              engineering briefs, and formal documents.
            </p>
          </div>

          <div>
            <div className="font-semibold text-txt">Workspace</div>
            <ul className="mt-2.5 space-y-2">
              <li>
                <a href="#workbench" className="hover:text-txt">
                  Interactive workbench
                </a>
              </li>
              <li>
                <a href="#templates" className="hover:text-txt">
                  Document templates
                </a>
              </li>
              <li>
                <a href="#compiler" className="hover:text-txt">
                  XeLaTeX pipeline
                </a>
              </li>
            </ul>
          </div>

          <div>
            <div className="font-semibold text-txt">Account</div>
            <ul className="mt-2.5 space-y-2">
              <li>
                <button
                  type="button"
                  onClick={handleLogin}
                  className="hover:text-txt"
                >
                  Sign in with Google
                </button>
              </li>
              <li>
                <a href="#faq" className="hover:text-txt">
                  Documentation &amp; FAQ
                </a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
