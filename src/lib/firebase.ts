import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import type { AiProvider, LibraryFolder, ProviderConfigMap, SavedBookEntry } from '../types';

const firebaseConfig = {
  apiKey: 'AIzaSyC5h6y_l6EDp6W1jygmurX5RS-b8d7E6E0',
  authDomain: 'notebook-assistant-bdbe5.firebaseapp.com',
  projectId: 'notebook-assistant-bdbe5',
  storageBucket: 'notebook-assistant-bdbe5.firebasestorage.app',
  messagingSenderId: '1013936809494',
  appId: '1:1013936809494:web:c7129f2e7e7599eee8f737',
  measurementId: 'G-9K85EXJFHJ',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  createdAtMs: number;
  lastLoginAtMs: number;
  foldersCount: number;
  booksCount: number;
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInAsGuest(): Promise<User> {
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = displayName.trim() || email.split('@')[0] || 'User';
  await updateProfile(cred.user, { displayName: cleanName });

  await setDoc(doc(db, 'users', cred.user.uid), {
    email: cred.user.email || email.trim(),
    displayName: cleanName.slice(0, 100),
    role: 'user',
    createdAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
    foldersCount: 3,
    booksCount: 0,
  });

  return cred.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function syncUserProfileOnLogin(user: User): Promise<UserProfileRecord> {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    const cleanName = (user.displayName || user.email?.split('@')[0] || 'User').slice(0, 100);
    await setDoc(ref, {
      email: (user.email || '').slice(0, 200),
      displayName: cleanName,
      role: 'user',
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
      foldersCount: 3,
      booksCount: 0,
    });
    return {
      uid: user.uid,
      email: user.email || '',
      displayName: cleanName,
      role: 'user',
      createdAtMs: Date.now(),
      lastLoginAtMs: Date.now(),
      foldersCount: 3,
      booksCount: 0,
    };
  }

  const data = snap.data();
  await updateDoc(ref, { lastLoginAt: serverTimestamp() }).catch(() => {});
  return {
    uid: user.uid,
    email: String(data.email || user.email || ''),
    displayName: String(data.displayName || user.displayName || ''),
    role: data.role === 'admin' ? 'admin' : 'user',
    createdAtMs: toMillis(data.createdAt),
    lastLoginAtMs: Date.now(),
    foldersCount: Number(data.foldersCount) || 0,
    booksCount: Number(data.booksCount) || 0,
  };
}

export async function loadCloudLibrary(uid: string): Promise<{
  folders: LibraryFolder[];
  books: SavedBookEntry[];
}> {
  const [foldersSnap, booksSnap] = await Promise.all([
    getDocs(collection(db, 'users', uid, 'folders')),
    getDocs(collection(db, 'users', uid, 'books')),
  ]);

  const folders: LibraryFolder[] = foldersSnap.docs.map((d) => ({
    id: d.id,
    name: String(d.data().name || 'Folder'),
  }));

  const books: SavedBookEntry[] = booksSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        fileName: String(data.fileName || 'Book'),
        pageCount: Number(data.pageCount) || 1,
        folderId: String(data.folderId || 'folder-courses'),
        chapters: Array.isArray(data.chapters) ? data.chapters : [],
        savedAt: Number(data.savedAt) || Date.now(),
      };
    })
    .sort((a, b) => b.savedAt - a.savedAt);

  return { folders, books };
}

export async function saveCloudFolder(uid: string, folder: LibraryFolder): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'folders', folder.id), {
    name: folder.name.slice(0, 80),
    createdAt: Date.now(),
  });
}

export async function deleteCloudFolder(uid: string, folderId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'folders', folderId));
}

export async function saveCloudBook(uid: string, book: SavedBookEntry): Promise<void> {
  // Keep chapter Markdown content up to a safe ~550KB budget per Firestore doc (1MB hard limit)
  let remainingBudget = 550_000;
  const compactChapters = book.chapters.slice(0, 180).map((c) => {
    let md: string | undefined;
    if (c.markdownContent && remainingBudget > 0) {
      md = c.markdownContent.slice(0, remainingBudget);
      remainingBudget -= md.length;
    }
    return {
      id: c.id,
      title: c.title,
      startPage: c.startPage,
      endPage: c.endPage,
      source: c.source,
      selected: c.selected,
      ...(md ? { markdownContent: md } : {}),
      ...(c.wordCount ? { wordCount: c.wordCount } : {}),
    };
  });

  await setDoc(doc(db, 'users', uid, 'books', book.id), {
    fileName: book.fileName.slice(0, 220),
    pageCount: Math.max(1, Math.min(10000, Math.round(book.pageCount))),
    folderId: book.folderId.slice(0, 100),
    chapters: compactChapters,
    savedAt: book.savedAt,
  });
}

export async function loadCloudAiSettings(uid: string): Promise<{
  primaryProvider: AiProvider;
  configs: Partial<ProviderConfigMap>;
} | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'ai_settings'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      primaryProvider: (data.primaryProvider as AiProvider) || 'gemini',
      configs: (data.configs || {}) as Partial<ProviderConfigMap>,
    };
  } catch {
    return null;
  }
}

export async function saveCloudAiSettings(
  uid: string,
  primaryProvider: AiProvider,
  configs: ProviderConfigMap
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'private', 'ai_settings'), {
    primaryProvider,
    configs,
    updatedAt: Date.now(),
  }).catch(() => {});
}

export async function deleteCloudBook(uid: string, bookId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'books', bookId));
}

export async function updateCloudUserCounts(
  uid: string,
  foldersCount: number,
  booksCount: number
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    foldersCount: Math.max(0, Math.min(500, foldersCount)),
    booksCount: Math.max(0, Math.min(5000, booksCount)),
    lastLoginAt: serverTimestamp(),
  }).catch(() => {});
}

export async function fetchAllUsersForAdmin(): Promise<UserProfileRecord[]> {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      uid: d.id,
      email: String(data.email || ''),
      displayName: String(data.displayName || ''),
      role: data.role === 'admin' ? 'admin' : 'user',
      createdAtMs: toMillis(data.createdAt),
      lastLoginAtMs: toMillis(data.lastLoginAt),
      foldersCount: Number(data.foldersCount) || 0,
      booksCount: Number(data.booksCount) || 0,
    };
  });
}
