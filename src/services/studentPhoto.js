// The student's profile photo (a small cropped JPEG), shown in the header and on the profile page.
import { useEffect, useState } from "react";
import { must, removePicture, supabase, uploadPicture } from "../api/supabase";
import { readText, removeKey, removeKeysStarting, writeText } from "./storage";

const PHOTO_EVENT = "student-profile-photo-updated";
const PREFIX = "tadreeb-student-profile-photo-v1:";
const keyOf = (user) => `${PREFIX}${user?.university_id || user?.username || user?.id || "student"}`;

/** Keep the photo in this browser, so it shows at once. */
export function cacheStudentPhoto(user, photo) {
  if (photo) writeText(keyOf(user), photo);
  else removeKey(keyOf(user));
  window.dispatchEvent(new Event(PHOTO_EVENT));
}
export const clearStudentPhotos = () => removeKeysStarting(PREFIX);

/** Save the student's photo in the account; an empty value removes it. */
export async function saveStudentPhoto(user, photo) {
  const row = await must(supabase.from("students").select("photo_path").eq("user_id", user.id).single());
  const path = photo ? await uploadPicture("files", "photo", photo) : "";
  await must(supabase.from("students").update({ photo_path: path }).eq("user_id", user.id));
  removePicture("files", row.photo_path);
  cacheStudentPhoto(user, photo);
}

/** The student's photo ("" when there is none), updated in every open page when it changes. */
export function useStudentPhoto(user) {
  const key = keyOf(user);
  const [photo, setPhoto] = useState(() => readText(key) || "");
  useEffect(() => {
    const refresh = () => setPhoto(readText(key) || "");
    refresh();
    window.addEventListener(PHOTO_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PHOTO_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [key]);
  return photo;
}

export const initialsOf = (name) =>
  String(name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("");
