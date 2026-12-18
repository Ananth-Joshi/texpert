import { execFile } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import { NextRequest, NextResponse } from 'next/server';
import { AuthError, verifyBearerToken } from '@/firebase/admin';
import { downloadFilesFromFirebase } from '@/firebase/fileDownloader';
import {
  extractLatexErrors,
  isValidProjectId,
  needsSecondLatexPass,
} from '@/lib/latexUtils';

const execFilePromise = promisify(execFile);

const MAX_LATEX_LENGTH = 500_000;
const COMPILE_TIMEOUT_MS = 15_000;

async function resolveXelatexBinary(): Promise<string> {
  if (process.env.XELATEX_PATH?.trim()) {
    return process.env.XELATEX_PATH.trim();
  }

  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || '';
    const appData = process.env.APPDATA || '';
    const candidates = [
      path.join(localAppData, 'Programs', 'MiKTeX', 'miktex', 'bin', 'x64', 'xelatex.exe'),
      'C:\\Program Files\\MiKTeX\\miktex\\bin\\x64\\xelatex.exe',
      path.join(appData, 'TinyTeX', 'bin', 'windows', 'xelatex.exe'),
      'C:\\texlive\\2026\\bin\\windows\\xelatex.exe',
      'C:\\texlive\\2025\\bin\\windows\\xelatex.exe',
      'C:\\texlive\\2024\\bin\\windows\\xelatex.exe',
    ];

    for (const candidate of candidates) {
      try {
        await fs.access(candidate);
        return candidate;
      } catch {
        // Continue checking remaining standard install paths
      }
    }
  }

  return 'xelatex';
}

async function runXelatex(
  binaryPath: string,
  latexFilePath: string,
  tempDir: string
) {
  await execFilePromise(
    binaryPath,
    [
      '-no-shell-escape',
      '-interaction=nonstopmode',
      '-halt-on-error',
      `-output-directory=${tempDir}`,
      latexFilePath,
    ],
    {
      cwd: tempDir,
      timeout: COMPILE_TIMEOUT_MS,
      maxBuffer: 4 * 1024 * 1024,
    }
  );
}

export async function POST(request: NextRequest) {
  let uid: string;
  let token: string;

  try {
    const verified = await verifyBearerToken(request);
    uid = verified.uid;
    token = verified.token;
  } catch (err) {
    const status = err instanceof AuthError ? err.status : 401;
    const message = err instanceof Error ? err.message : 'Unauthorized';
    return NextResponse.json({ error: message }, { status });
  }

  let body: { latex?: unknown; projectId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { latex, projectId } = body;

  if (typeof latex !== 'string' || latex.trim().length === 0) {
    return NextResponse.json(
      { error: 'No LaTeX source provided.' },
      { status: 400 }
    );
  }

  if (latex.length > MAX_LATEX_LENGTH) {
    return NextResponse.json(
      { error: 'LaTeX source exceeds maximum allowed size (500 KB).' },
      { status: 413 }
    );
  }

  if (!isValidProjectId(projectId)) {
    return NextResponse.json(
      { error: 'Invalid or missing projectId.' },
      { status: 400 }
    );
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'texpert-'));
  const latexFilePath = path.join(tempDir, 'document.tex');
  const logFilePath = path.join(tempDir, 'document.log');
  const pdfFilePath = path.join(tempDir, 'document.pdf');

  try {
    const firebaseFolderPath = `${uid}/${projectId}`;
    await downloadFilesFromFirebase({
      firebaseFolderPath,
      downloadFolderPath: tempDir,
      userIdToken: token,
    });

    await fs.writeFile(latexFilePath, latex, 'utf8');

    const xelatexBin = await resolveXelatexBinary();
    await runXelatex(xelatexBin, latexFilePath, tempDir);

    const firstPassLog = await fs.readFile(logFilePath, 'utf8').catch(() => '');
    if (needsSecondLatexPass(firstPassLog)) {
      await runXelatex(xelatexBin, latexFilePath, tempDir);
    }

    const pdfBuffer = await fs.readFile(pdfFilePath);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="document.pdf"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Error during PDF generation:', error);

    const errCode = (error as NodeJS.ErrnoException | undefined)?.code;
    if (errCode === 'ENOENT') {
      return NextResponse.json(
        {
          error: 'XeLaTeX is not installed on this server.',
          details: [
            'Could not find the `xelatex` binary on PATH or in standard TeX Live / MiKTeX folders.',
            'To compile locally on Windows, install MiKTeX or TeX Live (or set XELATEX_PATH in .env), or run the app with Docker (`docker build -t texpert . && docker run -p 3000:3000 --env-file .env texpert`).',
          ],
        },
        { status: 503 }
      );
    }

    const logContent = await fs.readFile(logFilePath, 'utf8').catch(() => '');
    const logErrors = extractLatexErrors(logContent, tempDir);

    return NextResponse.json(
      {
        error: 'LaTeX compilation failed.',
        details:
          logErrors.length > 0
            ? logErrors
            : ['XeLaTeX could not compile document.tex. Verify syntax and asset names.'],
      },
      { status: 422 }
    );
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch((cleanupErr) => {
      console.error('Failed to clean up temp directory:', cleanupErr);
    });
  }
}
