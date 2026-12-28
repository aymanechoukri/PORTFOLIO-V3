import { mountScene } from "./three/scene";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
gsap.registerPlugin(ScrollTrigger);
const el = (selector: string) => document.querySelector<HTMLElement>(selector)!;

export function animate(
  simple: boolean,
  reduced: boolean,
  clock: { step: number; age: number },
  onReady: () => void,
  onFailure: () => void,
) {
  const root = document.documentElement;
  root.classList.toggle("simple", simple);
  const signal = new AbortController(),
    options = { signal: signal.signal };
  const lenis =
    simple || reduced
      ? undefined
      : new Lenis({ autoRaf: true, anchors: true, lerp: 0.13 });
  clock.age = reduced ? 1 : 0;
  const stations = Array.from(
    document.querySelectorAll<HTMLElement>("[data-stop]"),
  );
  const header = el("header"),
    progress = el("#progress");
  const anchors = Array.from(
    document.querySelectorAll<HTMLAnchorElement>("header nav a"),
  );
  let path: { top: number; step: number }[] = [];
  function measure() {
    path = stations.map((node) => ({
      top: node.getBoundingClientRect().top + scrollY,
      step: Number(node.dataset.stop),
    }));
    sync();
  }
  function sync() {
    const y = scrollY;
    let k = path.findIndex((p) => p.top > y);
    if (k === 0) k = 1;
    else if (k < 0) k = path.length - 1;
    const a = path[k - 1],
      b = path[k];
    if (!a || !b) return;
    // Leave room to read before the next flight. Both directions use exactly the same curve.
    const hold = Math.min(innerHeight * 0.14, (b.top - a.top) * 0.18);
    const p = gsap.utils.clamp(
      0,
      1,
      (y - a.top - hold) / (b.top - a.top - hold * 1.5),
    );
    clock.step = a.step + (b.step - a.step) * p * p * (3 - 2 * p);
    header.classList.toggle("raised", y > 40);
    progress.style.transform =
      "scaleX(" + y / Math.max(1, root.scrollHeight - innerHeight) + ")";
    const current = anchors
      .filter(
        (link) =>
          el(link.hash).getBoundingClientRect().top <= innerHeight * 0.42,
      )
      .pop();
    anchors.forEach((link) => {
      if (link === current) {
        if (!link.hasAttribute("aria-current"))
          link.setAttribute("aria-current", "location");
      } else link.removeAttribute("aria-current");
    });
  }
  const layout = new ResizeObserver(measure);
  layout.observe(el("main"));
  stations.forEach((s) => layout.observe(s));
  measure();
  window.addEventListener("resize", measure, options);
  window.addEventListener("scroll", sync, options);
  const hash = location.hash.slice(1);
  if (hash) document.getElementById(hash)?.scrollIntoView();
  const dispose = simple
    ? undefined
    : mountScene(el("#scene") as HTMLCanvasElement, clock, onFailure, onReady);
  const ctx = gsap.context(() => {
    if (simple || reduced) return;
    ScrollTrigger.create({
      trigger: "main",
      start: "top top",
      end: "bottom bottom",
      onRefresh: measure,
      onUpdate: sync,
    });
    if (!hash && !scrollY) {
      gsap.from("h1 .glyph", {
        rotationX: -48,
        transformOrigin: "50% 100%",
        yPercent: 103,
        stagger: 0.047,
        duration: 1.05,
        ease: "power4.out",
      });
      // A single reflected pulse follows the first pass of the ship.
      document.querySelectorAll("h1 .word").forEach((line, row) => {
        gsap.to(line.children, {
          backgroundPosition: "0% 50%, 0% 0%",
          duration: 0.45,
          delay: 1.05 + row * 0.08,
          stagger: 0.15,
          ease: "none",
        });
      });
      gsap.from("header nav a,header .mode,header .btn", {
        clipPath: "inset(0 0 100% 0)",
        duration: 0.55,
        stagger: 0.045,
        ease: "power2.out",
        clearProps: "clipPath",
      });
      gsap.from(".role,.identity .aux,.shipTag", {
        opacity: 0,
        stagger: 0.085,
        duration: 0.68,
        delay: 0.24,
      });
    }
    gsap.utils
      .toArray<HTMLElement>(".title:not(.entry .title)")
      .forEach((title) => {
        const hero = title.matches("h1");
        if (!hero) {
          gsap.from(title.querySelectorAll(".glyph"), {
            yPercent: 112,
            rotationX: -55,
            transformOrigin: "50% 100%",
            stagger: 0.036,
            duration: 0.78,
            ease: "power2.out",
            scrollTrigger: {
              trigger: title,
              start: "top 98%",
              end: "top 63%",
              scrub: true,
            },
          });
        }
        title.querySelectorAll(".word").forEach((line, i) => {
          gsap.to(line, {
            xPercent: i ? 2 : -1,
            rotationY: i ? -9 : 7,
            ease: "none",
            scrollTrigger: {
              trigger: hero ? "#profile" : title,
              start: hero ? "top top" : "top 20%",
              end: hero ? "bottom 42%" : "bottom top",
              scrub: true,
            },
          });
        });
      });
    gsap.utils.toArray<HTMLElement>(".projectCopy").forEach((copy) => {
      const orb = copy.querySelector<HTMLElement>(".orb")!;
      // The 3D emitter and its HTML projection share one reversible playhead.
      gsap
        .timeline({
          defaults: { ease: "power2.out" },
          scrollTrigger: {
            trigger: orb,
            start: "center 97%",
            end: "center 50%",
            scrub: true,
          },
        })
        .fromTo(
          orb,
          { attr: { "data-power": 0 } },
          { attr: { "data-power": 1 }, duration: 0.4 },
          0,
        )
        .from(
          copy.querySelector(".emitter")!,
          { "--reach": 0, duration: 0.35 },
          0.08,
        )
        .from(
          copy.querySelector(".title")!,
          {
            scale: 0.28,
            transformOrigin: "2rem -2rem",
            opacity: 0,
            duration: 0.43,
          },
          0.13,
        )
        .from(
          copy.querySelectorAll(".glyph"),
          { yPercent: 110, rotationX: -46, stagger: 0.012, duration: 0.31 },
          0.16,
        )
        .from(
          copy.querySelector("p")!,
          { clipPath: "inset(0 0 100% 0)", y: -8, duration: 0.32 },
          0.36,
        )
        .from(
          copy.querySelectorAll("li"),
          { opacity: 0, y: -8, stagger: 0.033, duration: 0.23 },
          0.5,
        )
        .from(
          copy.querySelectorAll(".actions,.archiveLink"),
          { opacity: 0, y: 9, stagger: 0.04, duration: 0.2 },
          0.72,
        );
    });
    gsap.utils
      .toArray<HTMLElement>(
        ".groups h3,.archive .filters,footer>*,#contact>p,.bio dt",
      )
      .forEach((item) => {
        gsap.from(item, {
          clipPath: "inset(0 100% 0 0)",
          duration: 0.68,
          ease: "power3.out",
          clearProps: "clipPath",
          scrollTrigger: { trigger: item, start: "top 100%", once: true },
        });
      });
    gsap.to(clock, { age: 1, duration: 4.8, ease: "none" });
    gsap.to(".identity,.heroFoot,.shipTag", {
      opacity: 0,
      yPercent: -14,
      ease: "none",
      scrollTrigger: {
        trigger: "#profile",
        start: "top top",
        end: "bottom 42%",
        scrub: true,
      },
    });
    gsap.utils
      .toArray<HTMLElement>(".bio,.groups,#contact form")
      .forEach((node) => {
        gsap.from(node, {
          clipPath: "inset(0 0 100% 0)",
          duration: 0.82,
          ease: "power3.out",
          clearProps: "clipPath",
          scrollTrigger: { trigger: node, start: "top 98%", once: true },
        });
      });

    if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    const cursor = el("#cursor");
    const cx = gsap.quickTo(cursor, "x", { duration: 0.32 }),
      cy = gsap.quickTo(cursor, "y", { duration: 0.32 });
    let last: HTMLElement | null = null;
    window.addEventListener(
      "pointermove",
      (e) => {
        const node = e.target as HTMLElement;
        cursor.style.visibility = node.closest("input,textarea")
          ? "hidden"
          : "visible";
        cursor.classList.toggle("over", !!node.closest("a,button"));
        cursor.textContent = node.closest(".preview") ? "VIEW" : "";
        cx(e.clientX);
        cy(e.clientY);
        const magnet = node.closest<HTMLElement>(".btn,header nav a,.social a");
        if (last && last !== magnet)
          gsap.to(last, { x: 0, y: 0, duration: 0.3, overwrite: true });
        if (magnet) {
          const b = magnet.getBoundingClientRect();
          gsap.to(magnet, {
            x: (e.clientX - b.left - b.width / 2) * 0.13,
            y: (e.clientY - b.top - b.height / 2) * 0.17,
            duration: 0.25,
            overwrite: true,
          });
        }
        last = magnet;
      },
      options,
    );
    document.addEventListener(
      "pointerleave",
      () => (cursor.style.visibility = "hidden"),
      options,
    );
  });
  return () => {
    signal.abort();
    layout.disconnect();
    dispose?.();
    lenis?.destroy();
    ctx.revert();
    root.classList.remove("simple");
    el("#cursor").style.visibility = "hidden";
  };
}
