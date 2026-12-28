import { createRoot } from "react-dom/client";
import { useLayoutEffect, useState, useRef } from "react";
import { ArrowDown, ArrowUpRight, ArrowUp, MapPin } from "lucide-react";
import { CV, Social } from "./Links";
import { person } from "./data";
import { Projects } from "./Projects";
import { About, Skills, Contact } from "./Profile";
import { animate } from "./motion";
import "./style.css";
import "./cinema.css";

const links = ["Home", "Projects", "About", "Skills", "Contact"];
function Logo() {
  return (
    <a className="logo" href="#profile" aria-label="Aymane Chokri home">
      <img src="/ac.svg" width="60" height="36" alt="" />
    </a>
  );
}
function Nav() {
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
    <section id="profile">
      <div className="atmosphere">
        <div className="orbitTrack">
          <div className="orbit" />
        </div>
        <div className="dust">
          {Array.from({ length: 54 }, (_, i) => (
            <b
              key={i}
              style={{
                left: ((i * 37.77) % 100) + "%",
                top: ((i * i * 5.457) % 100) + "%",
                opacity: (i % 6) * 0.12,
              }}
            />
          ))}
        </div>
      </div>
      <div data-stage="hero">
        <div className="fallback" />
      </div>
      <div className="identity">
        <div className="eyebrow aux">
          <i /> AYMANE V4 <span>/</span> PORTFOLIO
        </div>
        <h1 aria-label="Aymane Chokri">
          <span>
            <b>AYMANE</b>
          </span>
          <span>
            <b>
              CHOKRI<em>.</em>
            </b>
          </span>
        </h1>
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
      <div className="readout aux">
        <span>AC–04</span> <i /> SYSTEM ONLINE
      </div>
      <div className="heroFoot aux">
        <Social />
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
  const [still, setStill] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useLayoutEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setStill(media.matches);
    media.addEventListener("change", change);
    const destroy = animate(still);
    return () => {
      destroy();
      media.removeEventListener("change", change);
    };
  }, [still]);
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Nav />
      <canvas key={String(still)} id="scene" aria-hidden="true" />
      <div className="boot">
        <div>System initializing</div>
        <span className="ignition" aria-hidden="true">
          <i />
          <i />
        </span>
        <button>
          Skip intro <ArrowUpRight />
        </button>
      </div>
      <main id="main">
        <Hero />
        <Projects />
        <About />
        <Skills still={still} />
        <Contact />
      </main>
      <footer>
        <Logo />
        <span>
          © {new Date().getFullYear()} {person.name}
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
