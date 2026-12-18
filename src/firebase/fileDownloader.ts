import fs from 'fs/promises';
import { getAdminBucket, hasAdminCredentials } from '@/firebase/admin';
import { resolveSafeAssetPath } from '@/lib/latexUtils';

interface DownloadProjectAssetsOptions {
  firebaseFolderPath: string;
  downloadFolderPath: string;
  userIdToken?: string;
}

interface StorageListResponse {
  items?: Array<{ name: string }>;
}

/**
 * Download project images and fonts into the isolated compile directory.
 * Uses Firebase Admin Storage when service-account credentials are configured,
 * or authenticates directly against Firebase Storage REST API with the user's verified token.
 */
export async function downloadFilesFromFirebase({
  firebaseFolderPath,
  downloadFolderPath,
  userIdToken,
}: DownloadProjectAssetsOptions): Promise<string[]> {
  await fs.mkdir(downloadFolderPath, { recursive: true });
  const normalizedPrefix = firebaseFolderPath.endsWith('/')
    ? firebaseFolderPath
    : `${firebaseFolderPath}/`;

  if (hasAdminCredentials()) {
    const bucket = getAdminBucket();
    const [files] = await bucket.getFiles({ prefix: normalizedPrefix });
    const downloaded: string[] = [];

    for (const file of files) {
      if (file.name.endsWith('/')) continue;
      const relativeName = file.name.slice(normalizedPrefix.length);
      if (!relativeName) continue;
      const destPath = resolveSafeAssetPath(downloadFolderPath, relativeName);
      const [buffer] = await file.download();
      await fs.writeFile(destPath, buffer);
      downloaded.push(destPath);
    }
    return downloaded;
  }

  const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!bucketName || !userIdToken) {
    throw new Error(
      'Storage download requires Firebase Admin credentials or a verified user token.'
    );
  }

  const listUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(
    bucketName
  )}/o?prefix=${encodeURIComponent(normalizedPrefix)}`;

  const listRes = await fetch(listUrl, {
    headers: { Authorization: `Firebase ${userIdToken}` },
  });

  if (!listRes.ok) {
    throw new Error(`Failed to list project assets (status ${listRes.status}).`);
  }

  const listJson = (await listRes.json()) as StorageListResponse;
  const items = listJson.items ?? [];

  const filePaths = await Promise.all(
    items.map(async (item) => {
      const relativeName = item.name.slice(normalizedPrefix.length);
      if (!relativeName) return null;

      const destPath = resolveSafeAssetPath(downloadFolderPath, relativeName);
      const mediaUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(
        bucketName
      )}/o/${encodeURIComponent(item.name)}?alt=media`;

      const mediaRes = await fetch(mediaUrl, {
        headers: { Authorization: `Firebase ${userIdToken}` },
      });

      if (!mediaRes.ok) {
        throw new Error(
          `Failed to download asset ${relativeName} (status ${mediaRes.status}).`
        );
      }

      const arrayBuffer = await mediaRes.arrayBuffer();
      await fs.writeFile(destPath, Buffer.from(arrayBuffer));
      return destPath;
    })
  );

  return filePaths.filter((p): p is string => Boolean(p));
}
