// Finding the same organization written in different ways ("تكوين", "شركة تكوين", "تكوبن").

/** The same organization written with small spelling differences counts as one. */
export const nameKey = (name) =>
  String(name || "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[\u0640\u064B-\u0652]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
export const sameName = (a, b) => nameKey(a) === nameKey(b);

/** True when the name is the organization's own, or one the supervisor merged into it. */
export const goesByName = (organization, name) =>
  sameName(organization.name, name) || (organization.aliases || []).some((alias) => sameName(alias, name));

// Words that do not tell one organization from another.
const GENERIC = new Set(
  "شركه مؤسسه موسسه جمعيه مركز مكتب مجموعه معهد مصنع company co ltd group center centre institute".split(" "),
);
const PLACES = new Set("غزه رفح خانيونس يونس فلسطين فلسطينيه شمال جنوب gaza palestine".split(" "));

function words(name) {
  const all = nameKey(name)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (word.length > 4 ? word.replace(/^ال/, "") : word));
  const telling = all.filter((word) => !GENERIC.has(word));
  return telling.length ? telling : all;
}

/** The text from each word of the name to its end, with and without "ال" on that word. */
const fromEachWord = (list) =>
  list.flatMap((_, index) => {
    const rest = list.slice(index).join(" ");
    return [rest, rest.replace(/^ال(?=\S)/, "")];
  });

/**
 * While a name is being typed: 2 when the name begins with it, 1 when another word of the name does, else 0.
 * "شركة تكو" already finds "تكوين". Letters from the middle of a word, or "ال" alone, find nothing.
 */
export function typedMatch(typed, name) {
  const text = nameKey(typed);
  if (text.length < 2 || text === "ال") return 0;
  const starts = [
    [fromEachWord(nameKey(name).split(" ")), text],
    [fromEachWord(words(name)), words(typed).join(" ")],
  ].map(([list, start]) => list.findIndex((part) => part.startsWith(start)));
  if (starts.every((index) => index < 0)) return 0;
  // The first word gives the first two texts of its list.
  return starts.some((index) => index === 0 || index === 1) ? 2 : 1;
}

/** The number of letters to change to turn one text into the other. */
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** A hint for a person to check, never a reason to merge by itself. */
export function similarNames(a, b) {
  const [first, second] = [words(a), words(b)];
  if (!first.length || !second.length) return false;
  const [x, y] = [first.join(""), second.join("")];
  if (x === y) return true;
  const length = Math.min(x.length, y.length);
  if (length >= 4 && distance(x, y) <= (length >= 8 ? 2 : 1)) return true;
  const [short, long] = first.length <= second.length ? [first, second] : [second, first];
  return short.every((word) => long.includes(word)) && short.some((word) => word.length >= 3 && !PLACES.has(word));
}

const phoneKey = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 7 ? digits.slice(-9) : "";
};
const samePhone = (a, b) => Boolean(phoneKey(a)) && phoneKey(a) === phoneKey(b);

/** Why two records may be the same organization: "phone", "name", or "" when nothing suggests it. */
export function similarity(a, b) {
  if (samePhone(a.phone, b.phone)) return "phone";
  return [b.name, ...(b.aliases || [])].some((name) => similarNames(a.name, name)) ? "name" : "";
}

/** The organizations to offer for a name being typed, the closest first. */
export function findOrganizations(typed, organizations, most = 6) {
  const text = nameKey(typed);
  if (text.length < 2 || text === "ال") return [];
  return organizations
    .map((item) => {
      const best = Math.max(...[item.name, ...(item.aliases || [])].map((name) => typedMatch(typed, name)));
      return { item, rank: best || (similarity({ name: typed }, item) ? 0.5 : 0) };
    })
    .filter(({ rank }) => rank > 0)
    .sort((a, b) => b.rank - a.rank)
    .slice(0, most)
    .map(({ item }) => item);
}
