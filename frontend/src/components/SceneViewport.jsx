import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import SceneBoundary from "../three/SceneBoundary";
import SceneToolbar from "./SceneToolbar";
import FlatCover from "./FlatCover";
import { Loading } from "./States";
import { isWebGLAvailable } from "../three/webgl";
import AudioMeter from "./AudioMeter";

// Lazy: three.js only downloads when a Track page opens
const TurntableScene = lazy(() => import("../three/TurntableScene"));

export default function SceneViewport({ track }) {
  const wrapRef = useRef(null);
  const [visible, setVisible] = useState(true);
  const webgl = useMemo(() => isWebGLAvailable(), []);

  // Stop rendering while the box is scrolled out of view.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={wrapRef}
      className="relative aspect-[4/3] max-h-[58vh] w-full overflow-hidden rounded-2xl border border-edge bg-void shadow-[0_0_32px_rgba(0,0,0,0.6)] md:aspect-video"
    >
      {webgl ? (
        <SceneBoundary
          resetKey={track.id}
          fallback={<FlatCover track={track} note="3D view unavailable" />}
        >
          <Suspense
            fallback={
              <div className="grid h-full place-items-center">
                <Loading label="Loading 3D scene" />
              </div>
            }
          >
            <TurntableScene track={track} active={visible} />
          </Suspense>
          <SceneToolbar />
          <AudioMeter />
          <p className="pointer-events-none absolute bottom-2 left-3 text-xs text-mute">
            Drag to orbit · scroll to zoom
          </p>
        </SceneBoundary>
      ) : (
        <FlatCover track={track} note="Your browser doesn't support WebGL, showing cover art instead" />
      )}
    </div>
  );
}