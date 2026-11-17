import { useEffect, useState } from "react";
import { fetchTracks } from "../api/tracksApi";

export function useTracks() {
  const [state, setState] = useState({ tracks: [], loading: true, error: null });

  useEffect(() => {
    let cancelled = false;
    fetchTracks()
      .then((tracks) => {
        if (!cancelled) setState({ tracks, loading: false, error: null });
      })
      .catch(() => {
        if (!cancelled)
          setState({ tracks: [], loading: false, error: "Could not load tracks." });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}