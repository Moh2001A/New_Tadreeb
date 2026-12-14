// Gives every cell of a table marked "rt" the name of its column (data-label), so the phone layout
// in index.css can show each row as a labelled card. Runs whenever the DOM changes.
function labelTable(table) {
  const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
  if (!heads.length) return;
  table.querySelectorAll("tbody tr").forEach((row) => {
    [...row.children].forEach((cell, index) => {
      const label = heads[index] || "";
      if (label && cell.getAttribute("data-label") !== label) cell.setAttribute("data-label", label);
      if (!label && cell.hasAttribute("data-label")) cell.removeAttribute("data-label");
    });
  });
}

export function installResponsiveTables() {
  if (typeof window === "undefined" || window.__responsiveTables) return;
  window.__responsiveTables = true;
  let queued = false;
  const run = () => {
    queued = false;
    document.querySelectorAll("table.rt").forEach(labelTable);
  };
  const schedule = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(run);
    }
  };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  schedule();
}
