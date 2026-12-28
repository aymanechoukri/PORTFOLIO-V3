import { useState, useEffect } from "react";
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
    <div className="archive">
      <h3>All Projects</h3>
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
  const [index, set] = useState(0);
  useEffect(() => {
    const nodes = [...document.querySelectorAll(".entry")];
    const update = () => {
      const i = nodes.findIndex(
        (node) => node.getBoundingClientRect().bottom > innerHeight * 0.5,
      );
      set(i < 0 ? nodes.length - 1 : i);
    };
    update();
    window.addEventListener("scroll", update);
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <section id="projects" className="wrap">
      <div className="eyebrow">03 / Projects</div>
      <h2>
        Selected
        <br />
        Work<em>.</em>
      </h2>
      <p>A selection of projects I’ve designed and developed.</p>
      <div className="showcase">
        <div>
          {projects.map((p, i) => (
            <article key={p.id} className="entry">
              <img
                className="mobileScreen"
                src={p.screen ?? p.image}
                alt={p.alt + " interface"}
                loading="lazy"
                width="1440"
                height="900"
              />
              <div className="eyebrow">
                0{i + 1} <span>/</span> {p.category}
              </div>
              <h3>{p.title}</h3>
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
            </article>
          ))}
        </div>
        <div className="sticky">
          <div
            className="haze"
            style={{ backgroundColor: projects[index].color }}
          />
          <div data-stage="work" data-index={index}>
            <img
              src={projects[index].screen ?? projects[index].image}
              loading="lazy"
              alt=""
            />
          </div>
          <div className="counter">
            0{index + 1}
            <i
              style={{
                backgroundSize:
                  ((index + 1) / projects.length) * 100 + "% 100%",
              }}
            />
            0{projects.length}
          </div>
        </div>
      </div>
      <Archive />
    </section>
  );
}
