import { auth, db, storage } from './firebaseconfig';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, listAll, ref } from 'firebase/storage';

export interface ProjectSummary {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectDetails {
  id: string;
  name: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

function toDateSafe(value: unknown): Date {
  if (value instanceof Timestamp) return value.toDate();
  if (value && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  if (value instanceof Date) return value;
  return new Date();
}

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Authentication required.');
  }
  return uid;
}

export const fetchProjects = async (): Promise<ProjectSummary[]> => {
  const uid = requireUid();
  const q = query(collection(db, 'projects'), where('ownerId', '==', uid));
  const querySnapshot = await getDocs(q);
  const projectList: ProjectSummary[] = [];

  querySnapshot.forEach((docSnap) => {
    const data = docSnap.data();
    projectList.push({
      id: docSnap.id,
      name: (data.name as string) || 'Untitled Project',
      createdAt: toDateSafe(data.createdAt),
      updatedAt: toDateSafe(data.updatedAt ?? data.createdAt),
    });
  });

  return projectList;
};

export const createProject = async (name: string): Promise<string> => {
  const uid = requireUid();
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 120) {
    throw new Error('Project title must be between 1 and 120 characters.');
  }

  const now = Timestamp.now();
  const docRef = await addDoc(collection(db, 'projects'), {
    name: trimmed,
    ownerId: uid,
    content: '',
    createdAt: now,
    updatedAt: now,
  });

  return docRef.id;
};

export const renameProject = async (
  projectId: string,
  name: string
): Promise<void> => {
  requireUid();
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 120) {
    throw new Error('Project title must be between 1 and 120 characters.');
  }

  const docRef = doc(db, 'projects', projectId);
  await updateDoc(docRef, {
    name: trimmed,
    updatedAt: Timestamp.now(),
  });
};

export const deleteProject = async (projectId: string): Promise<void> => {
  const uid = requireUid();
  const folderRef = ref(storage, `${uid}/${projectId}`);
  try {
    const { items } = await listAll(folderRef);
    await Promise.all(items.map((item) => deleteObject(item)));
  } catch (err) {
    console.warn('Could not clean up project storage folder:', err);
  }

  const docRef = doc(db, 'projects', projectId);
  await deleteDoc(docRef);
};

export const fetchProjectContent = async (
  projectId: string
): Promise<string | undefined> => {
  requireUid();
  const docRef = doc(db, 'projects', projectId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return (docSnap.data()?.content as string) ?? '';
  }
  return undefined;
};

export const fetchProjectDetails = async (
  projectId: string
): Promise<ProjectDetails | null> => {
  requireUid();
  const docRef = doc(db, 'projects', projectId);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) {
    return null;
  }

  const data = docSnap.data();
  return {
    id: docSnap.id,
    name: (data?.name as string) || 'Untitled Project',
    content: (data?.content as string) || '',
    createdAt: toDateSafe(data?.createdAt),
    updatedAt: toDateSafe(data?.updatedAt ?? data?.createdAt),
  };
};

export const saveProjectContent = async ({
  projectId,
  content,
}: {
  projectId: string;
  content: string;
}): Promise<void> => {
  requireUid();
  const docRef = doc(db, 'projects', projectId);
  await updateDoc(docRef, {
    content,
    updatedAt: Timestamp.now(),
  });
};
