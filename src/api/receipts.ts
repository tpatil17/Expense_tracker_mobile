// src/api/receipts.ts
import { storage, functions } from '../firebase';
import { ref, uploadBytesResumable } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';

// Turn a local file URI (from ImagePicker/camera) into a Blob
async function uriToBlob(uri: string): Promise<Blob> {
  const res = await fetch(uri);
  return await res.blob();
}

export async function uploadReceiptImage(uid: string, localUri: string) {
  const ts = Date.now();
  const storagePath = `receipts/${uid}/${ts}.jpg`; // <= server expects this pattern
  const storageRef = ref(storage, storagePath);
  const blob = await uriToBlob(localUri);

  await new Promise<void>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, blob);
    task.on(
      'state_changed',
      // Optional: you can read task.snapshot.bytesTransferred / totalBytes for progress
      () => {},
      reject,
      () => resolve()
    );
  });

  return { storagePath };
}

type EnrichedLineItem = {
  name: string;
  price: number;
  quantity: number;
  category: string;
};

export type EnrichedReceipt = {
  store: string;
  date: string | null;
  total: number | null;
  items: EnrichedLineItem[];
};

// Calls your callable: processReceiptFromStorage({ storagePath })
export async function processUploadedReceipt(storagePath: string) {
  const callable = httpsCallable(functions, 'processReceiptFromStorage');
  const { data } = await callable({ storagePath });
  // data is the EnrichedReceipt returned by your function
  return data as EnrichedReceipt;
}
