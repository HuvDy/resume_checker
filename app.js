/* ==========================================================================
   fresherpulse.ai — Deterministic Client-Side ATS Score Checker Engine
   100% Free, Unlimited, Zero Server Uploads (PDF / DOCX / TXT / Paste)
   Optional user-supplied Google Gemini API key for AI bullet rewrites.
   ========================================================================== */

'use strict';

if (typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

/* --------------------------------------------------------------------------
   1. Curated Role Keyword Banks, Action Verbs & Buzzwords
   -------------------------------------------------------------------------- */
const ROLE_BANKS = {
    software: [
        'JavaScript', 'TypeScript', 'Python', 'Java', 'React', 'Node.js', 'SQL', 'PostgreSQL',
        'REST API', 'GraphQL', 'Git', 'Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Unit Testing',
        'System Design', 'Microservices', 'Agile', 'HTML', 'CSS', 'Linux', 'Redis', 'Algorithms',
    ],
    data: [
        'Python', 'SQL', 'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Scikit-learn',
        'Pandas', 'NumPy', 'NLP', 'LLM', 'Statistics', 'A/B Testing', 'Data Visualization',
        'Tableau', 'Power BI', 'Feature Engineering', 'Model Deployment', 'Docker', 'Spark',
        'Airflow', 'ETL', 'AWS', 'BigQuery',
    ],
    embedded: [
        'Embedded C', 'C++', 'Python', 'RTOS', 'STM32', 'ARM Cortex', 'Microcontrollers', 'PCB Design',
        'Altium', 'CAN Bus', 'SPI', 'I2C', 'UART', 'UDS', 'ISO 26262', 'MATLAB', 'Simulink',
        'Verilog', 'FPGA', 'MEMS', 'Microfabrication', 'Debugging', 'Oscilloscope', 'Git',
    ],
    product: [
        'Product Strategy', 'Roadmap', 'User Research', 'A/B Testing', 'KPIs', 'OKRs', 'SQL',
        'Analytics', 'Agile', 'Scrum', 'Stakeholder Management', 'Go-to-Market', 'Prioritization',
        'PRD', 'Wireframing', 'Jira', 'Customer Discovery', 'Pricing', 'Retention', 'Cross-functional',
    ],
    design: [
        'Figma', 'User Research', 'Wireframing', 'Prototyping', 'Design Systems', 'Usability Testing',
        'Information Architecture', 'Accessibility', 'WCAG', 'Interaction Design', 'Visual Design',
        'Typography', 'Responsive Design', 'HTML', 'CSS', 'Journey Mapping', 'Stakeholder', 'Iteration',
    ],
    marketing: [
        'SEO', 'SEM', 'Google Analytics', 'Content Strategy', 'Conversion Rate', 'CTR', 'ROI',
        'Email Marketing', 'Paid Social', 'Meta Ads', 'Google Ads', 'Copywriting', 'A/B Testing',
        'CRM', 'HubSpot', 'Lead Generation', 'Funnel Optimization', 'Brand Strategy', 'KPIs',
    ],
    finance: [
        'Financial Modeling', 'Excel', 'SQL', 'Valuation', 'DCF', 'Forecasting', 'Budgeting',
        'Variance Analysis', 'GAAP', 'IFRS', 'Power BI', 'Tableau', 'Python', 'Risk Management',
        'FP&A', 'Audit', 'KPIs', 'Stakeholder Reporting', 'Reconciliation', 'Bloomberg',
    ],
    general: [
        'Project Management', 'Leadership', 'Communication', 'Problem Solving', 'Data Analysis',
        'Collaboration', 'Strategic Planning', 'Stakeholder Management', 'Process Improvement',
        'Reporting', 'Cross-functional', 'Agile', 'Time Management', 'Presentation', 'SQL', 'Excel',
    ],
};

const ACTION_VERBS = [
    'Achieved', 'Accelerated', 'Architected', 'Automated', 'Built', 'Collaborated', 'Conducted',
    'Created', 'Decreased', 'Delivered', 'Deployed', 'Designed', 'Developed', 'Drove',
    'Engineered', 'Enhanced', 'Established', 'Evaluated', 'Executed', 'Fabricated', 'Formulated',
    'Generated', 'Implemented', 'Improved', 'Increased', 'Integrated', 'Launched', 'Led',
    'Managed', 'Mentored', 'Migrated', 'Modeled', 'Negotiated', 'Optimized', 'Orchestrated',
    'Pioneered', 'Produced', 'Published', 'Reduced', 'Redesigned', 'Refactored', 'Resolved',
    'Scaled', 'Spearheaded', 'Streamlined', 'Transformed', 'Validated',
];

const WEAK_PHRASES = [
    'responsible for', 'worked on', 'helped with', 'assisted in', 'duties included',
    'team player', 'hard worker', 'hardworking', 'self-starter', 'detail-oriented',
    'go-getter', 'synergy', 'think outside the box', 'results-driven', 'passionate about',
    'various tasks', 'dynamic individual', 'references available upon request',
];

const STOPWORDS = new Set([
    'the','and','for','with','that','this','from','will','your','have','more','about','into',
    'their','they','been','were','when','what','where','which','while','would','could','should',
    'also','such','other','than','then','them','some','many','most','over','under','through',
    'using','used','make','made','work','working','role','team','company','strong','good','great',
    'ability','experience','years','year','must','plus','nice','preferred','required','skills',
    'skill','knowledge','understanding','including','across','within','both','each','well','able',
    'position','candidate','apply','join','help','build','drive','ensure','support','degree',
    'bachelor','master','equivalent','related','field','responsibilities','qualifications','bonus',
    'benefits','opportunity','looking','seeking','ideal','passionate','familiar','familiarity',
]);

/* --------------------------------------------------------------------------
   2. State
   -------------------------------------------------------------------------- */
const state = {
    inputMode: 'upload',
    resumeText: '',
    fileName: '',
    lastResult: null,
    history: [],
    prevScore: null,
    simulatedKws: new Set(),
};

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

function toast(msg) {
    const box = $('toast-container');
    while (box.children.length >= 2) box.firstChild.remove();
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 2600);
}

/* --------------------------------------------------------------------------
   3. Init
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadHistory();
    initInputControls();
    initTabs();
    initModals();
    initExports();
    initChat();
});

function initTheme() {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const savedPref = localStorage.getItem('fresherpulse_theme_pref')
        || localStorage.getItem('resume_ai_theme')
        || 'system';

    const applyTheme = (pref) => {
        const resolved = pref === 'system' ? (media.matches ? 'dark' : 'light') : pref;
        document.documentElement.setAttribute('data-theme', resolved);
        document.documentElement.setAttribute('data-theme-pref', pref);
        document.querySelectorAll('.theme-opt').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.themeChoice === pref);
        });
    };

    applyTheme(savedPref);

    document.querySelectorAll('.theme-opt').forEach((btn) => {
        btn.onclick = () => {
            const pref = btn.dataset.themeChoice;
            localStorage.setItem('fresherpulse_theme_pref', pref);
            applyTheme(pref);
            toast(`Theme set to ${pref === 'system' ? 'System default' : pref.charAt(0).toUpperCase() + pref.slice(1)}`);
        };
    });

    // Live-update when the user changes OS theme while on "System"
    const onSystemChange = () => {
        if ((localStorage.getItem('fresherpulse_theme_pref') || 'system') === 'system') {
            applyTheme('system');
        }
    };
    if (media.addEventListener) media.addEventListener('change', onSystemChange);
    else if (media.addListener) media.addListener(onSystemChange);
}

function initInputControls() {
    // Segmented Upload / Paste toggle
    document.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.onclick = () => {
            document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
            document.querySelectorAll('.input-mode').forEach((m) => m.classList.remove('active'));
            btn.classList.add('active');
            state.inputMode = btn.dataset.inputMode;
            $(`mode-${state.inputMode}`).classList.add('active');
            updateReadyHint();
        };
    });

    $('resume-paste-text').addEventListener('input', () => {
        if (state.inputMode === 'paste') {
            state.resumeText = $('resume-paste-text').value;
            state.fileName = 'Pasted_Resume.txt';
            updateReadyHint();
        }
    });

    // Dropzone & Browse
    const dz = $('dropzone');
    const fi = $('file-input');
    $('btn-browse').onclick = (e) => { e.stopPropagation(); fi.click(); };
    dz.onclick = (e) => { if (!e.target.closest('button')) fi.click(); };

    ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('dragover'); }));
    ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('dragover'); }));
    dz.addEventListener('drop', (e) => { if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
    fi.onchange = () => { if (fi.files[0]) handleFile(fi.files[0]); };

    $('btn-remove-file').onclick = () => {
        fi.value = '';
        state.resumeText = '';
        state.fileName = '';
        $('file-selected-card').style.display = 'none';
        $('dropzone').style.display = 'flex';
        updateReadyHint();
    };

    $('btn-load-sample').onclick = (e) => { e.stopPropagation(); loadSampleResume(); };
    $('btn-fill-sample-jd').onclick = loadSampleJD;
    $('btn-analyze').onclick = startAnalysis;
    $('brand-home').onclick = (e) => {
        e.preventDefault();
        $('results-section').style.display = 'none';
        $('loading-section').style.display = 'none';
        $('hero-section').style.display = 'block';
        $('workspace-section').style.display = 'block';
    };
}

function updateReadyHint() {
    const txt = state.inputMode === 'paste' ? $('resume-paste-text').value : state.resumeText;
    const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
    $('ready-hint').innerHTML = words > 20
        ? `<i class="fa-solid fa-circle-check" style="color:var(--emerald)"></i> Ready — <strong>${esc(state.fileName || 'Resume')}</strong> (${words} words extracted)`
        : `<i class="fa-solid fa-circle-info"></i> Upload a resume or click <strong>Try Sample</strong> to run your ATS scan.`;
}

async function handleFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'docx', 'txt'].includes(ext)) {
        toast('Please upload a .PDF, .DOCX, or .TXT file.');
        return;
    }
    state.fileName = file.name;
    $('file-name').textContent = file.name;
    $('file-meta').textContent = `${(file.size / 1024).toFixed(1)} KB • Extracting text...`;
    $('file-type-icon').className = ext === 'pdf' ? 'fa-solid fa-file-pdf' : (ext === 'docx' ? 'fa-solid fa-file-word' : 'fa-solid fa-file-lines');
    $('dropzone').style.display = 'none';
    $('file-selected-card').style.display = 'flex';

    try {
        if (ext === 'pdf') state.resumeText = await parsePDF(file);
        else if (ext === 'docx') state.resumeText = await parseDOCX(file);
        else state.resumeText = await file.text();

        const words = state.resumeText.trim() ? state.resumeText.trim().split(/\s+/).length : 0;
        $('file-meta').textContent = words > 0
            ? `${(file.size / 1024).toFixed(1)} KB • ${words} words extracted • Ready`
            : 'Warning: Little/no text found (may be a scanned image PDF)';
        if (words > 0) toast(`Extracted ${words} words from ${file.name}`);
        updateReadyHint();
    } catch (err) {
        $('file-meta').textContent = `Could not parse file: ${err.message}`;
        toast(`Parse error: ${err.message}`);
    }
}

async function parsePDF(file) {
    if (typeof pdfjsLib === 'undefined') throw new Error('PDF.js failed to load');
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        // Preserve line breaks using Y coordinate jumps so bullet detection works cleanly!
        let lastY = null;
        let line = '';
        const lines = [];
        for (const item of content.items) {
            const y = item.transform ? Math.round(item.transform[5]) : null;
            if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
                lines.push(line.trim());
                line = '';
            }
            line += item.str + ' ';
            lastY = y;
        }
        if (line.trim()) lines.push(line.trim());
        pages.push(lines.join('\n'));
    }
    return pages.join('\n\n');
}

async function parseDOCX(file) {
    if (typeof mammoth === 'undefined') throw new Error('DOCX parser failed to load');
    const buf = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer: buf });
    return res.value || '';
}

function loadSampleResume() {
    state.fileName = 'Sample_Software_Engineer_Resume.txt';
    state.resumeText = `MAYA PATEL
Full-Stack Software Engineer
Email: maya.patel@example.com | Phone: +1 (415) 555-0194 | San Francisco, CA
LinkedIn: linkedin.com/in/mayapatel | GitHub: github.com/mayapatel

SUMMARY
Full-Stack Software Engineer with 4+ years of experience building scalable React, Node.js, and Python microservices. Focused on performance optimization, automated testing, and reliable cloud deployments.

EXPERIENCE
Software Engineer | CloudScale Labs (Jan 2023 – Present)
- Architected a TypeScript and Node.js REST API gateway handling 1.8M daily requests, reducing p95 latency by 38%.
- Built automated CI/CD pipelines with Docker, GitHub Actions, and Kubernetes, cutting deployment time from 45 min to 8 min.
- Responsible for working on PostgreSQL query tuning and Redis caching across customer dashboards.
- Mentored 4 junior engineers on unit testing, code review, and agile sprint execution.

Software Developer | BrightData Systems (Jun 2021 – Dec 2022)
- Developed responsive React analytics views used by 12,000+ monthly active users.
- Assisted in migrating legacy monolith endpoints to AWS microservices with 99.95% uptime.
- Team player collaborating closely with product managers to ship 14 customer-requested features.

PROJECTS
- OpenMetrics Tracker: Open-source Python & SQL observability dashboard (600+ GitHub stars).
- FastSearch CLI: Lightweight indexing engine supporting sub-20ms queries.

EDUCATION
B.S. in Computer Science — University of California, Davis (2017 – 2021) | GPA: 3.82

SKILLS
Languages: JavaScript, TypeScript, Python, SQL, HTML, CSS
Frameworks & Tools: React, Node.js, PostgreSQL, Redis, Docker, Kubernetes, AWS, Git, REST API, CI/CD, Linux`;
    $('file-name').textContent = state.fileName;
    $('file-meta').textContent = `Sample Resume • ${state.resumeText.trim().split(/\s+/).length} words • Ready`;
    $('file-type-icon').className = 'fa-solid fa-file-lines';
    $('dropzone').style.display = 'none';
    $('file-selected-card').style.display = 'flex';
    $('role-preset').value = 'software';
    $('job-title-input').value = 'Senior Full-Stack Software Engineer';
    updateReadyHint();
    toast('Loaded sample resume — try clicking Sample JD too!');
}

function loadSampleJD() {
    $('role-preset').value = 'software';
    $('job-title-input').value = 'Senior Full-Stack Software Engineer';
    $('job-desc-input').value = `We are seeking a Senior Full-Stack Software Engineer to design and scale our core cloud platform.
Requirements:
- 4+ years building production applications with TypeScript, JavaScript, React, and Node.js.
- Strong experience designing REST API and GraphQL services backed by PostgreSQL and Redis.
- Hands-on experience with AWS, Docker, Kubernetes, Terraform, and CI/CD pipelines.
- Track record in System Design, Microservices, Unit Testing, and observability (Prometheus/Grafana).
- Excellent communication, Agile collaboration, and leadership mentoring engineers.`;
    toast('Sample job description loaded!');
}

/* --------------------------------------------------------------------------
   4. Deterministic ATS Scoring Engine
   -------------------------------------------------------------------------- */
function startAnalysis() {
    const text = (state.inputMode === 'paste' ? $('resume-paste-text').value : state.resumeText).trim();
    if (text.length < 40) {
        toast('Please upload a resume PDF/DOCX/TXT or paste at least 40 characters first.');
        return;
    }

    $('hero-section').style.display = 'none';
    $('workspace-section').style.display = 'none';
    $('results-section').style.display = 'none';
    $('loading-section').style.display = 'block';

    const steps = [
        [20, 'Extracting plain-text reading order...'],
        [45, 'Matching target keywords & skills...'],
        [70, 'Auditing sections, dates & ATS parseability...'],
        [92, 'Scoring impact metrics & weak bullets...'],
        [100, 'Finalizing ATS report...'],
    ];
    let i = 0;
    const timer = setInterval(() => {
        const [pct, msg] = steps[i];
        $('loading-fill').style.width = `${pct}%`;
        $('loading-title').textContent = msg;
        i++;
        if (i >= steps.length) {
            clearInterval(timer);
            setTimeout(() => {
                const res = analyzeResume(text, $('job-desc-input').value.trim(), $('role-preset').value, $('job-title-input').value.trim());
                state.prevScore = state.history.length ? state.history[0].score : null;
                state.lastResult = res;
                saveHistoryEntry(res);
                renderResults(res);
                $('loading-section').style.display = 'none';
                $('results-section').style.display = 'flex';
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }, 220);
        }
    }, 150);
}

function extractTargetKeywords(jdText, preset, jobTitle) {
    if (jdText && jdText.length >= 30) {
        // Combine curated tech/skill dictionary matches + top repeated JD terms
        const jdLower = jdText.toLowerCase();
        const found = [];
        const addUnique = (term) => {
            const norm = term.toLowerCase();
            if (found.some((x) => x.toLowerCase() === norm)) return;
            // Skip sub-tokens (e.g. "REST", "API", "CI", "CD") already covered by multi-word skills ("REST API", "CI/CD")
            if (/^[A-Z0-9]{2,4}$/.test(term) && found.some((x) => x.length > term.length && new RegExp(`(^|[^a-z0-9])${norm}([^a-z0-9]|$)`, 'i').test(x))) return;
            found.push(term);
        };

        // 1. Check all role banks for exact multi-word skills appearing in JD
        Object.values(ROLE_BANKS).flat().forEach((kw) => {
            const escKw = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            if (new RegExp(`(^|[^a-z0-9+#])${escKw}([^a-z0-9+#]|$)`, 'i').test(jdText)) {
                addUnique(kw);
            }
        });

        // 2. Also add capitalized tech/acronyms & high-frequency domain tokens from JD
        const freq = {};
        const tokens = jdText.match(/\b[A-Za-z][A-Za-z0-9+#.\-]{1,}\b/g) || [];
        tokens.forEach((tok) => {
            const clean = tok.replace(/^[.\-]+|[.\-]+$/g, '');
            const low = clean.toLowerCase();
            if (clean.length < 2 || STOPWORDS.has(low) || /^\d+$/.test(clean)) return;
            // Boost acronyms (AWS, ETL, API, NLP) and capitalized tools
            const isAcronym = /^[A-Z0-9]{2,}$/.test(clean);
            const isTitle = /^[A-Z][a-z]+[A-Z]/.test(clean) || /[+#]/.test(clean);
            if (isAcronym || isTitle) addUnique(clean);
            if (low.length >= 4) freq[low] = (freq[low] || 0) + 1;
        });

        Object.entries(freq)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 12)
            .forEach(([word, cnt]) => {
                if (cnt >= 2 && found.length < 28) addUnique(word.charAt(0).toUpperCase() + word.slice(1));
            });

        // Keep max 28 crisp keywords
        return { keywords: found.slice(0, 28), source: 'Job Description' };
    }

    const bank = [...(ROLE_BANKS[preset] || ROLE_BANKS.general)];
    if (jobTitle) {
        (jobTitle.match(/\b[A-Za-z]{4,}\b/g) || []).forEach((w) => {
            if (!STOPWORDS.has(w.toLowerCase()) && !bank.some((b) => b.toLowerCase() === w.toLowerCase())) {
                bank.push(w);
            }
        });
    }
    return { keywords: bank, source: `Role Profile (${$('role-preset').selectedOptions[0].text})` };
}

function analyzeResume(text, jdText, preset, jobTitle) {
    const low = text.toLowerCase();
    const words = text.trim() ? text.trim().split(/\s+/) : [];
    const wordCount = words.length;
    const estPages = Math.max(1, Math.ceil(wordCount / 520));

    // 1. Keyword Match (35% weight)
    const { keywords, source: kwSource } = extractTargetKeywords(jdText, preset, jobTitle);
    const matchedKeywords = [];
    const missingKeywords = [];
    keywords.forEach((kw) => {
        const escKw = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`(^|[^a-z0-9+#])${escKw}([^a-z0-9+#]|$)`, 'i');
        if (re.test(text)) matchedKeywords.push(kw);
        else missingKeywords.push(kw);
    });
    const keywordScore = keywords.length ? Math.round((matchedKeywords.length / keywords.length) * 100) : 70;

    // 2. Contact & Sections Completeness (20% weight)
    const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);
    const hasPhone = /(\+?\d[\d\s\-()]{7,}\d)/.test(text);
    const hasLinkedIn = /linkedin\.com|linkedin/i.test(text);
    const hasGitHub = /github\.com|github|gitlab|portfolio|behance|dribbble/i.test(text);

    const sections = [
        { name: 'Contact Details', found: hasEmail && hasPhone, detail: `${hasEmail ? 'Email ✓' : 'Email missing'} • ${hasPhone ? 'Phone ✓' : 'Phone missing'} • ${hasLinkedIn ? 'LinkedIn ✓' : 'LinkedIn missing'}` },
        { name: 'Summary / Profile', found: /\b(summary|objective|profile|about me|professional summary)\b/i.test(text), detail: 'Concise 2–3 line pitch near top of resume' },
        { name: 'Work Experience', found: /\b(experience|employment|work history|internships?|career history)\b/i.test(text), detail: 'Reverse-chronological roles with dates & impact' },
        { name: 'Education', found: /\b(education|university|college|b\.?s\.?|m\.?s\.?|b\.?tech|m\.?tech|ph\.?d|bachelor|master|gpa|cgpa)\b/i.test(text), detail: 'Degree, institution, graduation year' },
        { name: 'Skills', found: /\b(skills|technical skills|technologies|tools|competencies|languages)\b/i.test(text), detail: 'Grouped hard skills matching target JD' },
        { name: 'Projects / Publications', found: /\b(projects|portfolio|publications|open[- ]source|certifications?|awards?)\b/i.test(text), detail: 'Concrete shipped work or credentials' },
    ];
    const foundSecCount = sections.filter((s) => s.found).length;
    const sectionScore = Math.round((foundSecCount / sections.length) * 100);

    // 3. Action Verbs & Measurable Impact (20% weight)
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const bullets = lines.filter((l) => /^([•\-*▪◦‣]|\d+\.)\s+/.test(l) || (l.length >= 45 && l.length <= 260 && /^[A-Z]/.test(l) && /\b(developed|built|led|managed|created|designed|implemented|reduced|increased|assisted|responsible|worked|helped|mentored|architected|engineered|optimized)\b/i.test(l)));
    const uniqueBullets = [...new Set(bullets)].slice(0, 14);

    const foundVerbs = ACTION_VERBS.filter((v) => new RegExp(`\\b${v}\\b`, 'i').test(text));
    const metricMatches = text.match(/(\d+(?:\.\d+)?\s*%|\$\s?\d[\d,.kmb]*|\b\d{1,3}(?:,\d{3})+\+?|\b\d+\s?(?:x|×|ms|sec|min|hrs|users|customers|engineers|students|features|projects|requests|stars|days)\b)/gi) || [];
    const weakFound = WEAK_PHRASES.filter((p) => low.includes(p));

    const metricScorePart = Math.min(metricMatches.length / 6, 1) * 55;
    const verbScorePart = Math.min(foundVerbs.length / 8, 1) * 45;
    const impactScore = Math.max(0, Math.min(100, Math.round(metricScorePart + verbScorePart - weakFound.length * 4)));

    // 4. Bullet Audit (real lines from user resume!)
    const bulletAudit = uniqueBullets.map((raw) => {
        const clean = raw.replace(/^([•\-*▪◦‣]|\d+\.)\s+/, '').trim();
        const startsStrong = ACTION_VERBS.some((v) => new RegExp(`^${v}\\b`, 'i').test(clean));
        const hasMetric = /(\d+%|\$\d|\d+\+|\d+x|\d+\s?(?:ms|min|users|requests|features|students|engineers|stars|uptime))/i.test(clean);
        const hasWeak = WEAK_PHRASES.find((p) => clean.toLowerCase().includes(p));
        const issues = [];
        let tip = 'Strong, quantified, action-led bullet — keep this!';
        if (hasWeak) issues.push(`Weak phrase: "${hasWeak}"`);
        if (!startsStrong) issues.push('Does not start with a strong action verb');
        if (!hasMetric) issues.push('Missing measurable metric (%, $, time, scale)');
        if (clean.length > 190) issues.push('Long bullet (>190 chars) — tighten for readability');

        if (issues.length) {
            const suggestedVerb = startsStrong ? clean.split(/\s+/)[0] : 'Engineered';
            const hints = [];
            if (hasWeak) hints.push(`Replace "${hasWeak}" with a direct verb like "${suggestedVerb}" or "Spearheaded"`);
            else if (!startsStrong) hints.push(`Open with a strong action verb (e.g., "Architected", "Delivered", "Optimized")`);
            if (!hasMetric) hints.push('Add a quantified result (e.g., "reducing time by X%", "serving N+ users", or "saving $Y")');
            tip = hints.join('. ') + '.';
        }
        return { text: clean, strong: issues.length === 0, issues, tip };
    });

    // 5. ATS Parseability & Formatting Diagnostics (15% weight)
    const hasDates = /\b(19|20)\d{2}\b/.test(text);
    const hasFirstPerson = (text.match(/\b(I|me|my|myself)\b/g) || []).length;
    const garbledChars = (text.match(/[□■◆◇]/g) || []).length;
    const goodLength = wordCount >= 250 && wordCount <= 950;
    const parseChecks = [
        { title: 'Text Extraction Quality', status: garbledChars === 0 ? 'pass' : 'fail', note: garbledChars === 0 ? 'Clean UTF-8 text — zero garbled glyphs detected' : `${garbledChars} unreadable character(s) found (avoid custom icon fonts)` },
        { title: 'Email & Phone Parseable', status: (hasEmail && hasPhone) ? 'pass' : 'fail', note: (hasEmail && hasPhone) ? 'Standard email & phone detected cleanly' : 'Include both a standard email address and phone number in plain text' },
        { title: 'Professional Profile Link', status: (hasLinkedIn || hasGitHub) ? 'pass' : 'warn', note: (hasLinkedIn || hasGitHub) ? 'LinkedIn / GitHub / portfolio URL detected' : 'Add LinkedIn or GitHub URL for recruiter verification' },
        { title: 'Word Count & Page Length', status: goodLength ? 'pass' : 'warn', note: `${wordCount} words (~${estPages} page${estPages > 1 ? 's' : ''}). Ideal ATS range: 300–900 words (1–2 pages)` },
        { title: 'Employment Dates Detected', status: hasDates ? 'pass' : 'warn', note: hasDates ? 'Standard 4-digit years detected for timeline parsing' : 'Add clear MM/YYYY – MM/YYYY date ranges' },
        { title: 'No First-Person Pronouns', status: hasFirstPerson === 0 ? 'pass' : 'warn', note: hasFirstPerson === 0 ? 'Objective third-person style throughout' : `Found ${hasFirstPerson} instance(s) of I / me / my — omit pronouns in bullets` },
        { title: 'Buzzword & Cliché Check', status: weakFound.length === 0 ? 'pass' : 'warn', note: weakFound.length === 0 ? 'Zero clichés detected' : `Found ${weakFound.length}: ${weakFound.slice(0, 3).join(', ')}` },
        { title: 'Action-Verb Bullet Ratio', status: bulletAudit.length && bulletAudit.filter((b) => b.strong).length / bulletAudit.length >= 0.5 ? 'pass' : 'warn', note: `${bulletAudit.filter((b) => b.strong).length}/${bulletAudit.length} audited bullets meet full Action + Metric standard` },
    ];
    const parseScore = Math.round(parseChecks.reduce((acc, c) => acc + (c.status === 'pass' ? 100 : (c.status === 'warn' ? 65 : 25)), 0) / parseChecks.length);

    // 6. Writing Clarity Score (10% weight)
    const clarityScore = Math.max(30, Math.min(100, Math.round(
        100 - weakFound.length * 10 - Math.min(hasFirstPerson, 6) * 5 - (goodLength ? 0 : 12)
    )));

    // Final weighted deterministic score (0–100, NO random numbers!)
    const score = Math.max(15, Math.min(100, Math.round(
        keywordScore * 0.35 +
        sectionScore * 0.20 +
        impactScore * 0.20 +
        parseScore * 0.15 +
        clarityScore * 0.10
    )));

    let grade = 'D', verdict = 'Major Optimization Needed';
    if (score >= 90) { grade = 'A+'; verdict = 'Outstanding ATS Match'; }
    else if (score >= 82) { grade = 'A'; verdict = 'Strong ATS Readiness'; }
    else if (score >= 74) { grade = 'B+'; verdict = 'Competitive — Close Small Gaps'; }
    else if (score >= 65) { grade = 'B'; verdict = 'Good Base, Needs Tailoring'; }
    else if (score >= 52) { grade = 'C'; verdict = 'Moderate Match — Add Keywords & Metrics'; }

    // Strengths & Priority Fixes
    const strengths = [];
    const fixes = [];
    if (keywordScore >= 70) strengths.push(`Strong keyword coverage: ${matchedKeywords.length}/${keywords.length} (${keywordScore}%) matched against ${kwSource}.`);
    else fixes.push(`Add missing high-priority keywords (${missingKeywords.slice(0, 5).join(', ')}) naturally in Skills and Experience.`);

    if (metricMatches.length >= 4) strengths.push(`Quantifies impact effectively (${metricMatches.length} measurable results found, e.g., ${metricMatches.slice(0, 3).join(', ')}).`);
    else fixes.push(`Only ${metricMatches.length} quantified metric(s) found — add %, $, time saved, or scale to top bullets.`);

    if (foundVerbs.length >= 5) strengths.push(`Strong action vocabulary (${foundVerbs.slice(0, 5).join(', ')}).`);
    else fixes.push(`Expand action verbs (currently ${foundVerbs.length}) — start each bullet with a strong verb like Engineered, Delivered, or Reduced.`);

    if (foundSecCount >= 5) strengths.push(`Standard ATS section structure (${foundSecCount}/${sections.length} core sections detected).`);
    else fixes.push(`Missing standard sections: ${sections.filter((s) => !s.found).map((s) => s.name).join(', ')}.`);

    if (weakFound.length > 0) fixes.push(`Remove weak clichés: ${weakFound.slice(0, 4).join(', ')}.`);
    if (!hasEmail || !hasPhone) fixes.push('Ensure both email and phone number appear cleanly in the header text.');
    if (!goodLength) fixes.push(`Adjust length (${wordCount} words) closer to the 300–900 word sweet spot.`);
    if (strengths.length === 0) strengths.push('Plain-text content extracted successfully and ready for iterative optimization.');

    return {
        timestamp: new Date().toISOString(),
        fileName: state.fileName || 'Resume',
        roleLabel: jobTitle || $('role-preset').selectedOptions[0].text,
        kwSource,
        score, grade, verdict,
        pillars: [
            { label: 'Keyword Match', score: keywordScore, weight: '35%', color: 'var(--cyan)' },
            { label: 'Sections & Contact', score: sectionScore, weight: '20%', color: 'var(--emerald)' },
            { label: 'Impact & Verbs', score: impactScore, weight: '20%', color: 'var(--indigo)' },
            { label: 'ATS Parseability', score: parseScore, weight: '15%', color: '#38bdf8' },
            { label: 'Clarity & Tone', score: clarityScore, weight: '10%', color: 'var(--amber)' },
        ],
        wordCount, estPages, metricCount: metricMatches.length,
        matchedKeywords, missingKeywords, foundVerbs, weakFound,
        sections, parseChecks, bulletAudit,
        strengths, fixes, rawText: text,
    };
}

/* --------------------------------------------------------------------------
   5. Render Results
   -------------------------------------------------------------------------- */
function animateScore(target) {
    const el = $('score-value');
    const start = 0;
    const duration = 680;
    const t0 = performance.now();
    const tick = (now) => {
        const p = Math.min((now - t0) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(start + (target - start) * eased);
        if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

function renderResults(r) {
    state.simulatedKws = new Set();
    animateScore(r.score);
    $('score-grade').textContent = `Grade ${r.grade}`;
    $('score-verdict').textContent = r.verdict;
    $('score-role-label').textContent = `Target: ${r.roleLabel} • ${r.fileName}`;

    // Score arc color & animation
    const circ = 2 * Math.PI * 58; // 364.42
    const arc = $('gauge-arc');
    arc.style.stroke = r.score >= 80 ? 'var(--emerald)' : (r.score >= 65 ? 'var(--cyan)' : (r.score >= 50 ? 'var(--amber)' : 'var(--rose)'));
    arc.style.strokeDashoffset = circ;
    requestAnimationFrame(() => { arc.style.strokeDashoffset = circ * (1 - r.score / 100); });

    // Delta vs previous scan
    const deltaEl = $('score-delta');
    if (state.prevScore !== null && state.prevScore !== r.score) {
        const diff = r.score - state.prevScore;
        deltaEl.style.display = 'inline-flex';
        deltaEl.className = `score-delta ${diff > 0 ? 'up' : 'down'}`;
        deltaEl.innerHTML = `<i class="fa-solid fa-arrow-${diff > 0 ? 'up' : 'down'}"></i> ${diff > 0 ? '+' : ''}${diff} pts vs last scan`;
    } else {
        deltaEl.style.display = 'none';
    }

    // 5-Pillar Horizontal Bars
    $('pillar-bars').innerHTML = r.pillars.map((p) => `
        <div class="pillar-row">
            <span class="pillar-label">${esc(p.label)} <span class="muted">(${p.weight})</span></span>
            <div class="pillar-track"><div class="pillar-fill" style="width:${p.score}%; background:${p.color};"></div></div>
            <span class="pillar-val">${p.score}%</span>
        </div>
    `).join('');

    // Meta Strip
    $('meta-items').innerHTML = `
        <span class="meta-pill"><i class="fa-solid fa-file-word"></i> ${r.wordCount} words (~${r.estPages}p)</span>
        <span class="meta-pill"><i class="fa-solid fa-key"></i> ${r.matchedKeywords.length}/${r.matchedKeywords.length + r.missingKeywords.length} keywords</span>
        <span class="meta-pill"><i class="fa-solid fa-chart-line"></i> ${r.metricCount} metrics</span>
        <span class="meta-pill"><i class="fa-solid fa-bolt"></i> ${r.foundVerbs.length} action verbs</span>
    `;

    // Overview Tab
    $('executive-summary').innerHTML = `
        Your resume scored <strong>${r.score}/100 (Grade ${esc(r.grade)})</strong> against <strong>${esc(r.kwSource)}</strong> for <strong>${esc(r.roleLabel)}</strong>.
        Matched <strong>${r.matchedKeywords.length}</strong> target keywords, <strong>${r.foundVerbs.length}</strong> strong action verbs, and <strong>${r.metricCount}</strong> measurable impact indicators.
        ${r.missingKeywords.length ? `Top missing keywords to integrate: <strong>${esc(r.missingKeywords.slice(0, 4).join(', '))}</strong>.` : 'Excellent keyword alignment!'}
    `;
    $('strengths-count').textContent = r.strengths.length;
    $('fixes-count').textContent = r.fixes.length;
    $('strengths-list').innerHTML = r.strengths.map((s) => `<li><i class="fa-solid fa-check" style="color:var(--emerald); margin-top:3px;"></i><span>${esc(s)}</span></li>`).join('');
    $('fixes-list').innerHTML = r.fixes.length
        ? r.fixes.map((f, idx) => `
            <li data-fix-idx="${idx}">
                <input type="checkbox" class="fix-chk" aria-label="Mark fix done">
                <span>${esc(f)}</span>
            </li>
        `).join('')
        : '<li><i class="fa-solid fa-sparkles" style="color:var(--emerald); margin-top:3px;"></i><span>Zero critical fixes — ready to apply!</span></li>';

    const updateFixProgress = () => {
        const chks = [...$('fixes-list').querySelectorAll('.fix-chk')];
        const done = chks.filter((c) => c.checked).length;
        const pct = chks.length ? Math.round((done / chks.length) * 100) : 100;
        $('fix-progress-label').textContent = `${done} / ${chks.length} completed`;
        $('fix-progress-fill').style.width = `${pct}%`;
    };
    $('fixes-list').querySelectorAll('li[data-fix-idx]').forEach((li) => {
        const chk = li.querySelector('.fix-chk');
        li.onclick = (e) => {
            if (e.target !== chk) chk.checked = !chk.checked;
            li.classList.toggle('done', chk.checked);
            updateFixProgress();
        };
    });
    updateFixProgress();

    // Keywords Tab + Interactive Live Score Simulator
    const totalKws = r.matchedKeywords.length + r.missingKeywords.length;
    const kwPillarBase = r.pillars[0].score;
    const updateSimReadout = () => {
        const simCnt = state.simulatedKws.size;
        const newKwScore = totalKws ? Math.round(((r.matchedKeywords.length + simCnt) / totalKws) * 100) : kwPillarBase;
        const deltaPts = Math.round((newKwScore - kwPillarBase) * 0.35);
        const projected = Math.min(100, r.score + deltaPts);
        const pill = $('sim-score-pill');
        pill.textContent = simCnt > 0 ? `Projected: ${projected}/100 (+${deltaPts} pts)` : `Current: ${r.score}/100`;
        pill.className = `sim-pill ${simCnt > 0 ? 'boosted' : ''}`;
        $('btn-reset-sim').style.display = simCnt > 0 ? 'inline-flex' : 'none';
    };

    $('tab-kw-badge').textContent = `${r.matchedKeywords.length}/${totalKws}`;
    $('kw-source-note').innerHTML = `Matched against <strong>${esc(r.kwSource)}</strong> (${totalKws} target terms).`;
    $('matched-count').textContent = r.matchedKeywords.length;
    $('missing-count').textContent = r.missingKeywords.length;
    $('verbs-count').textContent = r.foundVerbs.length;
    $('buzz-count').textContent = r.weakFound.length;

    $('matched-chips').innerHTML = r.matchedKeywords.map((k) => `<span class="chip ok">✓ ${esc(k)}</span>`).join('') || '<span class="muted">None matched yet.</span>';
    $('missing-chips').innerHTML = r.missingKeywords.map((k) => `<button type="button" class="chip miss" data-sim-kw="${esc(k)}" title="Click to simulate adding this keyword">+ ${esc(k)}</button>`).join('') || '<span class="muted">Zero missing target keywords!</span>';
    $('verb-chips').innerHTML = r.foundVerbs.map((v) => `<span class="chip verb">${esc(v)}</span>`).join('') || '<span class="muted">Add stronger opening verbs.</span>';
    $('buzz-chips').innerHTML = r.weakFound.map((b) => `<span class="chip warn">⚠ ${esc(b)}</span>`).join('') || '<span class="muted">Clean — no weak clichés detected!</span>';

    $('missing-chips').querySelectorAll('[data-sim-kw]').forEach((btn) => {
        btn.onclick = () => {
            const kw = btn.dataset.simKw;
            if (state.simulatedKws.has(kw)) {
                state.simulatedKws.delete(kw);
                btn.classList.remove('simulated');
                btn.textContent = `+ ${kw}`;
            } else {
                state.simulatedKws.add(kw);
                btn.classList.add('simulated');
                btn.textContent = `✓ ${kw}`;
            }
            updateSimReadout();
        };
    });
    $('btn-reset-sim').onclick = () => {
        state.simulatedKws.clear();
        $('missing-chips').querySelectorAll('[data-sim-kw]').forEach((b) => {
            b.classList.remove('simulated');
            b.textContent = `+ ${b.dataset.simKw}`;
        });
        updateSimReadout();
    };
    updateSimReadout();

    $('btn-copy-missing').onclick = () => {
        navigator.clipboard.writeText(r.missingKeywords.join(', '));
        toast('Copied missing keywords to clipboard!');
    };

    // ATS Checks Tab
    $('section-list').innerHTML = r.sections.map((s) => `
        <div class="check-card">
            <div><strong>${esc(s.name)}</strong><small>${esc(s.detail)}</small></div>
            <span class="status-badge ${s.found ? 'pass' : 'fail'}">${s.found ? 'PASS' : 'MISSING'}</span>
        </div>
    `).join('');
    $('parse-checks-list').innerHTML = r.parseChecks.map((c) => `
        <div class="check-card">
            <div><strong>${esc(c.title)}</strong><small>${esc(c.note)}</small></div>
            <span class="status-badge ${c.status}">${c.status.toUpperCase()}</span>
        </div>
    `).join('');

    // Bullet Audit Tab (real extracted bullets with copyable guidance!)
    $('bullet-audit-list').innerHTML = r.bulletAudit.length
        ? r.bulletAudit.map((b, i) => `
            <div class="bullet-card ${b.strong ? 'strong' : ''}">
                <div class="bullet-head-row">
                    <div class="bullet-orig">${esc(b.text)}</div>
                    <button type="button" class="btn btn-ghost btn-xs" data-copy-bullet="${i}" title="Copy bullet + suggestion"><i class="fa-solid fa-copy"></i></button>
                </div>
                <div class="bullet-tags">
                    ${b.strong
                        ? '<span class="status-badge pass">STRONG BULLET</span>'
                        : b.issues.map((iss) => `<span class="status-badge warn">${esc(iss)}</span>`).join('')}
                </div>
                <div class="bullet-tip"><i class="fa-solid fa-lightbulb"></i> ${esc(b.tip)}</div>
            </div>
        `).join('')
        : '<div class="muted">No bullet lines detected — format experience highlights with leading bullets (<code>-</code> or <code>•</code>) for optimal ATS readability.</div>';
    $('bullet-audit-list').querySelectorAll('[data-copy-bullet]').forEach((btn) => {
        btn.onclick = () => {
            const b = r.bulletAudit[Number(btn.dataset.copyBullet)];
            navigator.clipboard.writeText(`${b.text}\nTip: ${b.tip}`);
            toast('Copied bullet & improvement tip!');
        };
    });

    // Optional Gemini Rewrite Button
    const hasGemini = Boolean(localStorage.getItem('gemini_api_key')) && localStorage.getItem('resume_ai_mode') === 'gemini';
    $('btn-run-ai-rewrites').style.display = hasGemini ? 'inline-flex' : 'none';
    $('btn-run-ai-rewrites').onclick = () => runGeminiRewrites(r);

    // Plain-Text View
    $('parsed-text-preview').textContent = r.rawText;
    $('btn-copy-text').onclick = () => {
        navigator.clipboard.writeText(r.rawText);
        toast('Copied extracted plain text!');
    };

    // Reset & welcome chat
    $('chat-messages').innerHTML = `<div class="msg bot">Scan complete! Your score is <strong>${r.score}/100 (${esc(r.grade)})</strong>. Ask me how to close your keyword gap, strengthen weak bullets, or raise your score above 90.</div>`;

    $('btn-rescan').onclick = () => {
        $('results-section').style.display = 'none';
        $('hero-section').style.display = 'block';
        $('workspace-section').style.display = 'block';
    };
}

/* --------------------------------------------------------------------------
   6. Tabs, Chat, Optional Gemini & Exports
   -------------------------------------------------------------------------- */
function initTabs() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.onclick = () => {
            document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
            btn.classList.add('active');
            $(`tab-${btn.dataset.tab}`).classList.add('active');
        };
    });
}

function initChat() {
    const form = $('chat-form');
    const input = $('chat-input');
    document.querySelectorAll('.chip-btn').forEach((b) => {
        b.onclick = () => { input.value = b.dataset.prompt; form.requestSubmit(); };
    });
    form.onsubmit = async (e) => {
        e.preventDefault();
        const q = input.value.trim();
        if (!q) return;
        input.value = '';
        appendMsg(q, 'user');
        const reply = await buildAssistantReply(q);
        appendMsg(reply, 'bot');
    };
}

function appendMsg(html, kind) {
    const d = document.createElement('div');
    d.className = `msg ${kind}`;
    if (kind === 'user') d.textContent = html;
    else d.innerHTML = html;
    const log = $('chat-messages');
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
}

async function buildAssistantReply(q) {
    const r = state.lastResult;
    if (!r) return 'Run a resume scan first so I can give tailored feedback!';
    const apiKey = localStorage.getItem('gemini_api_key');
    if (apiKey && localStorage.getItem('resume_ai_mode') === 'gemini') {
        try {
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: `You are an expert ATS resume coach. Score: ${r.score}/100. Missing keywords: ${r.missingKeywords.join(', ')}. Weak bullets: ${r.bulletAudit.filter((b) => !b.strong).slice(0, 3).map((b) => b.text).join(' | ')}. Answer concisely:\n${q}` }] }],
                }),
            });
            const data = await resp.json();
            const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (txt) return esc(txt).replace(/\n/g, '<br>');
        } catch (_) { /* Fallback gracefully to local engine */ }
    }

    const ql = q.toLowerCase();
    if (ql.includes('keyword') || ql.includes('missing')) {
        return r.missingKeywords.length
            ? `Your top missing keywords for <strong>${esc(r.roleLabel)}</strong> are: <strong>${esc(r.missingKeywords.slice(0, 6).join(', '))}</strong>. Add the ones you truly have experience with inside your Skills list and 1–2 relevant Experience bullets.`
            : 'Great work — you matched every tracked keyword for this target!';
    }
    if (ql.includes('format') || ql.includes('contact') || ql.includes('parse')) {
        const warns = r.parseChecks.filter((c) => c.status !== 'pass');
        return warns.length
            ? `Formatting items to polish:<br>` + warns.map((w) => `• <strong>${esc(w.title)}:</strong> ${esc(w.note)}`).join('<br>')
            : 'Every ATS parseability & contact check passed cleanly!';
    }
    if (ql.includes('bullet') || ql.includes('weak') || ql.includes('rewrite')) {
        const weak = r.bulletAudit.find((b) => !b.strong);
        return weak
            ? `<strong>Weakest bullet found:</strong><br><em>"${esc(weak.text)}"</em><br><br><strong>How to fix:</strong> ${esc(weak.tip)}`
            : 'All detected bullets already look strong and quantified!';
    }
    if (ql.includes('90') || ql.includes('improve') || ql.includes('score')) {
        return `Fastest path from <strong>${r.score}</strong> toward 90+:<br>` + r.fixes.slice(0, 4).map((f, i) => `${i + 1}. ${esc(f)}`).join('<br>');
    }
    return `Based on your current <strong>${r.score}/100</strong> scan, focus on: <strong>${esc(r.fixes[0] || 'tailoring bullets to the exact job description')}</strong>. Try asking about <em>missing keywords</em>, <em>weakest bullet</em>, or <em>formatting audit</em>.`;
}

async function runGeminiRewrites(r) {
    const apiKey = localStorage.getItem('gemini_api_key');
    const weak = r.bulletAudit.filter((b) => !b.strong).slice(0, 4);
    if (!apiKey || !weak.length) return toast('No weak bullets to rewrite (or API key missing).');
    toast('Generating AI bullet rewrites with Gemini...');
    try {
        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: `Rewrite each weak resume bullet using strong action verbs and placeholder metrics ([X%]) tailored to "${r.roleLabel}". Keep each bullet concise and ATS-friendly:\n` + weak.map((b, i) => `${i + 1}. ${b.text}`).join('\n') }] }],
            }),
        });
        const data = await resp.json();
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response from Gemini.';
        $('optional-ai-box').style.display = 'block';
        $('optional-ai-box').textContent = `AI Bullet Rewrites (Gemini):\n\n${txt}`;
        document.querySelector('.tab-btn[data-tab="overview"]').click();
        toast('AI rewrites added to Executive Audit!');
    } catch (e) {
        toast(`Gemini error: ${e.message}`);
    }
}

/* --------------------------------------------------------------------------
   7. Modals, Local History & Exports
   -------------------------------------------------------------------------- */
function initModals() {
    $('btn-open-history').onclick = () => { renderHistoryList(); $('history-modal').classList.add('open'); };
    $('btn-open-settings').onclick = () => {
        $('gemini-key-input').value = localStorage.getItem('gemini_api_key') || '';
        $('ai-mode-select').value = localStorage.getItem('resume_ai_mode') || 'local';
        $('settings-modal').classList.add('open');
    };
    document.querySelectorAll('[data-close]').forEach((b) => {
        b.onclick = () => $(b.dataset.close).classList.remove('open');
    });
    document.querySelectorAll('.modal').forEach((m) => {
        m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('open'); });
    });
    $('btn-save-settings').onclick = () => {
        const key = $('gemini-key-input').value.trim();
        if (key) localStorage.setItem('gemini_api_key', key);
        else localStorage.removeItem('gemini_api_key');
        localStorage.setItem('resume_ai_mode', $('ai-mode-select').value);
        $('settings-modal').classList.remove('open');
        toast('Settings saved locally!');
    };
    $('btn-clear-key').onclick = () => {
        localStorage.removeItem('gemini_api_key');
        localStorage.setItem('resume_ai_mode', 'local');
        $('gemini-key-input').value = '';
        $('ai-mode-select').value = 'local';
        toast('API key removed.');
    };
    $('btn-clear-history').onclick = () => {
        state.history = [];
        localStorage.removeItem('resume_ai_history');
        renderHistoryList();
        $('history-count').textContent = '0';
        toast('History cleared.');
    };
}

function loadHistory() {
    try { state.history = JSON.parse(localStorage.getItem('resume_ai_history') || '[]'); }
    catch { state.history = []; }
    $('history-count').textContent = String(state.history.length);
}

function saveHistoryEntry(r) {
    state.history.unshift({
        timestamp: r.timestamp, fileName: r.fileName, roleLabel: r.roleLabel,
        score: r.score, grade: r.grade, matched: r.matchedKeywords.length,
        total: r.matchedKeywords.length + r.missingKeywords.length,
    });
    state.history = state.history.slice(0, 15);
    localStorage.setItem('resume_ai_history', JSON.stringify(state.history));
    $('history-count').textContent = String(state.history.length);
}

function renderHistoryList() {
    const el = $('history-list');
    el.innerHTML = state.history.length
        ? state.history.map((h) => `
            <div class="history-item">
                <div>
                    <strong>${esc(h.fileName)}</strong> — <span class="muted">${esc(h.roleLabel)}</span>
                    <div class="muted">${new Date(h.timestamp).toLocaleString()} • ${h.matched}/${h.total} keywords</div>
                </div>
                <div class="history-score">${h.score} <span class="muted" style="font-size:0.75rem;">(${esc(h.grade)})</span></div>
            </div>
        `).join('')
        : '<div class="muted" style="text-align:center; padding:1.5rem;">No scans yet — your past scores will appear here so you can track improvements.</div>';
}

function initExports() {
    $('btn-print-report').onclick = () => window.print();
    $('btn-export-json').onclick = () => {
        if (!state.lastResult) return;
        downloadFile('fresherpulse_ats_report.json', JSON.stringify(state.lastResult, null, 2), 'application/json');
        toast('Downloaded fresherpulse_ats_report.json');
    };
    $('btn-export-md').onclick = () => {
        const r = state.lastResult;
        if (!r) return;
        const md = [
            `# fresherpulse.ai ATS Report — ${r.fileName}`,
            `**Target:** ${r.roleLabel}  `,
            `**ATS Score:** ${r.score}/100 (Grade ${r.grade} — ${r.verdict})  `,
            `**Keyword Source:** ${r.kwSource}`,
            '',
            '## Category Breakdown',
            ...r.pillars.map((p) => `- **${p.label} (${p.weight}):** ${p.score}%`),
            '',
            '## Matched Keywords',
            r.matchedKeywords.join(', ') || 'None',
            '',
            '## Missing Keywords',
            r.missingKeywords.join(', ') || 'None',
            '',
            '## Priority Fixes',
            ...r.fixes.map((f) => `- ${f}`),
        ].join('\n');
        downloadFile('fresherpulse_ats_report.md', md, 'text/markdown');
        toast('Downloaded fresherpulse_ats_report.md');
    };
}

function downloadFile(name, content, type) {
    const blob = new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
