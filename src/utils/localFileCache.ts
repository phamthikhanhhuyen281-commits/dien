// Browser-based IndexedDB cache for very large base64 files
// Prevents Firestore 1MB document limit errors by storing heavy base64 strings locally in the browser,
// while saving a lightweight metadata token in Firestore.

import { ExamBankItem, ExamBankFile } from '../types';

class LocalFileCache {
  private dbName = 'ielts_file_cache_db';
  private storeName = 'files';
  private db: IDBDatabase | null = null;

  private init(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (this.db) return resolve(this.db);
      const request = indexedDB.open(this.dbName, 1);
      request.onupgradeneeded = (e) => {
        const db = request.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName);
        }
      };
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async get(key: string): Promise<string | null> {
    try {
      const db = await this.init();
      return new Promise((resolve) => {
        const transaction = db.transaction(this.storeName, 'readonly');
        const store = transaction.objectStore(this.storeName);
        const request = store.get(key);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => resolve(null);
      });
    } catch (e) {
      console.error('IndexedDB get error:', e);
      return null;
    }
  }

  async set(key: string, value: string): Promise<void> {
    try {
      const db = await this.init();
      return new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(this.storeName, 'readwrite');
        const store = transaction.objectStore(this.storeName);
        const request = store.put(value, key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (e) {
      console.error('IndexedDB set error:', e);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const db = await this.init();
      return new Promise<void>((resolve) => {
        const transaction = db.transaction(this.storeName, 'readwrite');
        const store = transaction.objectStore(this.storeName);
        const request = store.delete(key);
        request.onsuccess = () => resolve();
        request.onerror = () => resolve();
      });
    } catch (e) {
      console.error('IndexedDB delete error:', e);
    }
  }
}

export const localFileCache = new LocalFileCache();

// Helper to determine if a string is a base64 Data URL and is too large
export const isLargeBase64 = (str: string | undefined | null, limit = 100000): boolean => {
  if (!str) return false;
  return str.startsWith('data:') && str.length > limit;
};

// Generates a local cache token
export const createCacheToken = (cacheKey: string, fileName: string, fileSize: number, fileType: string): string => {
  // Replace colons in filename with underscores to avoid breaking the split format
  const safeName = fileName.replace(/:/g, '_');
  return `localcache:${cacheKey}:${safeName}:${fileSize}:${fileType}`;
};

// Parses a local cache token back to metadata
export interface CacheTokenMetadata {
  cacheKey: string;
  fileName: string;
  fileSize: number;
  fileType: string;
}

export const parseCacheToken = (token: string): CacheTokenMetadata | null => {
  if (!token || !token.startsWith('localcache:')) return null;
  const parts = token.split(':');
  if (parts.length < 5) return null;
  return {
    cacheKey: parts[1],
    fileName: parts[2],
    fileSize: parseInt(parts[3]) || 0,
    fileType: parts[4]
  };
};

export const resolveFileUrl = async (url: string | undefined): Promise<string> => {
  if (!url) return '';
  const meta = parseCacheToken(url);
  if (meta) {
    const cached = await localFileCache.get(meta.cacheKey);
    if (cached) return cached;
  }
  return url;
};

export const resolveFileList = async (files: ExamBankFile[] | undefined): Promise<ExamBankFile[]> => {
  if (!files || !Array.isArray(files)) return [];
  const resolved: ExamBankFile[] = [];
  for (const f of files) {
    resolved.push({
      ...f,
      url: await resolveFileUrl(f.url)
    });
  }
  return resolved;
};

export const resolveExamBankItem = async (item: ExamBankItem): Promise<ExamBankItem> => {
  const resolvedWord = await resolveFileUrl(item.wordFileUrl);
  const resolvedPdf = await resolveFileUrl(item.pdfFileUrl);
  const resolvedAudios = await resolveFileList(item.audioFiles);
  const resolvedImages = await resolveFileList(item.imageFiles);

  const storage = item.storageFiles;
  let resolvedStorage = null;
  if (storage) {
    let resolvedListening = null;
    if (storage.listening) {
      resolvedListening = {
        wordFileUrl: await resolveFileUrl(storage.listening.wordFileUrl),
        audioFiles: await resolveFileList(storage.listening.audioFiles),
        imageFiles: await resolveFileList(storage.listening.imageFiles),
      };
    }
    let resolvedReading = null;
    if (storage.reading) {
      resolvedReading = {
        wordFileUrl: await resolveFileUrl(storage.reading.wordFileUrl),
        imageFiles: await resolveFileList(storage.reading.imageFiles),
      };
    }
    let resolvedWriting = null;
    if (storage.writing) {
      resolvedWriting = {
        wordFileUrl: await resolveFileUrl(storage.writing.wordFileUrl),
        imageFiles: await resolveFileList(storage.writing.imageFiles),
      };
    }
    let resolvedSpeaking = null;
    if (storage.speaking) {
      resolvedSpeaking = {
        wordFileUrl: await resolveFileUrl(storage.speaking.wordFileUrl),
      };
    }

    resolvedStorage = {
      wordFileUrl: await resolveFileUrl(storage.wordFileUrl),
      pdfFileUrl: await resolveFileUrl(storage.pdfFileUrl),
      audioFiles: await resolveFileList(storage.audioFiles),
      imageFiles: await resolveFileList(storage.imageFiles),
      listening: resolvedListening,
      reading: resolvedReading,
      writing: resolvedWriting,
      speaking: resolvedSpeaking,
    };
  }

  return {
    ...item,
    wordFileUrl: resolvedWord,
    pdfFileUrl: resolvedPdf,
    audioFiles: resolvedAudios,
    imageFiles: resolvedImages,
    storageFiles: resolvedStorage as any
  };
};

