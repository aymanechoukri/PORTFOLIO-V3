import { Title } from "./Title";
import { useState, useRef } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { projects } from "./data";
import { FiGithub } from "react-icons/fi";

function Archive() {
  const [search, query] = useState(""),
    [filter, set] = useState("All");
  const matches = projects.filter(
    (p) =>
      (filter === "All" || p.category.startsWith(filter.replace(" ", "-"))) &&
      [p.title, p.label, ...p.technologies]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <div className="archive" id="archive" data-stop="12">
      <Title as="h3" lines={["All projects"]} />
      <div className="filters">
        <label>
          <Search />
          <input
            type="search"
            aria-label="Search projects"
            placeholder="Search projects"
            value={search}
            onChange={(e) => query(e.target.value)}
          />
        </label>
        <div>
          {["All", "Frontend", "Backend", "Full Stack"].map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => set(f)}>
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className="grid" aria-live="polite">
        {matches.length ? (
          matches.map((p) => (
            <a className="preview" key={p.id} href={p.link}>
              <div>
                <img
                  loading="lazy"
                  width="1672"
                  height="941"
                  src={p.image}
                  alt={p.alt + " project overview"}
                />
              </div>
              <h4>
                {p.title} <ArrowUpRight />
              </h4>
              <small>{p.category}</small>
            </a>
          ))
        ) : (
          <p>No matching projects. Try a different search or category.</p>
        )}
      </div>
    </div>
  );
}
export function Projects() {
  const [preview, show] = useState(projects[0]);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <section
      id="projects"
      aria-label="Projects command center"
      className="wrap"
    >
      <div className="showcase">
        <div>
          {projects.map((p, i) => (
            <article
              key={p.id}
              className="entry"
              data-project={p.id}
              data-stop={7 + i * 2}
            >
              <div className="projectCopy">
                {!i && <h2 className="sr-only">Selected work</h2>}
                <img
                  className="mobileScreen"
                  src={p.screen ?? p.image}
                  alt={p.alt + " interface"}
                  loading="lazy"
                  width="1440"
                  height={p.screen ? 900 : 810}
                />
                <div className="emitter">
                  <button
                    type="button"
                    className="orb"
                    aria-label={`Pulse ${p.title} hologram`}
                  />
                  <div>
                    <div className="eyebrow">02 / Command center</div>
                    <div className="eyebrow">
                      0{i + 1} <span>/</span> {p.category}
                    </div>
                  </div>
                </div>
                <Title
                  as="h3"
                  label={p.title}
                  lines={
                    p.title === "DevScope"
                      ? ["Dev", "Scope"]
                      : p.title.split(" ")
                  }
                />
                <p>{p.description}</p>
                <ul>
                  {p.technologies.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <div className="actions">
                  <a className="btn secondary" href={p.link}>
                    <FiGithub /> GitHub
                  </a>
                  {p.demo && (
                    <a className="btn primary" href={p.demo}>
                      Live Demo <ArrowUpRight />
                    </a>
                  )}
                </div>
                <a className="archiveLink" href="#archive">
                  Search all projects <ArrowUpRight />
                </a>
              </div>
              <button
                className="screenLink preview"
                onClick={() => {
                  show(p);
                  dialog.current?.showModal();
                }}
                aria-label={"Expand view of " + p.title}
              >
                <img
                  className="plainScreen"
                  src={p.screen ?? p.image}
                  alt=""
                  loading="lazy"
                />
                <span>
                  Expand view <ArrowUpRight />
                </span>
              </button>
            </article>
          ))}
        </div>
      </div>
      <Archive />
      <dialog
        className="projectDialog"
        data-lenis-prevent
        ref={dialog}
        aria-label={preview.title}
      >
        <button autoFocus onClick={() => dialog.current?.close()}>
          Close preview &times;
        </button>
        <img
          src={preview.screen ?? preview.image}
          alt={preview.title + " preview"}
        />
        <a href={preview.link}>
          View on GitHub <ArrowUpRight />
        </a>
      </dialog>
    </section>
  );
}
