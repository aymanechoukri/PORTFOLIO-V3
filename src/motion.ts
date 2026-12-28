import { mountScene } from "./three/scene";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
gsap.registerPlugin(ScrollTrigger);
const el = (selector: string) => document.querySelector<HTMLElement>(selector)!;
export function animate(still: boolean) {
  const signal = new AbortController(),
    options = { signal: signal.signal };
  const root = document.documentElement;
  const lenis = still
    ? undefined
    : new Lenis({ autoRaf: true, anchors: true, lerp: 0.135 });
  let play = !still && !location.hash && !scrollY;
  try {
    play = play && !sessionStorage.getItem("ac-intro");
    if (play) sessionStorage.setItem("ac-intro", "1");
  } catch {
    play = false;
  }
  const clock = { time: play ? 0 : 4 };
  let dispose: (() => void) | undefined;
  const canvas = el("#scene") as HTMLCanvasElement;
  const stages = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      stages.disconnect();
      if (!signal.signal.aborted) dispose = mountScene(canvas, clock, still);
    },
    { rootMargin: "240px" },
  );
  document
    .querySelectorAll("[data-stage]")
    .forEach((slot) => stages.observe(slot));
  const header = el("header"),
    progress = el("#progress");
  const anchors = [
    ...document.querySelectorAll<HTMLAnchorElement>("header nav a"),
  ];
  let prev = 0;
  function update() {
    header.classList.toggle("down", scrollY > prev && scrollY > 140);
    header.classList.toggle("raised", scrollY > 25);
    progress.style.transform =
      "scaleX(" + scrollY / Math.max(1, root.scrollHeight - innerHeight) + ")";
    prev = scrollY;
    const current = anchors
      .filter(
        (a) => el(a.hash).getBoundingClientRect().top <= innerHeight * 0.42,
      )
      .pop();
    anchors.forEach((a) => {
      if (a === current) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", update, options);
  window.addEventListener("resize", update, options);
  update();
  if (location.hash)
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        target.classList.add("revealed");
      }
    },
    { rootMargin: "0px 0px -3% 0px" },
  );
  const layout = new ResizeObserver(() => {
    if (!still && innerWidth > 800) ScrollTrigger.refresh();
    update();
  });
  layout.observe(el(".archive"));
  const ctx = gsap.context(() => {
    if (play) {
      root.classList.add("opening");
      const finish = () => {
        root.classList.remove("opening");
        clock.time = 4;
      };
      const timeline = gsap.timeline({ onComplete: finish });
      timeline
        .to(clock, { time: 4, duration: 4, ease: "none" }, 0)
        .fromTo(".boot div", { opacity: 0 }, { opacity: 1, duration: 0.42 }, 0)
        .to(".boot div", { autoAlpha: 0, duration: 0.4 }, 1.6)
        .fromTo(
          canvas,
          { opacity: 0 },
          { opacity: 1, clearProps: "opacity", duration: 1.18 },
          0.35,
        )
        .from(".atmosphere", { opacity: 0, duration: 1.55 }, 0.64)
        .from(".fallback", { opacity: 0, duration: 0.65 }, 2.85)
        .from(
          ".orbitTrack",
          {
            x: innerWidth <= 800 ? 0 : -innerWidth * 0.224,
            duration: 1.38,
            ease: "power2.inOut",
          },
          1.88,
        )
        .from(
          "[data-stage=hero]",
          {
            x: innerWidth <= 800 ? 0 : -innerWidth * 0.224,
            duration: 1.38,
            ease: "power2.inOut",
          },
          1.88,
        )
        .from(
          ".identity",
          {
            x: innerWidth <= 800 ? 0 : innerWidth * 0.025,
            duration: 0.84,
            ease: "power3.out",
          },
          3.15,
        )
        .from(
          "h1 b,.role",
          {
            yPercent: 112,
            filter: innerWidth <= 800 ? "none" : "blur(9px)",
            autoAlpha: 0,
            stagger: 0.18,
            duration: 0.61,
            ease: "power3.out",
          },
          2.32,
        )
        .from(
          "header,.aux",
          {
            autoAlpha: 0,
            y: 13,
            stagger: 0.065,
            duration: 0.49,
            clearProps: "transform,opacity,visibility",
          },
          3.21,
        );
      if (innerWidth <= 800) timeline.timeScale(1.15);
      const skip = () => {
        if (timeline.progress() < 1) {
          timeline.progress(1);
          finish();
        }
      };
      el(".boot button").addEventListener("click", skip, options);
      window.addEventListener("scroll", skip, options);
      window.addEventListener(
        "keydown",
        (e) => {
          if (e.key === "Escape" || e.key === "Tab") skip();
        },
        options,
      );
    }
    if (still) return;
    const responsive = gsap.matchMedia();
    responsive.add("(max-width: 800px)", () => {
      const sections = document.querySelectorAll(
        ".wrap h2,.portrait,.globe,#contact .field",
      );
      sections.forEach((node) => {
        node.classList.add("reveal");
        observer.observe(node);
      });
      return () =>
        sections.forEach((node) => {
          observer.unobserve(node);
          node.classList.remove("reveal", "revealed");
        });
    });
    responsive.add("(min-width: 801px)", () => {
      gsap.to(".heroFoot,.readout", {
        filter: "opacity(0)",
        ease: "none",
        scrollTrigger: {
          trigger: "#profile",
          start: "top top",
          end: "25% top",
          scrub: true,
        },
      });
      gsap.to(".identity", {
        yPercent: -15,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: "#profile",
          start: "top top",
          end: "bottom 30%",
          scrub: true,
        },
      });
      gsap.to(".dust", {
        yPercent: 22,
        xPercent: -8,
        ease: "none",
        scrollTrigger: {
          trigger: "#profile",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
      gsap.to(".orbitTrack", {
        scale: 1.38,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: "#profile",
          start: "top top",
          end: "bottom 30%",
          scrub: true,
        },
      });
      gsap.utils.toArray<HTMLElement>(".wrap h2").forEach((heading) => {
        gsap.from(heading, {
          yPercent: 14,
          clipPath: "inset(0 0 100% 0)",
          duration: 1.05,
          ease: "power4.out",
          scrollTrigger: { trigger: heading, start: "top 98%", once: true },
        });
      });
      gsap.from(".portrait", {
        clipPath: "inset(16% 49% 12% 49%)",
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".portrait",
          start: "top 96%",
          end: "top 28%",
          scrub: 0.5,
        },
      });
      gsap.from(".globe", {
        scale: 0.68,
        rotation: -22,
        opacity: 0,
        scrollTrigger: {
          trigger: "#skills",
          start: "top 90%",
          end: "center 65%",
          scrub: 0.5,
        },
      });
      gsap.from("#contact .field, #contact form button", {
        y: 30,
        opacity: 0,
        stagger: 0.08,
        duration: 0.75,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#contact form",
          start: "top 95%",
          once: true,
        },
      });
      gsap.to(".portrait img", {
        yPercent: 9,
        ease: "none",
        scrollTrigger: { trigger: ".portrait", scrub: true },
      });
    });
    gsap.utils
      .toArray<HTMLElement>(".entry,.filters,.bio,.groups")
      .forEach((node) => {
        node.classList.add("reveal");
        observer.observe(node);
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
    stages.disconnect();
    layout.disconnect();
    observer.disconnect();
    document
      .querySelectorAll(".reveal")
      .forEach((n) => n.classList.remove("reveal", "revealed"));
    dispose?.();
    lenis?.destroy();
    ctx.revert();
    root.classList.remove("opening");
    el("#cursor").style.visibility = "hidden";
    document
      .querySelectorAll(".live")
      .forEach((n) => n.classList.remove("live"));
  };
}
