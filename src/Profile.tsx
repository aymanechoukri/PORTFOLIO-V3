import { useState, useRef, useEffect, type SubmitEvent } from "react";
import {
  ArrowUpRight,
  Copy,
  LoaderCircle,
  CircleAlert,
  CircleCheck,
} from "lucide-react";
import {
  SiReact,
  SiJavascript,
  SiTypescript,
  SiTailwindcss,
  SiMongodb,
  SiLaravel,
  SiNodedotjs,
  SiFigma,
  SiGit,
  SiMysql,
  SiPhp,
  SiHtml5,
} from "react-icons/si";
import { person } from "./data";
import { fieldErrors } from "./validation";
import { CV, Social } from "./Links";

export function About() {
  return (
    <section className="wrap split" id="about" data-stop="15">
      <div
        className="portrait"
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty(
            "--spot",
            e.clientX - b.left + "px " + (e.clientY - b.top) + "px",
          );
        }}
      >
        <img
          src="/img-about.webp"
          alt="Aymane Chokri wearing a white shirt"
          width="1199"
          height="1312"
          loading="lazy"
        />
      </div>
      <div>
        <div className="eyebrow">03 / Personal quarters</div>
        <h2>
          Behind
          <br />
          the code<em>.</em>
        </h2>
        <div className="bio">
          <p>
            I’m Aymane Chokri, a full-stack developer based in Safi, Morocco. I
            like turning ideas into interfaces that feel natural to use.
          </p>
          <p>
            At YouCode, I learn by building. My projects have taken me from
            responsive layouts to designing APIs, working with databases and
            connecting the pieces in React.
          </p>
          <dl>
            <dt>2026 – Present</dt>
            <dd>Full-Stack Development · YouCode – UM6P</dd>
            <dt>2023 – 2024</dt>
            <dd>Physical Sciences Baccalaureate · Lycée Salah Din Ayoube</dd>
            <dt>freeCodeCamp</dt>
            <dd>Responsive Web Design · JavaScript</dd>
          </dl>
        </div>
      </div>
    </section>
  );
}
const groups = [
  [
    "Frontend Development",
    "HTML5, CSS3, JavaScript, TypeScript, React, React Router, Next.js, Tailwind CSS, Vite",
  ],
  ["Backend Development", "Node.js, Express.js, REST APIs, JWT, PHP, Laravel"],
  ["Databases", "MongoDB, Mongoose, MySQL, SQL"],
  ["Tools and Workflow", "Git, GitHub, Figma, Jira, VS Code"],
];
const icons = {
  React: SiReact,
  JavaScript: SiJavascript,
  TypeScript: SiTypescript,
  Tailwind: SiTailwindcss,
  MongoDB: SiMongodb,
  Laravel: SiLaravel,
  "Node.js": SiNodedotjs,
  Figma: SiFigma,
  Git: SiGit,
  MySQL: SiMysql,
  PHP: SiPhp,
  HTML: SiHtml5,
};
export function Skills({ still }: { still: boolean }) {
  const globe = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = globe.current!,
      children = [...node.querySelectorAll("span")];
    let a = 0,
      drag = false,
      start = 0,
      id = 0,
      prev = 0;
    const render = (time: number) => {
      if (!drag && !still)
        a +=
          Math.min(time - prev, 50) *
          (node.matches(":hover") ? 0.00003 : 0.00018);
      prev = time;
      const r = node.clientWidth * 0.385;
      children.forEach((c, i) => {
        const latitude = ((i + 0.5) * 2) / children.length - 1;
        const radius = Math.sqrt(1 - latitude ** 2),
          angle = a + i * 2.4,
          z = radius * Math.cos(angle);
        c.style.transform =
          "translate(-50%,-50%) translate3d(" +
          r * radius * Math.sin(angle) +
          "px," +
          r * latitude +
          "px," +
          r * z +
          "px)";
        c.style.opacity = String(0.7 + 0.3 * z);
        c.style.zIndex = String(Math.round(100 + z * 100));
      });
      if (!still) id = requestAnimationFrame(render);
    };
    const move = (e: PointerEvent) => {
      if (drag) {
        a += (e.clientX - start) * 0.012;
        start = e.clientX;
        if (still) render(0);
      }
    };
    node.onpointerdown = (e) => {
      const selected = (e.target as Element).closest("span");
      children.forEach((icon) =>
        icon.classList.toggle("tapped", icon === selected),
      );
      start = e.clientX;
      drag = true;
      node.setPointerCapture(e.pointerId);
    };
    node.onlostpointercapture = () => (drag = false);
    node.onpointermove = move;
    node.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        a += e.key === "ArrowLeft" ? -0.3 : 0.3;
        if (still) render(0);
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(id);
      if (entry.isIntersecting) render(performance.now());
    });
    io.observe(node);
    return () => {
      io.disconnect();
      cancelAnimationFrame(id);
      node.onpointerdown =
        node.onlostpointercapture =
        node.onpointermove =
        node.onkeydown =
          null;
    };
  }, [still]);
  return (
    <section className="wrap split" id="skills" data-stop="19">
      <div>
        <div className="eyebrow">04 / Technology lab</div>
        <h2>
          My tech
          <br />
          stack<em>.</em>
        </h2>
        <div className="groups">
          {groups.map(([title, items]) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{items}</p>
            </div>
          ))}
        </div>
      </div>
      <div
        ref={globe}
        className="globe"
        tabIndex={0}
        role="group"
        aria-label="Technology globe. Drag or use left and right arrow keys to rotate."
      >
        <i />
        {Object.entries(icons).map(([name, Icon]) => (
          <span key={name} aria-hidden="true">
            <Icon />
            <b>{name}</b>
          </span>
        ))}
      </div>
    </section>
  );
}
export function Contact() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const busy = status === "sending";
  const [errors, setErrors] = useState<Partial<ReturnType<typeof fieldErrors>>>(
      {},
    ),
    [feedback, say] = useState(""),
    [copied, copy] = useState("");
  async function send(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      data = new FormData(form);
    if (busy) return;
    const issues = fieldErrors(
      String(data.get("fullName")),
      String(data.get("email")),
      String(data.get("message")),
    );
    setErrors(issues);
    const invalid = Object.keys(issues).find(
      (key) => issues[key as keyof typeof issues],
    );
    if (invalid) {
      (form.elements.namedItem(invalid) as HTMLElement)?.focus();
      return;
    }
    setStatus("sending");
    say("");
    try {
      const res = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: data,
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw Error();
      form.reset();
      setStatus("sent");
      say("Thanks! Your message has been sent.");
    } catch {
      setStatus("error");
      say("Unable to send. Please try again or email me directly.");
    }
  }
  return (
    <section className="wrap" id="contact" data-stop="24">
      <div className="eyebrow">05 / Communications</div>
      <h2>
        Let’s build
        <br />
        something great<em>.</em>
      </h2>
      <p>Have a project in mind or an opportunity to share? Let’s talk.</p>
      <div className="split">
        <div>
          <div className="companion">
            <div className="fallback" />
          </div>
          <div className="email">
            <a href={"mailto:" + person.email}>{person.email}</a>
            <button
              aria-label="Copy email"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(person.email);
                  copy("Copied");
                } catch {
                  copy("Select the address to copy it manually.");
                }
              }}
            >
              <Copy />
            </button>
          </div>
          <small role="status">{copied}</small>
          <a href={"tel:" + person.phone}>+212 714 063 566</a>
          <div className="actions">
            <Social />
            <CV />
          </div>
        </div>
        <form
          action={person.form}
          method="post"
          noValidate
          onSubmit={send}
          aria-busy={busy}
        >
          {(
            [
              { name: "fullName", label: "Your name" },
              { name: "email", label: "Email address" },
              { name: "message", label: "Message" },
            ] as const
          ).map(({ name, label }) => {
            const props = {
              name,
              required: true,
              readOnly: busy,
              placeholder: " ",
              id: "contact-" + name,
              "aria-invalid": Boolean(errors[name]),
              "aria-describedby": errors[name] ? name + "-error" : undefined,
              onChange: () => {
                if (errors[name])
                  setErrors((current) => ({ ...current, [name]: "" }));
                if (feedback) {
                  say("");
                  setStatus("idle");
                }
              },
            };
            return (
              <div className="field" key={name}>
                <div className="control">
                  {name === "message" ? (
                    <textarea
                      {...props}
                      minLength={10}
                      maxLength={1000}
                      rows={5}
                    />
                  ) : (
                    <input
                      {...props}
                      type={name === "email" ? "email" : "text"}
                      autoComplete={name === "email" ? "email" : "name"}
                      maxLength={name === "email" ? 254 : 100}
                    />
                  )}
                  <label htmlFor={props.id}>{label}</label>
                  <i aria-hidden="true" />
                </div>
                {errors[name] && (
                  <div id={name + "-error"} className="error" role="alert">
                    {errors[name]}
                  </div>
                )}
              </div>
            );
          })}
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? (
              <>
                <LoaderCircle className="spinner" /> Sending...
              </>
            ) : (
              <>
                Send Message <ArrowUpRight />
              </>
            )}
          </button>
          <p role="status" data-state={status}>
            {feedback && (
              <>
                {status === "sent" ? <CircleCheck /> : <CircleAlert />}
                {feedback}
              </>
            )}
          </p>
        </form>
      </div>
    </section>
  );
}
