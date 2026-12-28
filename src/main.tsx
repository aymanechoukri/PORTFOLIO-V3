import { person } from "./data";
import { Title } from "./Title";
import { Visitors } from "./Visitors";
import { createRoot } from "react-dom/client";
import { useLayoutEffect, useState, useRef, lazy, Suspense } from "react";
import { ArrowDown, ArrowUpRight, ArrowUp, MapPin } from "lucide-react";
import { CV, Social } from "./Links";

import { Projects } from "./Projects";
import { About, Skills, Contact } from "./Profile";
import { animate } from "./motion";
import "./style.css";
import "./cinema.css";
import "./voyage.css";
import "./titles.css";

import "./guide.css";
const Guide = lazy(() => import("./Guide"));
const [firstName, lastName] = person.name.split(" ");
const links = ["Home", "Projects", "About", "Skills", "Contact"];
function Logo() {
  return (
    <a className="logo" href="#profile" aria-label="Aymane Chokri home">
      <img src="/ac.svg" width="60" height="36" alt="" />
    </a>
  );
}
function Nav({ simple, toggle }: { simple: boolean; toggle: () => void }) {
  const menu = useRef<HTMLDialogElement>(null);
  const items = links.map((s, i) => (
    <a
      key={s}
      style={{ animationDelay: i * 0.06 + "s" }}
      onClick={() => menu.current?.close()}
      href={"#" + (i ? s.toLowerCase() : "profile")}
    >
      {s}
    </a>
  ));
  return (
    <>
      <header>
        <Logo />
        <nav aria-label="Main">{items}</nav>
        <button
          className="mode inline-flex items-center gap-2"
          aria-pressed={simple}
          onClick={toggle}
          title="Toggle cinematic flight"
        >
          <i />
          {simple ? "Explore in 3D" : "Simple view"}
        </button>
        <CV />
        <button
          className="hamb"
          aria-label="Open navigation"
          aria-haspopup="dialog"
          onClick={() => menu.current?.showModal()}
        >
          <i />
          <i />
        </button>
        <div id="progress" />
      </header>
      <dialog data-lenis-prevent ref={menu} aria-label="Navigation">
        <button
          className="hamb"
          aria-label="Close navigation"
          onClick={() => menu.current?.close()}
        >
          <i />
          <i />
        </button>
        <nav
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) menu.current?.close();
          }}
        >
          {items}
          <CV />
        </nav>
      </dialog>
    </>
  );
}
function Hero() {
  return (
    <section id="profile" data-stop="0">
      <div className="identity">
        <div className="eyebrow aux">
          <i /> BEYOND EARTH <span>/</span> 01
        </div>
        <Title as="h1" lines={["Aymane", "Chokri"]} />
        <div className="role">Full-Stack Developer</div>
        <div className="aux">
          <p>
            I build modern web applications that combine thoughtful design,
            powerful functionality and seamless user experiences.
          </p>
          <div className="actions">
            <a className="btn primary" href="#projects">
              View My Work <ArrowUpRight />
            </a>
            <CV />
          </div>
        </div>
      </div>
      <div className="shipTag aux">
        <b />
        AC-01 <span>/</span> ODYSSEY
      </div>
      <div className="heroFoot aux">
        <div className="visitorRow">
          <Social />
          <Visitors />
        </div>
        <a href="#projects" className="scroll">
          <ArrowDown /> Scroll to explore
        </a>
        <span>
          <MapPin /> Based in Morocco
        </span>
      </div>
    </section>
  );
}
function App() {
  const flight = useRef({ step: 0, age: 0 });
  const greeted = useRef(new Set<string>());
  const [still, setStill] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [preference, setPreference] = useState<boolean | null>(() => {
    try {
      const saved = localStorage.getItem("flight");
      return still || saved === null ? null : saved === "simple";
    } catch {
      return null;
    }
  });
  const [sceneReady, setSceneReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const simple = failed || (preference ?? still);
  const toggle = () => {
    const next = !simple;
    const anchor =
      document.querySelector("header [aria-current]")?.getAttribute("href") ??
      "#profile";
    setFailed(false);
    setPreference(next);
    try {
      localStorage.setItem("flight", next ? "simple" : "cinema");
    } catch {}
    requestAnimationFrame(() =>
      document.querySelector(anchor)?.scrollIntoView(),
    );
  };
  useLayoutEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      setStill(media.matches);
      setPreference(null);
    };
    media.addEventListener("change", change);
    setSceneReady(false);
    const destroy = animate(
      simple,
      still,
      flight.current,
      () => setSceneReady(true),
      () => setFailed(true),
    );
    return () => {
      destroy();
      media.removeEventListener("change", change);
    };
  }, [still, simple]);
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Nav simple={simple} toggle={toggle} />
      {failed && (
        <p className="flightError" role="status">
          3D unavailable. Showing simple view.
        </p>
      )}
      {!simple && <canvas key={String(still)} id="scene" aria-hidden="true" />}
      {sceneReady && !simple && !still && (
        <Suspense fallback={null}>
          <Guide flight={flight.current} greeted={greeted.current} />
        </Suspense>
      )}
      <main id="main">
        <Hero />
        <Projects />
        <About />
        <Skills still={simple || still} />
        <Contact />
      </main>
      <footer>
        <Logo />
        <span>
          © {new Date().getFullYear()}{" "}
          <b>
            {firstName} <span>{lastName}</span>
          </b>
        </span>
        <Social />
        <a href="#profile">
          Back to top <ArrowUp />
        </a>
      </footer>
      <div id="cursor" aria-hidden="true" />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
