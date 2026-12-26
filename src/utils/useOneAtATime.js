import { useRef, useState } from "react";

/**
 * const [saving, once] = useOneAtATime();
 * `once(action)` runs one request at a time: clicks while it is being saved are ignored.
 */
export function useOneAtATime() {
  const running = useRef(false);
  const [saving, setSaving] = useState(false);
  const once = async (action) => {
    if (running.current) return undefined;
    running.current = true;
    setSaving(true);
    try {
      return await action();
    } finally {
      running.current = false;
      setSaving(false);
    }
  };
  return [saving, once];
}
