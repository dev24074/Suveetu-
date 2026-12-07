import { lazy, Suspense } from "react";

import useHeroMode from "../hooks/useHeroMode";
import SceneBoundary from "./three/SceneBoundary";

// three.js and react-three-fiber live in their own chunk and are only
// fetched when the 3D hero will actually be shown.
const HeroScene = lazy(() => import("./three/HeroScene"));

// Full-screen 3D screening room when the device and preferences allow it.
// Otherwise (phones, reduced motion, no WebGL, data saver, still loading
// or no videos yet) it renders the supplied CSS-3D fallback.
export default function HeroStage({ videos, loading, fallback, progress }) {
  const mode = useHeroMode();
  const frames = videos.filter((v) => v?.youtube_video_id && v?.video_url).slice(0, 9);

  if (loading || mode !== "webgl" || frames.length === 0) return fallback;

  return (
    <SceneBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <HeroScene frames={frames} progress={progress} />
      </Suspense>
    </SceneBoundary>
  );
}
