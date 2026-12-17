import { useEffect } from "react";
import progressService from "../../services/progressService";

const FLUSH_INTERVAL_MS = 30_000;
const MAX_ACTIVE_SEGMENT_MS = 60_000;

const AppTimeTracker = () => {
  useEffect(() => {
    const token = localStorage.getItem("token");
    let activeSince =
      document.visibilityState === "visible" ? Date.now() : null;
    let accumulatedMilliseconds = 0;

    const collectElapsedTime = (pause = false) => {
      if (activeSince === null) return;

      const now = Date.now();
      accumulatedMilliseconds += Math.min(
        now - activeSince,
        MAX_ACTIVE_SEGMENT_MS,
      );
      activeSince = pause ? null : now;
    };

    const flush = (keepalive = false, pause = false) => {
      collectElapsedTime(pause);
      const seconds = Math.min(
        Math.floor(accumulatedMilliseconds / 1000),
        60,
      );
      if (seconds < 1) return;

      accumulatedMilliseconds -= seconds * 1000;
      progressService
        .recordActiveTime(seconds, { keepalive, token })
        .then(() => {
          window.dispatchEvent(
            new CustomEvent("app:active-time-recorded", {
              detail: {
                date: new Date().toISOString().slice(0, 10),
                seconds,
              },
            }),
          );
        })
        .catch((error) => {
          accumulatedMilliseconds += seconds * 1000;
          console.error("Could not save active app time:", error);
        });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (activeSince === null) activeSince = Date.now();
      } else {
        flush(false, true);
      }
    };
    const handlePageHide = () => flush(true, true);
    const intervalId = window.setInterval(
      () => flush(),
      FLUSH_INTERVAL_MS,
    );

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      flush(true, true);
    };
  }, []);

  return null;
};

export default AppTimeTracker;
