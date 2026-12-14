// Temporary single-browser application flow. Never store passwords or document bytes here.
const SELECTED = "tadreeb-selected-opportunity-v1";
export function selectOpportunity(id) {
  sessionStorage.setItem(SELECTED, String(id));
}
export function getSelectedOpportunity() {
  return sessionStorage.getItem(SELECTED);
}
