import path from 'path';

const SAFE_PROJECT_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

/**
 * Validate a Firestore projectId so it cannot be used for path traversal or malformed lookups.
 */
export function isValidProjectId(projectId: unknown): projectId is string {
  return typeof projectId === 'string' && SAFE_PROJECT_ID_RE.test(projectId);
}

/**
 * Resolve a downloaded asset filename strictly inside targetDir, rejecting path traversal.
 */
export function resolveSafeAssetPath(targetDir: string, rawFileName: string): string {
  const baseName = path.basename(rawFileName).trim();
  if (!baseName || baseName === '.' || baseName === '..') {
    throw new Error(`Invalid asset filename: ${rawFileName}`);
  }
  const resolvedDir = path.resolve(targetDir);
  const resolvedFile = path.resolve(resolvedDir, baseName);
  if (!resolvedFile.startsWith(resolvedDir + path.sep)) {
    throw new Error(`Unsafe asset path rejected: ${rawFileName}`);
  }
  return resolvedFile;
}

/**
 * Strip accidental markdown code fences (```latex ... ```) from LLM output.
 */
export function stripLatexCodeFences(rawText: string): string {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/^```(?:latex|tex)?\s*\r?\n([\s\S]*?)\r?\n```$/i);
  if (fenceMatch && typeof fenceMatch[1] === 'string') {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

/**
 * Extract actionable error lines from a XeLaTeX .log file without leaking host paths.
 */
export function extractLatexErrors(logContent: string, tempDir?: string): string[] {
  if (!logContent) return [];

  const lines = logContent.split(/\r?\n/);
  const extracted: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('!') || /^l\.\d+/.test(line.trim())) {
      let sanitized = line.trim();
      if (tempDir) {
        sanitized = sanitized.split(tempDir).join('.');
      }
      if (sanitized && !extracted.includes(sanitized)) {
        extracted.push(sanitized);
      }
      if (line.startsWith('!') && i + 1 < lines.length) {
        const nextLine = lines[i + 1].trim();
        if (nextLine && !nextLine.startsWith('!') && !extracted.includes(nextLine)) {
          extracted.push(tempDir ? nextLine.split(tempDir).join('.') : nextLine);
        }
      }
    }
    if (extracted.length >= 8) break;
  }

  return extracted;
}

/**
 * Check whether a XeLaTeX .log indicates a second compilation pass is needed for references/TOC.
 */
export function needsSecondLatexPass(logContent: string): boolean {
  if (!logContent) return false;
  return (
    logContent.includes('Rerun to get cross-references right') ||
    logContent.includes('Label(s) may have changed') ||
    logContent.includes('Rerun to get outlines right')
  );
}
