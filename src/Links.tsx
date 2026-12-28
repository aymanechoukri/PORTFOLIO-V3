import { useSyncExternalStore } from "react";
import { FiGithub, FiLinkedin } from "react-icons/fi";
import { Download, Mail } from "lucide-react";
import { person } from "./data";
function subscribe(notify: () => void) {
  window.addEventListener("visitor-ready", notify);
  return () => window.removeEventListener("visitor-ready", notify);
}
export function CV() {
  const ready = useSyncExternalStore(
    subscribe,
    () => !!document.documentElement.dataset.tracked,
  );
  return (
    <a
      className="btn secondary"
      href={ready ? "/api/visits?cv" : person.cv}
      download="Aymane_Chokri_CV_stage"
    >
      Download CV <Download />
    </a>
  );
}
export function Social() {
  return (
    <div className="social">
      <a href={person.github} aria-label="GitHub">
        <FiGithub />
      </a>
      <a href={person.linkedin} aria-label="LinkedIn">
        <FiLinkedin />
      </a>
      <a href={"mailto:" + person.email} aria-label="Email">
        <Mail />
      </a>
    </div>
  );
}
