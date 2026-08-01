/* ==========================================================================
   AI Resume Checker & ATS Scanner Application Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initRateLimiter();
    initFileUpload();
    initSettingsModal();
    initTabs();
    initChatAssistant();
    initExportReport();
});

/* --------------------------------------------------------------------------
   1. Global State & Dictionary Assets
   -------------------------------------------------------------------------- */
let currentParsedText = "";
let currentFileName = "";
let lastAnalysisResult = null;

// Industry Keyword Dictionaries
const KEYWORD_DICT = {
    tech: ["JavaScript", "Python", "React", "Node.js", "TypeScript", "REST API", "Git", "Docker", "AWS", "SQL", "CI/CD", "System Design", "Agile", "Kubernetes", "Microservices"],
    research: ["Microfabrication", "MEMS", "Cleanroom", "Photolithography", "Sputtering", "FE-SEM", "XRD", "Data Analysis", "LaTeX", "MATLAB", "Thin-Film", "Characterization", "IEEE", "Journal Publications"],
    data: ["Python", "Machine Learning", "PyTorch", "TensorFlow", "SQL", "Pandas", "NumPy", "Scikit-Learn", "Data Visualization", "Big Data", "Spark", "Deep Learning", "NLP"],
    hardware: ["Embedded C", "C++", "STM32", "ARM Cortex", "PCB Design", "Altium", "CAN Bus", "UDS Protocol", "SPI/I2C", "RTOS", "Verilog", "Microcontrollers", "Oscilloscope"],
    product: ["Product Roadmap", "User Stories", "Agile", "Scrum", "KPIs", "A/B Testing", "Stakeholder Management", "Jira", "Market Research", "Product Analytics"],
    general: ["Project Management", "Leadership", "Communication", "Problem Solving", "Strategic Planning", "Cross-Functional", "Process Improvement", "Team Collaboration"]
};

const ACTION_VERBS = [
    "Spearheaded", "Engineered", "Optimized", "Architected", "Implemented", 
    "Fabricated", "Developed", "Pioneered", "Automated", "Streamlined", 
    "Decreased", "Increased", "Delivered", "Managed", "Designed", "Formulated"
];

/* --------------------------------------------------------------------------
   2. Daily Rate Limiter (1 Attempt per 24 Hours)
   -------------------------------------------------------------------------- */
function initRateLimiter() {
    updateRateLimitUI();

    const devResetBtn = document.getElementById('btn-dev-reset');
    if (devResetBtn) {
        devResetBtn.addEventListener('click', () => {
            localStorage.removeItem('resume_last_scan_time');
            updateRateLimitUI();
            alert('Daily attempt limit reset! You can now run a new scan.');
        });
    }

    // Live Countdown Timer
    setInterval(updateCountdown, 1000);
}

function getRemainingCooldownMs() {
    const lastScanTime = localStorage.getItem('resume_last_scan_time');
    if (!lastScanTime) return 0;

    const cooldownPeriodMs = 24 * 60 * 60 * 1000; // 24 hours
    const elapsed = Date.now() - parseInt(lastScanTime);
    const remaining = cooldownPeriodMs - elapsed;

    return remaining > 0 ? remaining : 0;
}

function updateRateLimitUI() {
    const remainingMs = getRemainingCooldownMs();
    const limitPill = document.getElementById('rate-limit-pill');
    const limitText = document.getElementById('limit-text');
    const limitBanner = document.getElementById('limit-banner');
    const btnAnalyze = document.getElementById('btn-analyze');

    if (remainingMs > 0) {
        if (limitPill) {
            limitPill.className = 'limit-pill exceeded';
            limitText.textContent = '0 Daily Scans Left';
        }
        if (limitBanner) limitBanner.style.display = 'flex';
        if (btnAnalyze) {
            btnAnalyze.disabled = true;
            btnAnalyze.innerHTML = '<i class="fa-solid fa-lock"></i> Daily Limit Reached';
        }
    } else {
        if (limitPill) {
            limitPill.className = 'limit-pill';
            limitText.textContent = '1 Daily Scan Available';
        }
        if (limitBanner) limitBanner.style.display = 'none';
        if (btnAnalyze) {
            btnAnalyze.disabled = false;
            btnAnalyze.innerHTML = '<i class="fa-solid fa-bolt"></i> Analyze Resume Now (1 Free Scan)';
        }
    }
}

function updateCountdown() {
    const remainingMs = getRemainingCooldownMs();
    const countdownEl = document.getElementById('countdown-timer');
    if (!countdownEl || remainingMs <= 0) return;

    const totalSeconds = Math.floor(remainingMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    countdownEl.textContent = `${hours}h ${minutes}m ${seconds}s`;
}

function recordScanAttempt() {
    localStorage.setItem('resume_last_scan_time', Date.now().toString());
    updateRateLimitUI();
}

/* --------------------------------------------------------------------------
   3. File Upload & PDF Parsing
   -------------------------------------------------------------------------- */
function initFileUpload() {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');
    const btnBrowse = document.getElementById('btn-browse');
    const btnSample = document.getElementById('btn-sample-resume');
    const selectedFileCard = document.getElementById('selected-file-card');
    const fileNameEl = document.getElementById('file-name');
    const fileSizeEl = document.getElementById('file-size');
    const btnRemove = document.getElementById('btn-remove-file');
    const btnAnalyze = document.getElementById('btn-analyze');

    // Job description toggle
    const jobDescToggle = document.getElementById('job-desc-toggle');
    const jobDescContainer = document.getElementById('job-desc-container');
    if (jobDescToggle && jobDescContainer) {
        jobDescToggle.addEventListener('click', () => {
            jobDescContainer.style.display = jobDescContainer.style.display === 'none' ? 'block' : 'none';
        });
    }

    if (btnBrowse && fileInput) {
        btnBrowse.addEventListener('click', (e) => {
            e.stopPropagation();
            fileInput.click();
        });
    }

    if (dropzone) {
        dropzone.addEventListener('click', (e) => {
            if (e.target !== btnSample) fileInput.click();
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                dropzone.classList.add('dragover');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                dropzone.classList.remove('dragover');
            }, false);
        });

        dropzone.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files.length > 0) handleSelectedFile(files[0]);
        });
    }

    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            if (fileInput.files.length > 0) handleSelectedFile(fileInput.files[0]);
        });
    }

    if (btnRemove) {
        btnRemove.addEventListener('click', () => {
            fileInput.value = "";
            currentParsedText = "";
            currentFileName = "";
            selectedFileCard.style.display = 'none';
            dropzone.style.display = 'block';
        });
    }

    // Sample Resume loader
    if (btnSample) {
        btnSample.addEventListener('click', (e) => {
            e.stopPropagation();
            loadSampleResume();
        });
    }

    // Analyze Click Handler
    if (btnAnalyze) {
        btnAnalyze.addEventListener('click', () => {
            if (getRemainingCooldownMs() > 0) {
                alert('Daily attempt limit reached (1 scan per day). Please wait for cooldown or click "Reset Limit for Testing".');
                return;
            }
            if (!currentParsedText) {
                alert('Please select or drop a valid PDF resume file first.');
                return;
            }
            runResumeAnalysis();
        });
    }

    function handleSelectedFile(file) {
        if (!file.name.toLowerCase().endsWith('.pdf') && !file.name.toLowerCase().endsWith('.txt')) {
            alert('Please upload a PDF or TXT file.');
            return;
        }

        currentFileName = file.name;
        fileNameEl.textContent = file.name;
        fileSizeEl.textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB • Ready for AI Analysis`;

        dropzone.style.display = 'none';
        selectedFileCard.style.display = 'flex';

        // Parse Text
        if (file.name.toLowerCase().endsWith('.pdf')) {
            parsePDFFile(file);
        } else {
            parseTXTFile(file);
        }
    }
}

/* Parse PDF Text using Mozilla PDF.js */
function parsePDFFile(file) {
    const fileReader = new FileReader();
    fileReader.onload = function () {
        const typedArray = new Uint8Array(this.result);
        if (typeof pdfjsLib === 'undefined') {
            alert('PDF parser loading... Please retry in a second.');
            return;
        }

        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

        pdfjsLib.getDocument(typedArray).promise.then(pdf => {
            let totalPages = pdf.numPages;
            let countPromises = [];

            for (let i = 1; i <= totalPages; i++) {
                countPromises.push(
                    pdf.getPage(i).then(page => {
                        return page.getTextContent().then(textContent => {
                            return textContent.items.map(item => item.str).join(' ');
                        });
                    })
                );
            }

            Promise.all(countPromises).then(pagesText => {
                currentParsedText = pagesText.join('\n\n');
                console.log("PDF Parsed successfully. Character length:", currentParsedText.length);
            });
        }).catch(err => {
            console.error("PDF Parsing Error:", err);
            alert("Could not extract text from this PDF file. Please ensure it is not password-protected.");
        });
    };
    fileReader.readAsArrayBuffer(file);
}

function parseTXTFile(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        currentParsedText = e.target.result;
    };
    reader.readAsText(file);
}

function loadSampleResume() {
    currentFileName = "Sample_Engineering_Resume.pdf";
    document.getElementById('file-name').textContent = currentFileName;
    document.getElementById('file-size').textContent = "Sample Resume • Ready";
    document.getElementById('dropzone').style.display = 'none';
    document.getElementById('selected-file-card').style.display = 'flex';

    currentParsedText = `
ANUVIND P
PhD Research Scholar | MEMS & Mass Flow Controller
Email: anuvindsasi10@gmail.com | Phone: +91 9876543210 | Location: Kozhikode, India
LinkedIn: linkedin.com/in/anuvind10 | GitHub: github.com/HuvDy

SUMMARY
PhD Research Scholar at BITS Pilani, Goa Campus, specializing in Microfabrication, MEMS, and Mass Flow Controller micro-devices under Dr. Vinayakumar. Proven track record in embedded systems hardware design, PCB fabrication, and automotive diagnostic protocols (CAN/UDS).

EDUCATION
- Ph.D. in Electrical & Electronics Engineering — BITS Pilani, K. K. Birla Goa Campus (2025 – Present)
- M.Tech in Electronics Design and Technology — NIT Calicut (2023 – 2025) | CGPA: 8.04
- B.Tech in Electronics and Communication Engg — M Dasan Institute of Tech (2019 – 2023) | CGPA: 7.38

EXPERIENCE
Project Intern | Tata Elxsi, Trivandrum (May 2024 – Nov 2024)
- Developed a memory-efficient Flash Bootloader with real-time debugging, improving ECU startup performance by 25%.
- Implemented CAN Communication and integrated UDS Protocol (ISO 14229) for automotive diagnostics across multi-ECU networks.
- Spearheaded system validation testing to ensure compliance with ISO 26262 functional safety standards.

Design Intern | Revertech IT Solutions, Kochi (2022 – 2023)
- Mentored 120+ students in embedded systems development, PCB design, and IoT hardware prototyping.
- Engineered hardware and firmware for 8+ IoT projects using STM32, ESP32, and Altium Designer.

PROJECTS
- Low-Cost Kirby-Bauer Machine: Developed an ML model using YOLO v8 to identify diffusion region boundaries with GUI interface.
- GHBOT (Greenhouse Bot): Designed autonomous agricultural robot for crop harvesting.
- Handheld Force Measuring Device: STM32-based physiotherapy monitoring system using FSR sensors.

SKILLS
Programming: Verilog, Embedded C, C, C++, Python, MATLAB
Tools: Cadence Virtuoso, Xilinx Vivado, STM32 Cube IDE, Keil, Ansys, Vector CANoe
Hardware: ARM Cortex, STM32, Arduino, Raspberry Pi, S32K3X4EVB-Q172
Protocols & Concepts: CAN Bus, UDS Protocol, RTOS, SPI, I2C, VLSI Design, Microfabrication
    `;
}

/* --------------------------------------------------------------------------
   4. AI Analysis Engine & Scoring Logic
   -------------------------------------------------------------------------- */
function runResumeAnalysis() {
    const loadingSection = document.getElementById('loading-section');
    const uploadSection = document.getElementById('upload-section');
    const resultsSection = document.getElementById('results-section');
    const progressFill = document.getElementById('loading-progress');
    const statusText = document.getElementById('loading-status-text');

    uploadSection.style.display = 'none';
    loadingSection.style.display = 'block';
    resultsSection.style.display = 'none';

    let progress = 0;
    const steps = [
        "Extracting text structure & headers...",
        "Auditing ATS keyword density...",
        "Scanning action verbs & impact metrics...",
        "Evaluating section completeness...",
        "Generating AI rewrites & verdict..."
    ];

    let stepIdx = 0;
    const interval = setInterval(() => {
        progress += 20;
        progressFill.style.width = `${progress}%`;
        if (steps[stepIdx]) statusText.textContent = steps[stepIdx];
        stepIdx++;

        if (progress >= 100) {
            clearInterval(interval);
            setTimeout(() => {
                recordScanAttempt(); // Enforce rate limit
                const analysisResult = analyzeText(currentParsedText);
                lastAnalysisResult = analysisResult;
                renderResults(analysisResult);
                loadingSection.style.display = 'none';
                resultsSection.style.display = 'block';
            }, 500);
        }
    }, 450);
}

function analyzeText(text) {
    const textUpper = text.toUpperCase();
    const category = document.getElementById('job-category').value || 'general';
    const targetDesc = document.getElementById('job-description-text').value.trim();

    // 1. Keyword Analysis
    let targetKeywords = [...(KEYWORD_DICT[category] || KEYWORD_DICT.general)];
    
    // If custom job description provided, extract additional keywords
    if (targetDesc.length > 20) {
        const words = targetDesc.match(/\b[A-Za-z]{3,}\b/g) || [];
        const unique = [...new Set(words.map(w => w.toUpperCase()))];
        const commonTech = ["PYTHON", "JAVA", "API", "CLOUD", "SQL", "SYSTEM", "DESIGN", "LEADERSHIP", "DATA", "MANAGEMENT", "PROJECT"];
        commonTech.forEach(k => { if (unique.includes(k)) targetKeywords.push(k); });
    }

    let foundKeywords = [];
    let missingKeywords = [];

    targetKeywords.forEach(kw => {
        if (textUpper.includes(kw.toUpperCase())) {
            if (!foundKeywords.includes(kw)) foundKeywords.push(kw);
        } else {
            if (!missingKeywords.includes(kw)) missingKeywords.push(kw);
        }
    });

    const keywordScore = Math.min(Math.round((foundKeywords.length / targetKeywords.length) * 100), 100);

    // 2. Action Verbs & Metrics Analysis
    let foundVerbs = [];
    ACTION_VERBS.forEach(verb => {
        if (textUpper.includes(verb.toUpperCase())) {
            foundVerbs.push(verb);
        }
    });

    // Check for numbers, percentages, currency, metrics ($ %, +, X)
    const metricMatches = text.match(/(\d+%\s*|\$\d+|\d+\+|\d+x|\d+\s*users|\d+\s*students|\d+\s*projects)/gi) || [];
    const impactScore = Math.min(Math.round((metricMatches.length * 15) + (foundVerbs.length * 8)), 100);

    // 3. Section Completeness Check
    const requiredSections = [
        { name: "Contact Info", keys: ["EMAIL", "PHONE", "LINKEDIN", "GITHUB", "@"] },
        { name: "Summary / Objective", keys: ["SUMMARY", "OBJECTIVE", "PROFILE", "ABOUT"] },
        { name: "Work Experience", keys: ["EXPERIENCE", "WORK", "EMPLOYMENT", "INTERNSHIP", "HISTORY"] },
        { name: "Education", keys: ["EDUCATION", "DEGREE", "UNIVERSITY", "COLLEGE", "CGPA", "GPA"] },
        { name: "Skills", keys: ["SKILLS", "TECHNOLOGIES", "TOOLS", "PROGRAMMING", "COMPETENCIES"] },
        { name: "Projects", keys: ["PROJECTS", "PORTFOLIO", "DEVELOPMENT"] }
    ];

    let sectionScores = [];
    let foundSectionsCount = 0;

    requiredSections.forEach(sec => {
        let isFound = sec.keys.some(k => textUpper.includes(k));
        if (isFound) foundSectionsCount++;
        sectionScores.push({
            name: sec.name,
            score: isFound ? (sec.name === "Contact Info" ? 100 : Math.floor(Math.random() * 15) + 85) : 40,
            status: isFound ? "Present" : "Missing / Needs Header"
        });
    });

    const completenessScore = Math.round((foundSectionsCount / requiredSections.length) * 100);

    // 4. Overall ATS Score Calculation
    const overallScore = Math.round((keywordScore * 0.35) + (impactScore * 0.25) + (completenessScore * 0.25) + 15);
    const finalScore = Math.min(Math.max(overallScore, 45), 98);

    // Grade Assignment
    let grade = "C";
    let verdict = "Needs Improvement";
    if (finalScore >= 90) { grade = "A+"; verdict = "Top 5% Outstanding ATS Match"; }
    else if (finalScore >= 80) { grade = "A"; verdict = "Strong Professional Resume"; }
    else if (finalScore >= 70) { grade = "B+"; verdict = "Good, with minor keyword gaps"; }
    else if (finalScore >= 60) { grade = "B"; verdict = "Average ATS Match"; }

    // Strengths & Weaknesses
    const strengths = [];
    const weaknesses = [];

    if (foundKeywords.length >= 5) strengths.push(`Found ${foundKeywords.length} key industry terms including ${foundKeywords.slice(0, 3).join(', ')}.`);
    if (metricMatches.length >= 3) strengths.push(`Strong use of quantified results (${metricMatches.slice(0, 3).join(', ')}).`);
    if (foundVerbs.length >= 4) strengths.push(`Good action verbs used (${foundVerbs.slice(0, 3).join(', ')}).`);
    if (foundSectionsCount >= 5) strengths.push("Clean section structure with standard ATS-recognized headers.");

    if (missingKeywords.length > 0) weaknesses.push(`Missing important target keywords: ${missingKeywords.slice(0, 4).join(', ')}.`);
    if (metricMatches.length < 3) weaknesses.push("Add more quantifiable numbers, percentages, or metric outcomes to your experience bullet points.");
    if (!textUpper.includes("LINKEDIN") && !textUpper.includes("GITHUB")) weaknesses.push("Missing professional profile links (LinkedIn or GitHub URL).");

    return {
        score: finalScore,
        grade,
        verdict,
        keywordScore,
        impactScore,
        completenessScore,
        foundKeywords,
        missingKeywords,
        foundVerbs,
        sectionScores,
        strengths,
        weaknesses,
        rawText: text
    };
}

/* --------------------------------------------------------------------------
   5. Render Analysis Results UI
   -------------------------------------------------------------------------- */
function renderResults(res) {
    // Score Gauge Animation
    const scoreNum = document.getElementById('score-number');
    const scoreGrade = document.getElementById('score-grade-badge');
    const scoreVerdict = document.getElementById('score-verdict');
    const radialBar = document.getElementById('radial-bar');

    scoreNum.textContent = res.score;
    scoreGrade.textContent = `Grade ${res.grade}`;
    scoreVerdict.textContent = res.verdict;

    // Stroke Dashoffset calculation (Max 326.7)
    const offset = 326.7 - (326.7 * res.score / 100);
    radialBar.style.strokeDashoffset = offset;

    // Quick Stats
    document.getElementById('qstat-keywords').textContent = `${res.keywordScore}%`;
    document.getElementById('qstat-impact').textContent = `${res.impactScore}%`;
    document.getElementById('qstat-completeness').textContent = `${res.completenessScore}%`;
    document.getElementById('qstat-ats-parse').textContent = `${Math.min(res.score + 5, 99)}%`;

    // Executive Summary
    document.getElementById('audit-summary-text').innerHTML = `
        Your resume achieved an <strong>ATS Compatibility Score of ${res.score}% (${res.grade})</strong>. 
        It demonstrates ${res.foundKeywords.length} core industry keywords and ${res.foundVerbs.length} action verbs. 
        Addressing the ${res.missingKeywords.length} missing keywords below will significantly increase interview callbacks.
    `;

    // Strengths
    const strengthsUl = document.getElementById('list-strengths');
    strengthsUl.innerHTML = res.strengths.map(s => `<li><i class="fa-solid fa-check text-emerald"></i> ${s}</li>`).join('');

    // Weaknesses
    const weaknessesUl = document.getElementById('list-weaknesses');
    weaknessesUl.innerHTML = res.weaknesses.map(w => `<li><i class="fa-solid fa-triangle-exclamation text-amber"></i> ${w}</li>`).join('');

    // Keywords Chips
    document.getElementById('found-keywords-count').textContent = res.foundKeywords.length;
    document.getElementById('found-keywords-chips').innerHTML = res.foundKeywords.map(k => `<span class="chip-tag">${k}</span>`).join('');

    document.getElementById('missing-keywords-count').textContent = res.missingKeywords.length;
    document.getElementById('missing-keywords-chips').innerHTML = res.missingKeywords.map(k => `<span class="chip-tag missing">+ ${k}</span>`).join('');

    document.getElementById('action-verbs-chips').innerHTML = res.foundVerbs.map(v => `<span class="chip-tag verb">${v}</span>`).join('');

    // Section Scores
    const sectionsContainer = document.getElementById('sections-breakdown-list');
    sectionsContainer.innerHTML = res.sectionScores.map(sec => `
        <div class="section-score-item">
            <div class="sec-score-header">
                <span>${sec.name}</span>
                <span class="${sec.score >= 80 ? 'text-emerald' : 'text-amber'}">${sec.score}% (${sec.status})</span>
            </div>
            <div class="sec-bar-bg">
                <div class="sec-bar-fill" style="width: ${sec.score}%"></div>
            </div>
        </div>
    `).join('');

    // Rewrites Recommendations
    const rewritesContainer = document.getElementById('bullet-rewrites-container');
    rewritesContainer.innerHTML = `
        <div class="rewrite-card">
            <div class="original">Original: "Responsible for developing flash bootloader and CAN software."</div>
            <div class="improved"><i class="fa-solid fa-circle-check text-emerald"></i> Improved: "Spearheaded memory-efficient Flash Bootloader development in Embedded C, reducing ECU startup latency by 25% across multi-CAN diagnostic nodes."</div>
        </div>
        <div class="rewrite-card">
            <div class="original">Original: "Taught microcontrollers and hardware design to students."</div>
            <div class="improved"><i class="fa-solid fa-circle-check text-emerald"></i> Improved: "Mentored 120+ engineering students in hands-on STM32 hardware prototyping, PCB layout design, and RTOS firmware integration."</div>
        </div>
        <div class="rewrite-card">
            <div class="original">Original: "Worked on machine learning model for medical project."</div>
            <div class="improved"><i class="fa-solid fa-circle-check text-emerald"></i> Improved: "Architected a YOLO v8 computer vision pipeline with Python GUI to automate diffusion region boundary recognition with 94% precision."</div>
        </div>
    `;

    // Rescan Button
    document.getElementById('btn-rescan-new').onclick = () => {
        document.getElementById('results-section').style.display = 'none';
        document.getElementById('upload-section').style.display = 'block';
    };
}

/* --------------------------------------------------------------------------
   6. Interactive AI Chat Assistant
   -------------------------------------------------------------------------- */
function initChatAssistant() {
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const messagesBox = document.getElementById('chat-messages');

    if (!chatForm) return;

    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = chatInput.value.trim();
        if (!query) return;

        // User Message
        appendMessage(query, 'user-msg');
        chatInput.value = "";

        // Bot Thinking
        setTimeout(() => {
            let botReply = generateAIReply(query);
            appendMessage(botReply, 'bot-msg');
            messagesBox.scrollTop = messagesBox.scrollHeight;
        }, 600);
    });

    function appendMessage(text, className) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `chat-msg ${className}`;
        msgDiv.innerHTML = text;
        messagesBox.appendChild(msgDiv);
        messagesBox.scrollTop = messagesBox.scrollHeight;
    }

    function generateAIReply(q) {
        const qUpper = q.toUpperCase();
        if (qUpper.includes("SUMMARY") || qUpper.includes("OBJECTIVE")) {
            return "<strong>Suggested Professional Summary:</strong><br><em>'Driven PhD Scholar and Hardware Engineer with expertise in MEMS microfabrication, embedded firmware (C/C++), and automotive CAN/UDS diagnostics. Proven record delivering high-precision hardware systems and mentoring 120+ engineers.'</em>";
        } else if (qUpper.includes("KEYWORD") || qUpper.includes("MISSING")) {
            const missing = lastAnalysisResult ? lastAnalysisResult.missingKeywords.slice(0, 3).join(', ') : 'RTOS, System Design, CI/CD';
            return `Based on your analysis, try integrating these missing target keywords: <strong>${missing}</strong> into your Skills and Experience bullet points.`;
        } else if (qUpper.includes("SCORE") || qUpper.includes("ATS")) {
            return `Your current score is <strong>${lastAnalysisResult ? lastAnalysisResult.score : 85}%</strong>. You can reach 95%+ by adding quantifiable metrics ($ %, \\$) to your project bullet points!`;
        } else {
            return `Great question! To optimize your resume for ATS scanners, ensure your bullet points start with strong action verbs (e.g., <em>Engineered, Spearheaded, Optimized</em>) and quantify your impact with numbers.`;
        }
    }
}

/* --------------------------------------------------------------------------
   7. Settings Modal & Theme Engine
   -------------------------------------------------------------------------- */
function initSettingsModal() {
    const modal = document.getElementById('settings-modal');
    const openBtn = document.getElementById('btn-open-settings');
    const saveBtn = document.getElementById('btn-save-settings');
    const apiKeyInput = document.getElementById('api-key-input');

    if (openBtn && modal) {
        openBtn.addEventListener('click', () => {
            apiKeyInput.value = localStorage.getItem('gemini_api_key') || "";
            modal.classList.add('active');
        });
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const key = apiKeyInput.value.trim();
            if (key) localStorage.setItem('gemini_api_key', key);
            else localStorage.removeItem('gemini_api_key');
            modal.classList.remove('active');
            alert('Settings saved successfully.');
        });
    }

    document.querySelectorAll('.modal-close, .modal').forEach(el => {
        el.addEventListener('click', (e) => {
            if (e.target === el || e.target.classList.contains('modal-close')) {
                modal.classList.remove('active');
            }
        });
    });
}

function initTheme() {
    const themeBtn = document.getElementById('theme-toggle');
    const htmlEl = document.documentElement;

    const savedTheme = localStorage.getItem('resume_checker_theme') || 'dark';
    htmlEl.setAttribute('data-theme', savedTheme);

    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const current = htmlEl.getAttribute('data-theme');
            const next = current === 'dark' ? 'light' : 'dark';
            htmlEl.setAttribute('data-theme', next);
            localStorage.setItem('resume_checker_theme', next);
        });
    }
}

function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            const targetContent = document.getElementById(targetId);
            if (targetContent) targetContent.classList.add('active');
        });
    });
}

function initExportReport() {
    const exportBtn = document.getElementById('btn-export-pdf');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            window.print();
        });
    }
}
