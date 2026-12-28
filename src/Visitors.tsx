import { useEffect, useState } from "react";
import { Eye } from "lucide-react";

export function Visitors() {
  const [total, setTotal] = useState<string>();
  useEffect(() => {
    const abort = new AbortController();
    let pending = false;
    async function heartbeat() {
      if (document.hidden || pending || abort.signal.aborted) return;
      pending = true;
      try {
        const send = () =>
          fetch("/api/visits", {
            method: "POST",
            headers: { "X-Portfolio": "visit" },
            cache: "no-store",
            signal: AbortSignal.any([abort.signal, AbortSignal.timeout(6500)]),
          });
        let response = await send();
        // Confirm that this browser accepts the first-party cookie before counting it.
        if (response.status === 202) response = await send();
        if (response.status !== 200) return;
        const data = await response.json();
        if (
          !abort.signal.aborted &&
          typeof data.total === "string" &&
          /^[1-9]\d*$/.test(data.total)
        ) {
          setTotal(BigInt(data.total).toLocaleString("en-US"));
          if (!document.documentElement.dataset.tracked) {
            document.documentElement.dataset.tracked = "true";
            window.dispatchEvent(new Event("visitor-ready"));
          }
        }
      } catch {
        /* Keep navigation and downloads usable during outages. */
      } finally {
        pending = false;
      }
    }
    const visit = () =>
      navigator.locks
        ? navigator.locks.request("ac-visit", heartbeat).catch(() => {})
        : heartbeat();
    visit();
    const timer = setInterval(visit, 30000);
    document.addEventListener("visibilitychange", visit);
    return () => {
      abort.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visit);
      delete document.documentElement.dataset.tracked;
    };
  }, []);
  if (!total) return null;
  return (
    <div className="visitorCount" title="Unique visitors">
      <Eye size={17} aria-hidden="true" />
      {total}
      <span className="sr-only"> unique visitors</span>
    </div>
  );
}
