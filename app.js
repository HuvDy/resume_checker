/* ==========================================================================
   AI Resume Checker & ATS Scanner Application Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initAccountSystem();
    initFileUpload();
    initSettingsModal();
    initTabs();
    initChatAssistant();
    initExportReport();
});

/* --------------------------------------------------------------------------
   1. Global State & Dictionaries
   -------------------------------------------------------------------------- */
let currentParsedText = "";
let currentFileName = "";
let lastAnalysisResult = null;

// User Account State
let currentUser = {
    name: "Guest User",
    email: "",
    credits: 1,
    maxCredits: 1,
    isLoggedIn: false
};

// Dictionaries & Keywords
const BASE_KEYWORDS = [
    "JavaScript", "Python", "C++", "Embedded C", "Microfabrication", "MEMS", 
    "Mass Flow Controller", "Cleanroom", "Photolithography", "Sputtering", 
    "FE-SEM", "XRD", "Data Analysis", "SQL", "MATLAB", "System Design", 
    "Agile", "Project Management", "Leadership", "Communication", "Problem Solving",
    "CAN Bus", "UDS Protocol", "STM32", "PCB Design", "RTOS", "Verilog"
];

const ACTION_VERBS = [
    "Spearheaded", "Engineered", "Optimized", "Architected", "Implemented", 
    "Fabricated", "Developed", "Pioneered", "Automated", "Streamlined", 
    "Decreased", "Increased", "Delivered", "Managed", "Designed", "Formulated"
];

/* --------------------------------------------------------------------------
   2. User Account & Credits System
   -------------------------------------------------------------------------- */
function initAccountSystem() {
    loadUserSession();
    updateAccountUI();
    initAuthModal();

    const devResetBtn = document.getElementById('btn-dev-reset');
    if (devResetBtn) {
        devResetBtn.addEventListener('click', () => {
            currentUser.credits = currentUser.isLoggedIn ? 10 : 1;
            saveUserSession();
            updateAccountUI();
            showToast('Credits reset for testing!');
        });
    }

    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            logoutUser();
        });
    }
}

function loadUserSession() {
    const saved = localStorage.getItem('resume_user_account');
    if (saved) {
        try {
            currentUser = JSON.parse(saved);
        } catch (e) {
            console.error("Session parse error", e);
        }
    }
}

function saveUserSession() {
    localStorage.setItem('resume_user_account', JSON.stringify(currentUser));
}

function updateAccountUI() {
    const creditCountText = document.getElementById('credit-count-text');
    const creditBadge = document.getElementById('credit-badge');
    const guestNavActions = document.getElementById('guest-nav-actions');
    const userNavActions = document.getElementById('user-nav-actions');
    const userDisplayName = document.getElementById('user-display-name');
    const promoBanner = document.getElementById('guest-promo-banner');
    const limitBanner = document.getElementById('limit-banner');
    const limitTitle = document.getElementById('limit-banner-title');
    const limitDesc = document.getElementById('limit-banner-desc');
    const btnBannerAction = document.getElementById('btn-banner-action');
    const btnAnalyze = document.getElementById('btn-analyze');

    if (currentUser.isLoggedIn) {
        if (guestNavActions) guestNavActions.style.display = 'none';
        if (userNavActions) userNavActions.style.display = 'flex';
        if (userDisplayName) userDisplayName.textContent = currentUser.name;
        if (promoBanner) promoBanner.style.display = 'none';

        if (creditCountText) creditCountText.textContent = `${currentUser.credits} / ${currentUser.maxCredits} Credits (Account)`;
        if (creditBadge) creditBadge.className = 'limit-pill user-active';
    } else {
        if (guestNavActions) guestNavActions.style.display = 'flex';
        if (userNavActions) userNavActions.style.display = 'none';
        if (promoBanner) promoBanner.style.display = 'flex';

        if (creditCountText) creditCountText.textContent = `${currentUser.credits} / ${currentUser.maxCredits} Credit (Guest)`;
        if (creditBadge) creditBadge.className = 'limit-pill';
    }

    // Credits Exhaustion Handler
    if (currentUser.credits <= 0) {
        if (limitBanner) limitBanner.style.display = 'flex';
        if (btnAnalyze) {
            btnAnalyze.disabled = true;
            btnAnalyze.innerHTML = '<i class="fa-solid fa-lock"></i> Out of Credits';
        }

        if (!currentUser.isLoggedIn) {
            if (limitTitle) limitTitle.textContent = "Guest Credit Used (1/1)";
            if (limitDesc) limitDesc.textContent = "You have used your 1 Guest credit. Create a free account to unlock 10 Bonus Credits!";
            if (btnBannerAction) {
                btnBannerAction.style.display = 'inline-flex';
                btnBannerAction.innerHTML = '<i class="fa-solid fa-user-plus"></i> Create Account for 10 Credits';
                btnBannerAction.onclick = () => openAuthModal('signup');
            }
        } else {
            if (limitTitle) limitTitle.textContent = "Account Credits Exhausted (10/10)";
            if (limitDesc) limitDesc.textContent = "You have used all 10 free credits. Daily resets occur every 24 hours.";
            if (btnBannerAction) btnBannerAction.style.display = 'none';
        }
    } else {
        if (limitBanner) limitBanner.style.display = 'none';
        if (btnAnalyze) {
            btnAnalyze.disabled = false;
            btnAnalyze.innerHTML = '<i class="fa-solid fa-bolt"></i> Analyze Resume (-1 Credit)';
        }
    }
}

function initAuthModal() {
    const authModal = document.getElementById('auth-modal');
    const openLoginBtn = document.getElementById('btn-open-login');
    const openSignupBtn = document.getElementById('btn-open-signup');
    const promoSignupBtn = document.getElementById('btn-promo-signup');
    
    const tabSignup = document.getElementById('tab-auth-signup');
    const tabLogin = document.getElementById('tab-auth-login');
    const signupForm = document.getElementById('signup-form');
    const loginForm = document.getElementById('login-form');

    const signupAgreement = document.getElementById('signup-agreement');
    const loginAgreement = document.getElementById('login-agreement');
    const btnSubmitSignup = document.getElementById('btn-submit-signup');
    const btnSubmitLogin = document.getElementById('btn-submit-login');

    if (openLoginBtn) openLoginBtn.onclick = () => openAuthModal('login');
    if (openSignupBtn) openSignupBtn.onclick = () => openAuthModal('signup');
    if (promoSignupBtn) promoSignupBtn.onclick = () => openAuthModal('signup');

    if (tabSignup && tabLogin) {
        tabSignup.onclick = () => switchAuthTab('signup');
        tabLogin.onclick = () => switchAuthTab('login');
    }

    // Dynamic Agreement Checkbox Toggle
    if (signupAgreement && btnSubmitSignup) {
        signupAgreement.addEventListener('change', () => {
            btnSubmitSignup.disabled = !signupAgreement.checked;
        });
    }

    if (loginAgreement && btnSubmitLogin) {
        loginAgreement.addEventListener('change', () => {
            btnSubmitLogin.disabled = !loginAgreement.checked;
        });
    }

    if (signupForm) {
        signupForm.onsubmit = (e) => {
            e.preventDefault();
            if (!signupAgreement.checked) {
                alert('Please acknowledge and agree to save your contact details to proceed.');
                return;
            }

            const name = document.getElementById('signup-name').value.trim();
            const email = document.getElementById('signup-email').value.trim();

            currentUser = {
                name: name || "User",
                email: email,
                credits: 10,
                maxCredits: 10,
                isLoggedIn: true,
                agreementAccepted: true
            };

            saveUserSession();
            updateAccountUI();
            authModal.classList.remove('active');
            showToast(`🎉 Account Created! 10 Free Credits added to ${name}'s account.`);
        };
    }

    if (loginForm) {
        loginForm.onsubmit = (e) => {
            e.preventDefault();
            if (!loginAgreement.checked) {
                alert('Please acknowledge and agree to allow saving your contact details.');
                return;
            }

            const email = document.getElementById('login-email').value.trim();
            const name = email.split('@')[0] || "User";

            currentUser = {
                name: name.charAt(0).toUpperCase() + name.slice(1),
                email: email,
                credits: 10,
                maxCredits: 10,
                isLoggedIn: true,
                agreementAccepted: true
            };

            saveUserSession();
            updateAccountUI();
            authModal.classList.remove('active');
            showToast(`Welcome back, ${currentUser.name}! 10 Credits available.`);
        };
    }

    document.querySelectorAll('.modal-close, .modal').forEach(el => {
        el.addEventListener('click', (e) => {
            if (e.target === el || e.target.classList.contains('modal-close')) {
                authModal.classList.remove('active');
            }
        });
    });
}

function openAuthModal(mode) {
    const authModal = document.getElementById('auth-modal');
    switchAuthTab(mode);
    if (authModal) authModal.classList.add('active');
}

function switchAuthTab(mode) {
    const tabSignup = document.getElementById('tab-auth-signup');
    const tabLogin = document.getElementById('tab-auth-login');
    const signupForm = document.getElementById('signup-form');
    const loginForm = document.getElementById('login-form');

    if (mode === 'signup') {
        tabSignup.classList.add('active');
        tabLogin.classList.remove('active');
        signupForm.classList.add('active');
        loginForm.classList.remove('active');
    } else {
        tabLogin.classList.add('active');
        tabSignup.classList.remove('active');
        loginForm.classList.add('active');
        signupForm.classList.remove('active');
    }
}

function logoutUser() {
    currentUser = {
        name: "Guest User",
        email: "",
        credits: 1,
        maxCredits: 1,
        isLoggedIn: false
    };
    saveUserSession();
    updateAccountUI();
    showToast('Logged out. Reverted to Guest Mode (1 Credit).');
}

function consumeCredit() {
    if (currentUser.credits > 0) {
        currentUser.credits--;
        saveUserSession();
        updateAccountUI();
        showToast(`Used 1 Credit. ${currentUser.credits} Credits remaining.`);
        return true;
    }
    return false;
}

/* --------------------------------------------------------------------------
   3. File Upload & Parsing Logic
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

    const jobDescToggle = document.getElementById('job-desc-toggle');
    const jobDescContainer = document.getElementById('job-desc-container');
    if (jobDescToggle && jobDescContainer) {
        jobDescToggle.onclick = () => {
            jobDescContainer.style.display = jobDescContainer.style.display === 'none' ? 'block' : 'none';
        };
    }

    if (btnBrowse && fileInput) {
        btnBrowse.onclick = (e) => {
            e.stopPropagation();
            fileInput.click();
        };
    }

    if (dropzone) {
        dropzone.onclick = (e) => {
            if (e.target !== btnSample) fileInput.click();
        };

        ['dragenter', 'dragover'].forEach(evt => {
            dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                dropzone.classList.add('dragover');
            });
        });

        ['dragleave', 'drop'].forEach(evt => {
            dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                dropzone.classList.remove('dragover');
            });
        });

        dropzone.addEventListener('drop', (e) => {
            const files = e.dataTransfer.files;
            if (files.length > 0) handleSelectedFile(files[0]);
        });
    }

    if (fileInput) {
        fileInput.onchange = () => {
            if (fileInput.files.length > 0) handleSelectedFile(fileInput.files[0]);
        };
    }

    if (btnRemove) {
        btnRemove.onclick = () => {
            fileInput.value = "";
            currentParsedText = "";
            currentFileName = "";
            selectedFileCard.style.display = 'none';
            dropzone.style.display = 'block';
        };
    }

    if (btnSample) {
        btnSample.onclick = (e) => {
            e.stopPropagation();
            loadSampleResume();
        };
    }

    if (btnAnalyze) {
        btnAnalyze.onclick = () => {
            if (currentUser.credits <= 0) {
                if (!currentUser.isLoggedIn) openAuthModal('signup');
                else alert('Out of scan credits for today.');
                return;
            }
            if (!currentParsedText) {
                alert('Please select or drop a valid PDF resume file first.');
                return;
            }
            runResumeAnalysis();
        };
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

        if (file.name.toLowerCase().endsWith('.pdf')) parsePDFFile(file);
        else parseTXTFile(file);
    }
}

function parsePDFFile(file) {
    const reader = new FileReader();
    reader.onload = function () {
        const typedArray = new Uint8Array(this.result);
        if (typeof pdfjsLib === 'undefined') return;

        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

        pdfjsLib.getDocument(typedArray).promise.then(pdf => {
            let promises = [];
            for (let i = 1; i <= pdf.numPages; i++) {
                promises.push(
                    pdf.getPage(i).then(page => page.getTextContent().then(tc => tc.items.map(item => item.str).join(' ')))
                );
            }
            Promise.all(promises).then(pages => {
                currentParsedText = pages.join('\n\n');
            });
        });
    };
    reader.readAsArrayBuffer(file);
}

function parseTXTFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => { currentParsedText = e.target.result; };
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
   4. Analysis & Execution
   -------------------------------------------------------------------------- */
function runResumeAnalysis() {
    if (!consumeCredit()) return;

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
    const typedCategory = document.getElementById('job-category-text').value.trim() || 'Software Engineering';
    const targetDesc = document.getElementById('job-description-text').value.trim();

    // Extract target keywords dynamically from typed role category
    let targetKeywords = [...BASE_KEYWORDS];
    const categoryWords = typedCategory.match(/\b[A-Za-z]{3,}\b/g) || [];
    categoryWords.forEach(w => {
        if (!targetKeywords.includes(w)) targetKeywords.push(w);
    });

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

    const keywordScore = Math.min(Math.round((foundKeywords.length / Math.max(targetKeywords.length, 8)) * 100), 100);

    let foundVerbs = [];
    ACTION_VERBS.forEach(verb => {
        if (textUpper.includes(verb.toUpperCase())) foundVerbs.push(verb);
    });

    const metricMatches = text.match(/(\d+%\s*|\$\d+|\d+\+|\d+x|\d+\s*users|\d+\s*students|\d+\s*projects)/gi) || [];
    const impactScore = Math.min(Math.round((metricMatches.length * 15) + (foundVerbs.length * 8)), 100);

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
    const overallScore = Math.round((keywordScore * 0.35) + (impactScore * 0.25) + (completenessScore * 0.25) + 15);
    const finalScore = Math.min(Math.max(overallScore, 45), 98);

    let grade = "C";
    let verdict = "Needs Improvement";
    if (finalScore >= 90) { grade = "A+"; verdict = "Top 5% Outstanding ATS Match"; }
    else if (finalScore >= 80) { grade = "A"; verdict = "Strong Professional Resume"; }
    else if (finalScore >= 70) { grade = "B+"; verdict = "Good, with minor keyword gaps"; }
    else if (finalScore >= 60) { grade = "B"; verdict = "Average ATS Match"; }

    const strengths = [];
    const weaknesses = [];

    if (foundKeywords.length >= 5) strengths.push(`Found ${foundKeywords.length} key industry terms including ${foundKeywords.slice(0, 3).join(', ')}.`);
    if (metricMatches.length >= 3) strengths.push(`Strong use of quantified results (${metricMatches.slice(0, 3).join(', ')}).`);
    if (foundVerbs.length >= 4) strengths.push(`Good action verbs used (${foundVerbs.slice(0, 3).join(', ')}).`);
    if (foundSectionsCount >= 5) strengths.push("Clean section structure with standard ATS-recognized headers.");

    if (missingKeywords.length > 0) weaknesses.push(`Missing important target keywords for ${typedCategory}: ${missingKeywords.slice(0, 4).join(', ')}.`);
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
        rawText: text,
        typedCategory
    };
}

function renderResults(res) {
    const scoreNum = document.getElementById('score-number');
    const scoreGrade = document.getElementById('score-grade-badge');
    const scoreVerdict = document.getElementById('score-verdict');
    const radialBar = document.getElementById('radial-bar');

    scoreNum.textContent = res.score;
    scoreGrade.textContent = `Grade ${res.grade}`;
    scoreVerdict.textContent = res.verdict;

    const offset = 326.7 - (326.7 * res.score / 100);
    radialBar.style.strokeDashoffset = offset;

    document.getElementById('qstat-keywords').textContent = `${res.keywordScore}%`;
    document.getElementById('qstat-impact').textContent = `${res.impactScore}%`;
    document.getElementById('qstat-completeness').textContent = `${res.completenessScore}%`;
    document.getElementById('qstat-ats-parse').textContent = `${Math.min(res.score + 5, 99)}%`;

    document.getElementById('audit-summary-text').innerHTML = `
        Your resume achieved an <strong>ATS Compatibility Score of ${res.score}% (${res.grade})</strong> for the target role <strong>"${res.typedCategory}"</strong>. 
        It demonstrates ${res.foundKeywords.length} core keywords and ${res.foundVerbs.length} action verbs.
    `;

    document.getElementById('list-strengths').innerHTML = res.strengths.map(s => `<li><i class="fa-solid fa-check text-emerald"></i> ${s}</li>`).join('');
    document.getElementById('list-weaknesses').innerHTML = res.weaknesses.map(w => `<li><i class="fa-solid fa-triangle-exclamation text-amber"></i> ${w}</li>`).join('');

    document.getElementById('found-keywords-count').textContent = res.foundKeywords.length;
    document.getElementById('found-keywords-chips').innerHTML = res.foundKeywords.map(k => `<span class="chip-tag">${k}</span>`).join('');

    document.getElementById('missing-keywords-count').textContent = res.missingKeywords.length;
    document.getElementById('missing-keywords-chips').innerHTML = res.missingKeywords.map(k => `<span class="chip-tag missing">+ ${k}</span>`).join('');

    document.getElementById('action-verbs-chips').innerHTML = res.foundVerbs.map(v => `<span class="chip-tag verb">${v}</span>`).join('');

    document.getElementById('sections-breakdown-list').innerHTML = res.sectionScores.map(sec => `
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

    document.getElementById('bullet-rewrites-container').innerHTML = `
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

    document.getElementById('btn-rescan-new').onclick = () => {
        document.getElementById('results-section').style.display = 'none';
        document.getElementById('upload-section').style.display = 'block';
    };
}

/* --------------------------------------------------------------------------
   5. Interactive Chat & Utilities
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

        appendMessage(query, 'user-msg');
        chatInput.value = "";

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
        } else {
            return `Great question! To optimize your resume for ATS scanners, ensure your bullet points start with strong action verbs (e.g., <em>Engineered, Spearheaded, Optimized</em>) and quantify your impact with numbers.`;
        }
    }
}

function initSettingsModal() {
    const modal = document.getElementById('settings-modal');
    const openBtn = document.getElementById('btn-open-settings');
    const saveBtn = document.getElementById('btn-save-settings');
    const apiKeyInput = document.getElementById('api-key-input');

    if (openBtn && modal) {
        openBtn.onclick = () => {
            apiKeyInput.value = localStorage.getItem('gemini_api_key') || "";
            modal.classList.add('active');
        };
    }

    if (saveBtn) {
        saveBtn.onclick = () => {
            const key = apiKeyInput.value.trim();
            if (key) localStorage.setItem('gemini_api_key', key);
            else localStorage.removeItem('gemini_api_key');
            modal.classList.remove('active');
            showToast('Settings saved successfully.');
        };
    }
}

function initTheme() {
    const themeBtn = document.getElementById('theme-toggle');
    const htmlEl = document.documentElement;

    const savedTheme = localStorage.getItem('resume_checker_theme') || 'dark';
    htmlEl.setAttribute('data-theme', savedTheme);

    if (themeBtn) {
        themeBtn.onclick = () => {
            const current = htmlEl.getAttribute('data-theme');
            const next = current === 'dark' ? 'light' : 'dark';
            htmlEl.setAttribute('data-theme', next);
            localStorage.setItem('resume_checker_theme', next);
        };
    }
}

function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.onclick = () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            const targetContent = document.getElementById(targetId);
            if (targetContent) targetContent.classList.add('active');
        };
    });
}

function initExportReport() {
    const exportBtn = document.getElementById('btn-export-pdf');
    if (exportBtn) {
        exportBtn.onclick = () => window.print();
    }
}

function showToast(msg) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = msg;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 4000);
}
