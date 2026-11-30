
import { motion } from "motion/react";
import CosmicScene from "./scene/CosmicScene";
import CosmicParticles from "./components/CosmicParticles";
import CinematicCliff from "./components/CinematicCliff";


const projects = [
  {
    number: "01",
    title: "AI-Driven Animal Detection",
    category: "COMPUTER VISION · RESEARCH",
    description:
      "An AI-driven animal detection system combining YOLO-based species detection, image enhancement and embedded-system integration for intelligent agricultural protection.",
    tags: ["YOLOv8", "cGAN", "Python", "Computer Vision"],
    link: "https://github.com/Naseer1708/AI-Driven-Ultrasonic-Frequency-Repeller",
  },
  {
    number: "02",
    title: "Plastic Life Simulation",
    category: "WEB DEVELOPMENT · EDUCATION",
    description:
      "An interactive educational experience designed to help children understand plastic waste, recycling, material properties and sustainable waste management.",
    tags: ["React", "JavaScript", "CSS", "Education"],
    link: "#",
  },
  {
    number: "03",
    title: "Infrastructure Automation",
    category: "CLOUD · DEVOPS",
    description:
      "A template-driven infrastructure automation framework inspired by AWS Proton, integrating CloudFormation, Service Catalog and Git-based workflows.",
    tags: ["AWS", "CloudFormation", "AWS CLI", "Git"],
    link: "#",
  },
];

const skillGroups = [
  {
    title: "AI & MACHINE LEARNING",
    skills: ["Computer Vision", "YOLO", "GANs", "NLP", "MLOps"],
  },
  {
    title: "PROGRAMMING",
    skills: ["Python", "Java", "MATLAB", "JavaScript"],
  },
  {
    title: "DATA & TOOLS",
    skills: ["NumPy", "Pandas", "OpenCV", "PyTorch", "Scikit-learn"],
  },
  {
    title: "CLOUD & DATABASES",
    skills: ["AWS", "MySQL", "PostgreSQL", "CloudFormation"],
  },
];

function Reveal({ children, className = "" }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

function SectionTitle({ eyebrow, title, description }) {
  return (
    <Reveal className="section-heading">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </Reveal>
  );
}

function Navigation() {
  return (
    <nav className="portfolio-nav">
      <a href="#home" className="nav-logo">
        SN<span>.</span>
      </a>

      <div className="nav-links">
        <a href="#about">About</a>
        <a href="#skills">Skills</a>
        <a href="#projects">Projects</a>
        <a href="#research">Research</a>
        <a href="#contact" className="nav-contact">
          Contact ↗
        </a>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <section id="home" className="hero-section">
      
      <div className="hero-content">
        <Reveal>
          <span className="eyebrow hero-eyebrow">
            AI · RESEARCH · ENGINEERING
          </span>
        </Reveal>

        <Reveal>
          <h1>
            Md.
            <br />
            <span>Sohel</span>
          </h1>
        </Reveal>

        <Reveal>
          <p className="hero-description">
            Building intelligent systems, exploring emerging technologies,
            and turning ideas into things that matter.
          </p>
        </Reveal>

        <Reveal>
          <div className="hero-actions">
            <a href="#projects" className="primary-link">
              Explore my work <span>↗</span>
            </a>

            <a href="#about" className="secondary-link">
              Discover my journey <span>↓</span>
            </a>
          </div>
        </Reveal>
      </div>

      <div className="hero-bottom">
        <span>SCROLL TO EXPLORE</span>
        <span className="scroll-line" />
      </div>

      <div className="hero-index">01 — 08</div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="portfolio-section">
      <SectionTitle
        eyebrow="02 / THE PERSON BEHIND THE CODE"
        title="Curiosity drives everything."
      />

      <div className="about-grid">
        <Reveal className="about-main">
          <p className="large-text">
            I'm an Artificial Intelligence and Data Science undergraduate
            interested in building systems that bridge{" "}
            <span>intelligence, engineering and real-world impact.</span>
          </p>

          <p className="body-text">
            My work revolves around computer vision, machine learning,
            research-driven development, cloud infrastructure and
            experimental technology. I enjoy moving beyond theory —
            designing, building, testing and improving systems.
          </p>

          <p className="body-text">
            Currently pursuing my B.Tech at KL University, with Honors
            Through Research, I continue to explore the intersection
            of AI, automation and innovation.
          </p>
        </Reveal>

        <Reveal className="about-side">
          <div className="info-item">
            <span className="info-label">EDUCATION</span>
            <p>B.Tech — AI & Data Science</p>
            <p className="muted">KL University</p>
          </div>

          <div className="info-item">
            <span className="info-label">SPECIALIZATION</span>
            <p>Robotics & Automation</p>
          </div>

          <div className="info-item">
            <span className="info-label">CGPA</span>
            <p className="highlight-number">9.13 / 10</p>
          </div>

          <div className="info-item">
            <span className="info-label">CURRENTLY</span>
            <p>Research · AI · Engineering</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Skills() {
  return (
    <section id="skills" className="portfolio-section">
      <SectionTitle
        eyebrow="03 / MY TOOLKIT"
        title="Tools of exploration."
        description="Technologies and domains I use to explore ideas and build solutions."
      />

      <div className="skills-grid">
        {skillGroups.map((group, index) => (
          <Reveal key={group.title} className="skill-card">
            <span className="skill-index">0{index + 1}</span>

            <h3>{group.title}</h3>

            <div className="skill-tags">
              {group.skills.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Projects() {
  return (
    <section id="projects" className="portfolio-section">
      <SectionTitle
        eyebrow="04 / SELECTED PROJECTS"
        title="Ideas made tangible."
        description="Experiments, applications and engineering projects shaped by curiosity."
      />

      <div className="projects-list">
        {projects.map((project) => (
          <Reveal key={project.number} className="project-card">
            <div className="project-number">{project.number}</div>

            <div className="project-content">
              <span className="project-category">
                {project.category}
              </span>

              <h3>{project.title}</h3>

              <p>{project.description}</p>

              <div className="skill-tags project-tags">
                {project.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </div>

            <a
              href={project.link}
              target={project.link.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
              className="project-link"
              aria-label={`Explore ${project.title}`}
            >
              ↗
            </a>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Research() {
  return (
    <section id="research" className="portfolio-section">
      <SectionTitle
        eyebrow="05 / RESEARCH & INNOVATION"
        title="Beyond the implementation."
        description="Exploring ideas through research, experimentation and technological innovation."
      />

      <Reveal className="research-card">
        <span className="project-category">
          COMPUTER VISION · EMBEDDED SYSTEMS · SMART AGRICULTURE
        </span>

        <h3>
          Design and Development of AI-Driven Ultrasonic Frequency
          Animal Repeller System for Smart Farming
        </h3>

        <p>
          Research focused on combining image enhancement, YOLO-based
          animal detection, species-specific frequency selection and
          embedded technologies to explore intelligent crop protection.
        </p>

        <div className="skill-tags">
          <span>YOLOv8</span>
          <span>cGAN</span>
          <span>Computer Vision</span>
          <span>Embedded Systems</span>
        </div>
      </Reveal>

      <Reveal className="patent-grid">
        <div className="patent-card">
          <span className="info-label">PATENT PUBLICATION</span>
          <h3>Intelligent Animal Repelling System</h3>

          <p>
            Technology-oriented crop protection through an ultrasonic
            sound emission system.
          </p>

          <span className="patent-number">
            Application: 202441091295
          </span>
        </div>

        <div className="patent-card">
          <span className="info-label">PATENT PUBLICATION</span>
          <h3>AI-Driven Ultrasonic Frequency Animal Repeller System</h3>

          <p>
            An advancement incorporating computer vision, image
            enhancement, thermal vision and power-source switching.
          </p>

          <span className="patent-number">
            Application: 202641124069
          </span>
        </div>
      </Reveal>
    </section>
  );
}

function Experience() {
  return (
    <section id="experience" className="portfolio-section">
      <SectionTitle
        eyebrow="06 / EXPERIENCE"
        title="Learning by building."
      />

      <div className="timeline">
        <Reveal className="timeline-item">
          <span className="timeline-date">MAY 2026 — JUN 2026</span>

          <div>
            <h3>AI Internship</h3>
            <span className="timeline-company">Swecha AP</span>

            <p>
              Explored Artificial Intelligence, Generative AI,
              prompt engineering and modern development tools.
              Worked on interactive web-based simulation
              development and full-stack project work.
            </p>
          </div>
        </Reveal>

        <Reveal className="timeline-item">
          <span className="timeline-date">ONGOING</span>

          <div>
            <h3>Data Analytics with Python & Power BI</h3>
            <span className="timeline-company">EduSkills Internship</span>

            <p>
              Developing analytical workflows involving data cleaning,
              feature engineering, SQL, exploratory data analysis,
              Python and interactive Power BI dashboards.
            </p>
          </div>
        </Reveal>

        <Reveal className="timeline-item">
          <span className="timeline-date">LEADERSHIP</span>

          <div>
            <h3>Research & Innovation Lead</h3>
            <span className="timeline-company">
              Garuda — Drone Tech Club, KL University
            </span>

            <p>
              Contributed to research-oriented innovation,
              technical exploration and projects shaped
              around emerging technologies.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Achievements() {
  const achievements = [
    {
      title: "Smart India Hackathon 2026",
      description:
        "Ranked among the Top 50 teams out of 417 teams in the internal round.",
    },
    {
      title: "Vishwakarma Awards 2026",
      description:
        "Shortlisted for Stage 3, among 3,600+ applications across India.",
    },
    {
      title: "Ideathon 2025",
      description:
        "Recognized for an ultrasonic sound emission system concept for crop protection.",
    },
    {
      title: "AWS Cloud Practitioner",
      description:
        "Earned the AWS Cloud Practitioner certification.",
    },
  ];

  return (
    <section id="achievements" className="portfolio-section">
      <SectionTitle
        eyebrow="07 / MILESTONES"
        title="Progress along the way."
      />

      <div className="achievement-grid">
        {achievements.map((achievement, index) => (
          <Reveal key={achievement.title} className="achievement-card">
            <span className="achievement-number">0{index + 1}</span>

            <h3>{achievement.title}</h3>

            <p>{achievement.description}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="contact-section">
      <Reveal>
        <span className="eyebrow">
          08 / THE NEXT CHAPTER
        </span>

        <h2>
          Let's create
          <br />
          <span>something meaningful.</span>
        </h2>

        <p>
          Ideas, collaborations, research or opportunities —
          I'm always interested in building something interesting.
        </p>

        <a
          href="mailto:md.naseer1708@gmail.com"
          className="contact-button"
        >
          Let's connect ↗
        </a>
      </Reveal>

      <footer className="portfolio-footer">
        <span>Sohel</span>

        <div className="footer-links">
          <a
            href="https://github.com/Naseer1708"
            target="_blank"
            rel="noreferrer"
          >
            GitHub ↗
          </a>

          <a
            href="https://linkedin.com/in/mohammad-naseeruddin-242"
            target="_blank"
            rel="noreferrer"
          >
            LinkedIn ↗
          </a>

          <a
            href="https://leetcode.com/u/kl_2400080171/"
            target="_blank"
            rel="noreferrer"
          >
            LeetCode ↗
          </a>
        </div>

        <span>© {new Date().getFullYear()}</span>
      </footer>
    </section>
  );
}

export default function App() {
  return (
    <>
      <CinematicCliff />

      <CosmicScene />
      <CosmicParticles />

      <div className="portfolio-overlay">
        
        <Navigation />
        <Hero />
        <About />
        <Skills />
        <Projects />
        <Research />
        <Experience />
        <Achievements />
        <Contact />
      </div>
    </>
  );
}