// src/lib/storage.js — trade screenshots in the private Supabase
// Storage bucket `trade-screenshots`, behind the ref/uploadBytes/
// getDownloadURL shape the pages already use. Paths keep the old
// users/{uid}/accounts/{accountId}/trades/{file} shape, which is what
// the bucket policies check (second folder = owner uid).
import { supabase } from "./supabaseClient";

export const storage = { bucket: "trade-screenshots" };

export function ref(_storage, path) {
  return { path };
}

export async function uploadBytes(storageRef, file) {
  const { error } = await supabase.storage
    .from(storage.bucket)
    .upload(storageRef.path, file, {
      contentType: file?.type || undefined,
      upsert: true,
    });
  if (error) throw new Error(error.message || "Upload failed");
  return { ref: storageRef };
}

// The bucket is private, so this returns a long-lived signed URL
// (10 years) that can be stored on the trade like the old Firebase
// download URL. If it ever expires, re-signing from the stored path
// is the recovery path.
export async function getDownloadURL(storageRef) {
  const tenYearsSeconds = 60 * 60 * 24 * 365 * 10;
  const { data, error } = await supabase.storage
    .from(storage.bucket)
    .createSignedUrl(storageRef.path, tenYearsSeconds);
  if (error) throw new Error(error.message || "Could not sign image URL");
  return data.signedUrl;
}
