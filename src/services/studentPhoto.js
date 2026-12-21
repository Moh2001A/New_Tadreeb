// The student's profile photo (a small cropped JPEG), shown in the header and on the profile page.
import { useEffect, useState } from "react";
import { STORAGE_FULL_MESSAGE, readText, removeKey, writeText } from "./storage";

const PHOTO_EVENT = "student-profile-photo-updated";
const keyOf = (user) =>
  `tadreeb-student-profile-photo-v1:${user?.university_id || user?.username || user?.id || "student"}`;

/** Save the photo; an empty value removes it. Throws a message for the student when the browser refuses. */
export function saveStudentPhoto(user, photo) {
  if (!photo) removeKey(keyOf(user));
  else if (!writeText(keyOf(user), photo)) throw new Error(STORAGE_FULL_MESSAGE);
  window.dispatchEvent(new Event(PHOTO_EVENT));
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
