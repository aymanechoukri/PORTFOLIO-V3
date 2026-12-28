import { FiGithub, FiLinkedin } from "react-icons/fi";
import { Download, Mail } from "lucide-react";
import { person } from "./data";
export function CV() {
  return (
    <a
      className="btn secondary"
      href={person.cv}
      download="Aymane_Chokri_CV.pdf"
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
