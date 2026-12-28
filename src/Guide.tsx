import { useEffect, useState, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { projector } from "./three/companion";
import { flareTexture } from "./three/universe";
import { studio } from "./three/studio";

const messages: Record<string, string> = {
  "#profile": "Welcome aboard. Ready to explore?",
  "#projects": "Accessing project database.",
  "#about": "Discover the developer behind this mission.",
  "#skills": "Technology systems online.",
  "#contact": "Communication channel established.",
};
type Flight = { step: number };

function Instruments({ flight }: { flight: Flight }) {
  const scene = useThree((s) => s.scene),
    invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let frame = 0,
      last = 0,
      disposed = false;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      invalidate();
    });
    observer.observe(document.querySelector(".showcase")!);
    function update(now: number) {
      if (
        visible &&
        !document.hidden &&
        now - last >= (innerWidth <= 800 ? 32 : 15)
      ) {
        last = now;
        invalidate();
      }
      frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
    studio()
      .then((env) => {
        if (disposed) env.dispose();
        else scene.environment = env;
      })
      .catch(() => {});
    return () => {
      observer.disconnect();
      disposed = true;
      cancelAnimationFrame(frame);
      scene.environment?.dispose();
    };
  }, [scene, invalidate]);
  const rig = useMemo(() => {
    const compact = innerWidth <= 800,
      flare = flareTexture();
    const beam = projector(flare, compact);
    const orbs = Array.from(document.querySelectorAll<HTMLElement>(".orb"));
    return {
      flare,
      beam,
      orbs,
      step: flight.step,
      boost: 0,
      pulse: 0,
    };
  }, [flight]);
  const { beam, orbs } = rig;
  useEffect(() => {
    const events = new AbortController();
    const options = { signal: events.signal };
    orbs.forEach((orb) =>
      orb.addEventListener(
        "click",
        () => {
          rig.pulse = 1;
        },
        options,
      ),
    );
    return () => {
      events.abort();
      rig.flare.dispose();
      beam.root.traverse((o) => {
        if (
          o instanceof T.Mesh ||
          o instanceof T.Sprite ||
          o instanceof T.Points
        ) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    };
  }, [rig]);
  useFrame(({ size, clock }, delta) => {
    const t = clock.elapsedTime,
      dt = Math.min(0.08, delta);
    const smooth = (a: number, b: number, rate = 5) =>
      T.MathUtils.damp(a, b, rate, dt);
    rig.step = smooth(rig.step, flight.step, 3);
    beam.root.visible = false;
    for (const [i, orb] of orbs.entries()) {
      const r = orb.getBoundingClientRect(),
        cy = r.top + r.height / 2;
      if (cy < 64 || cy > size.height + r.height) continue;
      const power = Number(orb.dataset.power ?? 0);
      if (power <= 0) continue;
      beam.root.visible = true;
      beam.root.position.set(
        r.left + r.width / 2 - size.width / 2,
        size.height / 2 - cy,
        0,
      );
      const interactive = orb.matches(":hover,:focus-visible");
      rig.pulse = Math.max(0, rig.pulse - dt * 0.8);
      rig.boost = smooth(
        rig.boost,
        Math.max(rig.pulse, interactive ? 0.52 : 0),
        7,
      );
      beam.root.scale.setScalar(
        r.width * 0.43 * power * T.MathUtils.smoothstep(cy, 64, 110),
      );
      beam.update(t + i * 2 + rig.step * 0.21, power, rig.boost);
      break;
    }
  });
  return <primitive object={beam.root} />;
}

export default function Guide({
  flight,
  greeted,
}: {
  flight: Flight;
  greeted: Set<string>;
}) {
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ready) return;
    let pending = 0,
      hide = 0,
      last = "";
    const header = document.querySelector("header nav")!;
    function read() {
      const hash = header
        .querySelector("a[aria-current]")
        ?.getAttribute("href");
      if (
        !hash ||
        hash === last ||
        !document.documentElement.classList.contains("live")
      )
        return;
      last = hash;
      clearTimeout(pending);
      clearTimeout(hide);
      setMessage("");
      if (greeted.has(hash)) return;
      pending = window.setTimeout(() => {
        greeted.add(hash);
        setMessage(messages[hash]);
        hide = window.setTimeout(() => setMessage(""), 3800);
      }, 350);
    }
    const watch = new MutationObserver(read);
    watch.observe(header, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-current"],
    });
    watch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    read();
    return () => {
      watch.disconnect();
      clearTimeout(pending);
      clearTimeout(hide);
    };
  }, [ready, greeted]);
  return (
    <>
      <div className="guideAnchor">
        <div role="status" aria-atomic="true" className="guideMessage">
          {message && (
            <div
              key={message}
              data-portrait={message === messages["#about"] || undefined}
            >
              <strong>AC-01</strong>
              <span>{message}</span>
            </div>
          )}
        </div>
      </div>
      <div className="instruments" aria-hidden="true">
        <Canvas
          orthographic
          camera={{ position: [0, 0, 500], near: 0.1, far: 1000 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true }}
          frameloop="demand"
          onCreated={() => setReady(true)}
        >
          <hemisphereLight intensity={1.1} />
          <directionalLight position={[-3, 6, 4]} intensity={3.2} />
          <directionalLight
            position={[3, -2, 1]}
            color="#ff3636"
            intensity={2.4}
          />
          <Instruments flight={flight} />
        </Canvas>
      </div>
    </>
  );
}
