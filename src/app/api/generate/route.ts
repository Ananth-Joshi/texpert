import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { AuthError, verifyBearerToken } from '@/firebase/admin';
import { stripLatexCodeFences } from '@/lib/latexUtils';

const MAX_PROMPT_LENGTH = 8_000;
const MAX_CONTENT_LENGTH = 500_000;
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const SYSTEM_INSTRUCTION =
  'You are an assistant that writes and edits LaTeX code for XeLaTeX documents across letters, research papers, technical proposals, resumes, and legal notices. ' +
  'When existing LaTeX code is provided, preserve its structure and apply the requested modifications cleanly. ' +
  'If the user asks to include figures or custom fonts, use filenames from the provided project asset list when available; otherwise use clear placeholder comments. ' +
  'If a request is ambiguous, place brief clarifying questions inside LaTeX comments (%) so the buffer still compiles. ' +
  'Return only raw compilable LaTeX code or LaTeX comments. Never wrap output in markdown code fences.';

export async function POST(request: NextRequest) {
  try {
    await verifyBearerToken(request);
  } catch (err) {
    const status = err instanceof AuthError ? err.status : 401;
    const message = err instanceof Error ? err.message : 'Unauthorized';
    return NextResponse.json({ error: message }, { status });
  }

  const apiKey =
    process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured on the server.' },
      { status: 500 }
    );
  }

  let body: {
    prompt?: unknown;
    currentContent?: unknown;
    assetNames?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { prompt, currentContent = '', assetNames = [] } = body;

  if (typeof prompt !== 'string' || prompt.trim().length === 0) {
    return NextResponse.json(
      { error: 'Prompt must be a non-empty string.' },
      { status: 400 }
    );
  }

  if (prompt.length > MAX_PROMPT_LENGTH) {
    return NextResponse.json(
      { error: 'Prompt exceeds maximum allowed length (8,000 characters).' },
      { status: 413 }
    );
  }

  if (typeof currentContent !== 'string' || currentContent.length > MAX_CONTENT_LENGTH) {
    return NextResponse.json(
      { error: 'Document content is invalid or exceeds 500 KB.' },
      { status: 400 }
    );
  }

  const safeAssets = Array.isArray(assetNames)
    ? assetNames
        .filter((item): item is string => typeof item === 'string')
        .slice(0, 50)
    : [];

  try {
    const ai = new GoogleGenAI({ apiKey });

    const assetContext =
      safeAssets.length > 0
        ? `Available project assets in working directory: ${safeAssets.join(', ')}`
        : 'No image or font assets are currently uploaded in the project folder.';

    const fullPrompt = [
      assetContext,
      '',
      'Current document.tex:',
      currentContent || '% (empty document)',
      '',
      `User request: ${prompt.trim()}`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
      input: fullPrompt,
      system_instruction: SYSTEM_INSTRUCTION,
      store: false,
    });

    const rawText = interaction.output_text ?? '';
    if (!rawText.trim()) {
      return NextResponse.json(
        { error: 'Model returned an empty response.' },
        { status: 502 }
      );
    }

    const latex = stripLatexCodeFences(rawText);

    return NextResponse.json({ latex }, { status: 200 });
  } catch (err) {
    console.error('Gemini generation error:', err);
    return NextResponse.json(
      { error: 'Failed to generate LaTeX from the model.' },
      { status: 502 }
    );
  }
}
