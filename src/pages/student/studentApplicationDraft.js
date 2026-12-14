// Temporary single-browser application flow. Never store passwords or document bytes here.
import { readText, writeText } from "../../services/storage";
const SELECTED = "tadreeb-selected-opportunity-v1";
export function selectOpportunity(id) {
  writeText(SELECTED, String(id), { session: true });
}
export function getSelectedOpportunity() {
  return readText(SELECTED, { session: true });
}
