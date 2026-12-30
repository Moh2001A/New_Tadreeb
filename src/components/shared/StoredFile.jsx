import { useEffect, useState } from "react";
import { fileUrl } from "../../api/supabase";

/** The temporary link of a private file, "" until it is ready (or when the file cannot be opened). */
function useFileUrl(path) {
  const [link, setLink] = useState({ path: "", url: "" });
  useEffect(() => {
    let alive = true;
    if (path)
      fileUrl(path)
        .then((url) => alive && setLink({ path, url }))
        .catch(() => {});
    return () => {
      alive = false;
    };
  }, [path]);
  return link.path === path ? link.url : "";
}

/** A link that opens a private file in a new tab, or saves it under the name in `download`. */
export function FileLink({ path, download, children, ...props }) {
  const link = useFileUrl(path);
  const url = link && download ? `${link}&download=${encodeURIComponent(download)}` : link;
  return (
    <a {...props} href={url || undefined} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

/** A person's photo filling its circle, or `initials` when there is no photo (or it cannot be opened). */
export function PersonPhoto({ path, initials }) {
  const url = useFileUrl(path);
  const [failed, setFailed] = useState("");
  return url && failed !== url ? (
    <img src={url} alt="" onError={() => setFailed(url)} className="h-full w-full object-cover" />
  ) : (
    initials
  );
}

/** A picture kept as a private file. `onError` runs when the browser cannot show it. */
export function FileImage({ path, alt, className, onError }) {
  const url = useFileUrl(path);
  return url ? (
    <img src={url} alt={alt} className={className} onError={onError} />
  ) : (
    <span className="block h-24 w-32" />
  );
}
