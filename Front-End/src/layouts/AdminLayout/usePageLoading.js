import { useEffect, useState } from "react";
import { useLocation } from "react-router";

import { subscribePendingReads } from "../../api/client";

const MIN_MS = 300; // long enough to not flash, short enough to not slow anyone down
const MAX_MS = 15000; // never hide a page for good (e.g. a page that keeps polling)
const SETTLE_MS = 120; // requests a page starts right after another one finishes

// True from each navigation until the data the new page asked for has
// arrived (no GET request in progress), at least MIN_MS and at most MAX_MS.
export function usePageLoading() {
  const { pathname } = useLocation();
  const [loading, setLoading] = useState(true);
  const [prevPath, setPrevPath] = useState(pathname);

  // A new page: start loading again (state adjusted during render, no flash of the old state).
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setLoading(true);
  }

  useEffect(() => {
    const started = Date.now();
    let settleTimer;
    const done = () => setLoading(false);
    const maxTimer = setTimeout(done, MAX_MS);

    const unsubscribe = subscribePendingReads((count) => {
      clearTimeout(settleTimer);
      if (count > 0) return;
      const wait = Math.max(SETTLE_MS, MIN_MS - (Date.now() - started));
      settleTimer = setTimeout(done, wait);
    });

    return () => {
      unsubscribe();
      clearTimeout(settleTimer);
      clearTimeout(maxTimer);
    };
  }, [pathname]);

  return loading;
}
