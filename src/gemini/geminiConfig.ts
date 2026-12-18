import { auth } from '@/firebase/firebaseconfig';

interface GenerateLatexParams {
  prompt: string;
  currentContent: string;
  assetNames?: string[];
}

/**
 * Request LaTeX generation/edits through the authenticated server API route
 * so Gemini credentials remain strictly server-side.
 */
export async function codeGenerator({
  prompt,
  currentContent,
  assetNames = [],
}: GenerateLatexParams): Promise<string> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error('You must be signed in to generate LaTeX.');
  }

  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ prompt, currentContent, assetNames }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    latex?: string;
    error?: string;
  };

  if (!res.ok || typeof payload.latex !== 'string') {
    throw new Error(payload.error || 'Failed to generate LaTeX.');
  }

  return payload.latex;
}
