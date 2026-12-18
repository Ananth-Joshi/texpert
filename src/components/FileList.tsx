'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { deleteObject, listAll, ref, uploadBytes } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, storage } from '@/firebase/firebaseconfig';
import { useParams } from 'next/navigation';
import {
  FiCheck,
  FiCopy,
  FiFileText,
  FiImage,
  FiTrash2,
  FiType,
  FiUpload,
} from 'react-icons/fi';

interface FileListProps {
  onFilesChange?: (files: string[]) => void;
}

const FileList: React.FC<FileListProps> = ({ onFilesChange }) => {
  const [files, setFiles] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const params = useParams();
  const projectId = params.projectId as string;

  const fetchFiles = useCallback(async () => {
    if (!auth.currentUser || !projectId) return;
    const folderRef = ref(storage, `${auth.currentUser.uid}/${projectId}`);
    try {
      const { items } = await listAll(folderRef);
      const names = items.map((item) => item.name);
      setFiles(names);
      onFilesChange?.(names);
    } catch (error) {
      console.error('Error fetching files:', error);
    }
  }, [projectId, onFilesChange]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        fetchFiles();
      }
    });
    return () => unsubscribe();
  }, [fetchFiles]);

  const isAllowedAsset = (file: File) => {
    if (file.type.startsWith('image/') || file.type.startsWith('font/')) {
      return true;
    }
    return /\.(png|jpe?g|gif|webp|svg|bmp|tiff?|ttf|otf|woff2?)$/i.test(file.name);
  };

  const uploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !auth.currentUser) return;
    setErrorMsg(null);
    setUploading(true);

    const rejected: string[] = [];
    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        if (!isAllowedAsset(file)) {
          rejected.push(file.name);
          continue;
        }
        if (file.size > 10 * 1024 * 1024) {
          rejected.push(`${file.name} (>10 MB)`);
          continue;
        }
        const fileRef = ref(
          storage,
          `${auth.currentUser.uid}/${projectId}/${file.name}`
        );
        await uploadBytes(fileRef, file);
      }

      if (rejected.length > 0) {
        setErrorMsg(
          `Skipped ${rejected.join(', ')}. Upload image or font files under 10 MB.`
        );
      }
      await fetchFiles();
    } catch (error) {
      console.error('Error uploading file:', error);
      setErrorMsg('Upload failed. Check your connection and try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    await uploadFiles(event.dataTransfer.files);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const deleteFile = async (fileName: string) => {
    if (!auth.currentUser) return;
    const fileRef = ref(storage, `${auth.currentUser.uid}/${projectId}/${fileName}`);
    try {
      await deleteObject(fileRef);
      await fetchFiles();
    } catch (error) {
      console.error('Error deleting file:', error);
      setErrorMsg(`Could not delete ${fileName}. Try again.`);
    }
  };

  const copyFileName = async (fileName: string) => {
    try {
      await navigator.clipboard.writeText(fileName);
      setCopiedFile(fileName);
      setTimeout(() => setCopiedFile(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const isFont = (fileName: string) => /\.(ttf|otf|woff2?)$/i.test(fileName);

  return (
    <aside
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`flex h-full flex-col bg-panel transition-colors ${
        isDragging ? 'bg-blue-950/30 ring-2 ring-inset ring-brand/50' : ''
      }`}
    >
      <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
        <div>
          <h2 className="text-[12.5px] font-semibold text-txt">
            Project files
          </h2>
          <p className="text-[11.5px] text-txt-subtle">Images &amp; fonts</p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1 rounded border border-line-strong bg-elevated px-2.5 py-1 text-[12px] font-medium text-txt transition-colors hover:border-txt-subtle disabled:opacity-50"
        >
          <FiUpload className="h-3 w-3" />
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.ttf,.otf,.woff,.woff2"
          className="hidden"
          onChange={(e) => {
            uploadFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {errorMsg && (
        <div className="mx-3 mt-2.5 rounded border border-red-800 bg-red-950/60 px-2.5 py-2 text-[11.5px] leading-snug text-red-200">
          {errorMsg}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3">
        <div className="mb-2 flex items-center gap-2 rounded border border-line bg-elevated px-2.5 py-1.5 text-[12.5px] font-medium text-txt">
          <FiFileText className="h-3.5 w-3.5 shrink-0 text-brand" />
          <span className="truncate font-mono text-[12px]">document.tex</span>
        </div>

        {files.length > 0 ? (
          <ul className="space-y-1">
            {files.map((fileName) => (
              <li
                key={fileName}
                className="group flex items-center justify-between gap-2 rounded px-2.5 py-1.5 text-[12.5px] hover:bg-elevated/70"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {isFont(fileName) ? (
                    <FiType className="h-3.5 w-3.5 shrink-0 text-txt-subtle" />
                  ) : (
                    <FiImage className="h-3.5 w-3.5 shrink-0 text-txt-muted" />
                  )}
                  <span
                    className="truncate font-mono text-[12px] text-txt-muted group-hover:text-txt"
                    title={fileName}
                  >
                    {fileName}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-0.5 opacity-75 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => copyFileName(fileName)}
                    title="Copy filename"
                    className="rounded p-1 text-txt-muted hover:bg-obsidian hover:text-txt"
                  >
                    {copiedFile === fileName ? (
                      <FiCheck className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <FiCopy className="h-3 w-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFile(fileName)}
                    title="Delete file"
                    className="rounded p-1 text-txt-muted hover:bg-red-950/60 hover:text-red-400"
                  >
                    <FiTrash2 className="h-3 w-3" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 flex min-h-[150px] flex-col items-center justify-center rounded border border-dashed border-line-strong bg-obsidian/60 px-4 py-6 text-center">
            <FiUpload className="h-4 w-4 text-txt-subtle" />
            <p className="mt-2 text-[12.5px] font-medium text-txt">
              Drop images or fonts here
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-txt-subtle">
              Files sit alongside <code className="font-mono text-txt-muted">document.tex</code> during compilation.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default FileList;
