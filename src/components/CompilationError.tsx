import React from 'react';
import { FiAlertCircle, FiRefreshCw } from 'react-icons/fi';

interface CompilationErrorProps {
  details?: string[];
  onRetry?: () => void;
}

function CompilationError({ details = [], onRetry }: CompilationErrorProps) {
  const isMissingBinary = details.some(
    (line) =>
      line.includes('xelatex') &&
      (line.includes('not installed') ||
        line.includes('Could not find') ||
        line.includes('PATH'))
  );

  return (
    <div className="flex h-full w-full items-center justify-center bg-viewer p-6">
      <div className="w-full max-w-lg rounded-lg border border-red-900/70 bg-panel p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-red-900/60 bg-red-950/60 text-red-400">
            <FiAlertCircle className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-[15.5px] font-semibold text-txt">
              {isMissingBinary
                ? 'XeLaTeX compiler not found'
                : 'XeLaTeX compilation failed'}
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-txt-muted">
              {isMissingBinary
                ? 'The server could not locate the xelatex executable needed to build PDFs.'
                : 'The compiler exited with an error before producing a PDF.'}
            </p>
          </div>
        </div>

        {details.length > 0 && (
          <div className="mt-4 max-h-40 overflow-y-auto rounded border border-red-950 bg-obsidian p-3 font-mono text-[11.5px] leading-relaxed text-red-300">
            {details.map((line, idx) => (
              <div key={idx}>{line}</div>
            ))}
          </div>
        )}

        {!isMissingBinary && (
          <ul className="mt-4 list-disc space-y-2 border-t border-line pl-5 pt-4 text-[12.5px] text-txt-muted">
            <li>
              Confirm every <code className="font-mono text-txt">\includegraphics</code>{' '}
              filename matches an uploaded file in Project files.
            </li>
            <li>
              Escape reserved characters such as{' '}
              <code className="font-mono text-txt">%</code>,{' '}
              <code className="font-mono text-txt">&amp;</code>, and{' '}
              <code className="font-mono text-txt">_</code> outside math mode.
            </li>
            <li>
              Verify the document includes{' '}
              <code className="font-mono text-txt">\documentclass</code> and a
              matching <code className="font-mono text-txt">\end{'{document}'}</code>.
            </li>
          </ul>
        )}

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded bg-brand px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-brand-hover"
          >
            <FiRefreshCw className="h-3.5 w-3.5" />
            <span>Compile PDF again</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default CompilationError;
