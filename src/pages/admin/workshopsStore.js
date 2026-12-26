// The workshops and announcements of the home page.
import { must, supabase } from "../../api/supabase";
import { isList, readJson, replaceJson } from "../../services/storage";

const STORAGE_KEY = "tadreeb_workshops_announcements_v1";
export const WORKSHOPS_EVENT = "tadreeb-workshops-updated";

/** Replace this browser's copy with the database's rows. */
export const setWorkshopEvents = (rows) =>
  replaceJson(STORAGE_KEY, rows.map((row) => ({ ...row, id: String(row.id), date: row.date || "" })).reverse(), {
    events: [WORKSHOPS_EVENT],
  });

/** Visitors receive the published ones only. */
export async function refreshWorkshopEvents() {
  setWorkshopEvents(await must(supabase.from("events").select("*").order("id")));
}

export function getWorkshopEvents({ publishedOnly = false } = {}) {
  const events = readJson(STORAGE_KEY, [], { accept: isList });
  return publishedOnly ? events.filter((event) => event.status === "published") : events;
}

export async function saveWorkshopEvent({ id, type, title, description, date, time, location, audience, tag, status }) {
  const row = {
    type,
    title: title.trim(),
    description,
    date: date || null,
    time: time || "",
    location: location || "",
    audience: audience || "",
    tag: tag || "",
    status,
  };
  const table = supabase.from("events");
  await must(id ? table.update(row).eq("id", id) : table.insert(row));
  await refreshWorkshopEvents().catch(() => {});
}

export async function deleteWorkshopEvent(id) {
  await must(supabase.from("events").delete().eq("id", id));
  await refreshWorkshopEvents().catch(() => {});
}
