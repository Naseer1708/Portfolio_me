// Resume content. `a` = journey progress where the section starts (ranges are contiguous: no gaps); `at` = timeline dot position.
const Eyebrow = ({ n, t }) => <p className="eyebrow" data-split="words"><b>{n}</b><i />{t}</p>
export const SECTIONS = [
  { id: 'welcome', label: 'Welcome', tick: false, at: 0, a: 0, side: 'left welcome', node: (<>
      <p className="eyebrow" data-split="words"><i />Welcome</p>
      <h1 data-split="chars">Entering the <em>portfolio (Under Development)</em></h1>
      <p className="hint" data-split="words">Scroll to begin the journey</p><span className="arrow" /></>) },
  { id: 'intro', label: 'Intro', at: 0, a: .045, side: 'left', node: (<>
      <p className="eyebrow" data-split="words"><i />AI &amp; Machine Learning</p>
      <h1 data-split="chars">Mohammad Naseeruddin</h1>
      <p className="lead" data-split="words">Undergraduate building research-driven AI: computer vision, embedded systems and cloud automation.</p>
      <p className="tags" data-split="words">Computer Vision · Embedded Systems · Cloud Automation</p></>) },
  { id: 'about', label: 'About', num: '01', at: .16, a: .12, side: 'right', node: (<>
      <Eyebrow n="01" t="About" />
      <h2 data-split="chars">Behind the <em>code.</em></h2>
      <p data-split="words">AI and Machine Learning undergraduate with hands-on project experience in computer vision, YOLOv8, conditional GANs, embedded systems and cloud infrastructure automation. Interested in developing research-driven AI solutions and applying Python, data analysis and machine learning to real-world problems.</p>
      <p className="meta" data-split="words">B.Tech, Artificial Intelligence and Data Science · KL University, Vijayawada · 2024–2028</p>
      <p className="meta" data-split="words">Specialization: Robotics and Automation · CGPA 9.13 / 10 · Honors Through Research</p></>) },
  { id: 'skills', label: 'Skills', num: '02', at: .29, a: .25, side: 'left', node: (<>
      <Eyebrow n="02" t="Skills" />
      <h2 data-split="chars">The <em>toolkit.</em></h2>
      <div className="rows">
        <p data-split="words"><b>Programming</b> Python, Java, MATLAB, CAD (3D modelling)</p>
        <p data-split="words"><b>Libraries</b> NumPy, Pandas, Matplotlib, PyTorch, OpenCV, Seaborn, scikit-learn</p>
        <p data-split="words"><b>AI / ML</b> Computer Vision, YOLO, GANs, NLP, MLOps</p>
        <p data-split="words"><b>Data</b> Excel (pivots, dashboards), MySQL, PostgreSQL</p>
        <p data-split="words"><b>Cloud</b> AWS, Java Full Stack</p></div></>) },
  { id: 'projects', label: 'Projects', num: '03', at: .435, a: .37, side: 'right', node: (<>
      <Eyebrow n="03" t="Projects" />
      <h2 data-split="chars">Things I <em>built.</em></h2>
      <h3 data-split="words">AI-Driven Intelligent Animal Repeller</h3>
      <p data-split="words">YOLOv8 species identification with cGAN image enhancement, generating species-specific ultrasonic frequencies for deterrence (Python, Arduino).</p>
      <h3 data-split="words">Plastic Life Simulation – EduSustainability</h3>
      <p data-split="words">An interactive React learning platform that teaches children about plastic types, recycling and responsible disposal.</p>
      <h3 data-split="words">AWS Proton-Inspired Infrastructure Automation</h3>
      <p data-split="words">Template-driven infrastructure with CloudFormation and Service Catalog, plus Git-based deployment workflows.</p></>) },
  { id: 'research', label: 'Research', num: '04', at: .585, a: .52, side: 'left', node: (<>
      <Eyebrow n="04" t="Research & Patents" />
      <h2 data-split="chars">Ask. Test. <em>Patent.</em></h2>
      <h3 data-split="words">AI Driven Ultrasonic Frequency Animal Repeller System for Smart Farming</h3>
      <p data-split="words">A unified pipeline of cGAN enhancement, YOLOv8 detection, frequency mapping and microcontroller-based ultrasonic generation, with adaptive frequency selection per species.</p>
      <p className="meta" data-split="words">Patent published · Intelligent Animal Repelling System · 202441091295</p>
      <p className="meta" data-split="words">Patent published · AI-Driven Ultrasonic Frequency Animal Repeller System · 202641124069</p></>) },
  { id: 'experience', label: 'Experience', num: '05', at: .72, a: .65, side: 'right', node: (<>
      <Eyebrow n="05" t="Experience" />
      <h2 data-split="chars">In the <em>field.</em></h2>
      <h3 data-split="words">AI Internship · Swecha AP</h3>
      <p className="meta" data-split="words">May – June 2026</p>
      <p data-split="words">Generative AI, prompt engineering and modern industrial tools; built an interactive web-based simulation mini-project and a full-stack project.</p>
      <h3 data-split="words">Data Analytics with Python &amp; Power BI · EduSkills</h3>
      <p className="meta" data-split="words">Ongoing</p>
      <p data-split="words">Data cleaning, feature engineering, SQL analysis, exploratory analysis with Pandas, and interactive Power BI dashboards.</p></>) },
  { id: 'achievements', label: 'Achievements', num: '06', at: .85, a: .77, side: 'left', node: (<>
      <Eyebrow n="06" t="Achievements" />
      <h2 data-split="chars">Proof of <em>work.</em></h2>
      <div className="rows">
        <p data-split="words"><b>Smart India Hackathon 2026</b> Top 50 of 417 teams in the internal round</p>
        <p data-split="words"><b>Vishwakarma Awards 2026</b> Stage 3 shortlist among 3,600+ applications; Prototype Development Stage</p>
        <p data-split="words"><b>Ideathon 2025</b> Recognised for an ultrasonic crop-protection system (ACI-KL Startups Foundation)</p>
        <p data-split="words"><b>Research &amp; Innovation Lead</b> Garuda – Drone Tech Club, KL University</p>
        <p data-split="words"><b>Certifications</b> AWS Cloud Practitioner · Cambridge Lingua Skills · PostgreSQL Database Design &amp; SQL</p></div></>) },
  { id: 'contact', label: 'Contact', num: '07', at: 1, a: .9, side: 'left', node: (<>
      <Eyebrow n="07" t="Contact" />
      <h2 data-split="chars">Let&rsquo;s <em>talk.</em></h2>
      <p data-split="words">Open to research-driven AI work, internships and collaborations.</p>
      <div className="links">
        <a data-split="words" href="mailto:md.naseer1708@gmail.com">md.naseer1708@gmail.com</a>
        <a data-split="words" href="tel:"></a>
        <a data-split="words" href="https://linkedin.com/in/mohammad-naseeruddin-242" target="_blank" rel="noreferrer">LinkedIn</a>
        <a data-split="words" href="https://github.com/Naseer1708" target="_blank" rel="noreferrer">GitHub</a>
        <a data-split="words" href="https://leetcode.com/u/kl_2400080171/" target="_blank" rel="noreferrer">LeetCode</a></div></>) },
]
