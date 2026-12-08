# Aymane Chokri — Portfolio

A personal developer portfolio presenting my profile, selected web projects, technical background, and contact information. The site is built with HTML, Tailwind CSS, and vanilla JavaScript, with a dark visual style, responsive layouts, and subtle motion effects.

## Sections

- **Profile** — introduction, developer role, and links to my professional profiles.
- **Projects** — project showcase with text search and category filtering.
- **About** — background and information about my development journey.
- **Contact** — contact form with client-side validation and submission feedback.
- **CV** — a download link for my résumé.

## Interactive Features

- Responsive navigation with a mobile menu.
- Project cards rendered dynamically from JavaScript data.
- Live project search and category filtering.
- Contact form validation, loading state, and success/error notifications.
- Scroll-triggered reveal animations.
- Smooth scrolling and an optional custom cursor on pointer devices.
- Reduced-motion support for visitors who prefer fewer animations.
- Back-to-top navigation.

## Built With

- **HTML5** — semantic page structure.
- **Tailwind CSS** — utility-first styling via CDN.
- **CSS3** — responsive layout, transitions, and custom animations.
- **JavaScript (ES Modules)** — interactions, project rendering, filtering, and form handling.
- **AOS** — scroll reveal animations.
- **Lenis** — smooth scrolling when its browser script is available.
- **Toastify** — contact form feedback notifications.
- **Font Awesome** — interface icons.
- **Google Fonts** — Inter and Space Grotesk typography.

## Run Locally

This is a static front-end project and does not require a build step or npm installation.

1. Clone the repository:

   ```bash
   git clone https://github.com/aymanechoukri/PORTFOLIO-V3.git
   ```

2. Open the project folder:

   ```bash
   cd PORTFOLIO-V3
   ```

3. Start a local server, for example with the **Live Server** extension in Visual Studio Code.
4. Open the local URL provided by the server.

> Run the site through a local web server rather than opening `index.html` directly. The JavaScript files use ES module imports.

## Project Structure

```text
PORTFOLIO-V3/
├── public/
│   └── image/             # Portfolio images, backgrounds, logo, and CV
├── css/
│   └── style.css          # Global styles, animations, and responsive rules
├── src/
│   ├── burgerMenu.js      # Mobile navigation behavior
│   ├── prijects.js        # Project data, rendering, search, and filtering
│   ├── script.js          # Application interactions and initialization
│   └── validation.js      # Contact form validation
├── index.html             # Main portfolio page
└── README.md
```

## Contact Form

The form sends its data to the endpoint configured in the form's `action` attribute. Make sure that endpoint is active and configured to accept submissions before deploying the portfolio. The browser-side validation improves the user experience but does not replace server-side validation.

## External Resources

The page loads some fonts, icons, styling utilities, and animation/notification libraries from external CDNs. An internet connection is required for those resources to load.

## Author

**Aymane Chokri**

- GitHub: [@aymanechoukri](https://github.com/aymanechoukri)
- LinkedIn: [Aymane Chokri](https://www.linkedin.com/in/aymane-chokri-8750a6321/)

---

Designed and developed as a personal portfolio to present my work and progress in web development.
