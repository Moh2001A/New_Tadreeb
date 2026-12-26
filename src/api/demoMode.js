// This browser's copy of the students, applications, opportunities and notifications the signed-in account
// may see. api/accountSync.js fills it from the database; the pages only read it.
import { isRecord, readJson, replaceJson } from "../services/storage";

const KEY = "tadreeb-demo-db-v1";
const EMPTY = { students: [], users: [], applications: [], opportunities: [], notifications: [] };

export const readDemoDb = () => ({ ...EMPTY, ...readJson(KEY, {}, { accept: isRecord }) });

/** Replace the given tables; open pages are told only when something changed. */
export const writeDemoDb = (tables) =>
  replaceJson(KEY, { ...readDemoDb(), ...tables }, { events: ["tadreeb-demo-data-changed"] });
