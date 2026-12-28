export const person = {
  name: "Aymane Chokri",
  email: "aymanechokri2000@gmail.com",
  phone: "+212714063566",
  github: "https://github.com/aymanechoukri",
  linkedin: "https://www.linkedin.com/in/aymane-chokri-8750a6321/",
  cv: "/image/Aymane_Chokri_CV (1).pdf.pdf",
  form: import.meta.env.VITE_CONTACT_URL || "https://formspree.io/f/mqpqozgd",
};
export interface Project {
  id: number;
  image: string;
  screen?: string;
  demo?: string;
  color: string;
  alt: string;
  category: "Frontend Project" | "Backend Project" | "Full-Stack Project";
  title: string;
  description: string;
  technologies: string[];
  label: string;
  link: string;
}
export const projects: Project[] = [
  {
    id: 1,
    demo: "https://internship-platform-frontend-five.vercel.app/",
    screen: "/internship.webp",
    image: "/stages.webp",
    color: "#5c0b12",
    alt: "Internship Platform",
    category: "Full-Stack Project",
    title: "Internship Platform",
    description:
      "I built separate dashboards for students and employers. Students can find internships and track applications while companies review candidates in one place.",
    technologies: [
      "React 19",
      "React Router 7",
      "Tailwind CSS 4",
      "Node.js",
      "Express 5",
      "MongoDB",
      "JWT",
    ],
    label: "INTERNSHIP MANAGEMENT",
    link: "https://github.com/aymanechoukri/internship-platform-frontend",
  },

  {
    id: 2,
    demo: "https://clone-netmovis.vercel.app/",
    screen: "/movies.webp",
    image: "/NETFIX-CLONE.webp",
    color: "#3a1010",
    alt: "Stream Flex",
    category: "Frontend Project",
    title: "Stream Flex",
    description:
      "I connected a Next.js interface to TMDB so viewers can browse trending films, search for a title and save favorites for later.",
    technologies: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS 4",
      "TMDB API",
      "Framer Motion",
    ],
    label: "MOVIE DISCOVERY PLATFORM",
    link: "https://github.com/aymanechoukri/NETFIX-CLONE",
  },

  {
    id: 3,
    image: "/DevScope.webp",
    color: "#4a0509",
    alt: "DevScope",
    category: "Frontend Project",
    title: "DevScope",
    description:
      "I built a search interface around the GitHub API that lets recruiters explore public repositories and shortlist developers without losing their place.",
    technologies: [
      "HTML5",
      "Tailwind CSS",
      "JavaScript ES6+",
      "GitHub REST API",
      "MockAPI",
      "LocalStorage",
    ],
    label: "DEVELOPER RECRUITMENT TOOL",
    link: "https://github.com/aymanechoukri/DevScope",
  },
];
