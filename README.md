# fresherpulse.ai — Free ATS Score Checker & Resume Optimizer

<p align="left">
  <img src="logo.svg" alt="fresherpulse.ai logo" width="64" height="64">
</p>

**Live Demo:** https://huvdy.github.io/resume_checker/

**fresherpulse.ai** is a modern, interactive, **100% client-side** ATS Resume Score Checker built with vanilla HTML, CSS, and JavaScript. No accounts, no credit limits, and zero server uploads — every PDF, DOCX, TXT, or pasted resume is parsed directly inside your browser.

## Features

- **System / Light / Dark Theme Switcher**: Automatically follows your OS theme (`prefers-color-scheme`) with live updates, plus manual Light & Dark toggles.
- **Multi-Format Parsing**: Drag-and-drop **PDF** (line-preserving PDF.js), **DOCX** (Mammoth.js), **TXT**, or **Paste Text**.
- **Real Job Description Keyword Matcher + Live Score Simulator**: Extracts required technical skills, acronyms, and repeated domain terms from any job posting (with 8 role presets). Click any **missing keyword chip** to preview your projected ATS score boost in real time!
- **Weighted, Deterministic 0–100 ATS Score**:
  - **Keyword Match (35%)**
  - **Sections & Contact Completeness (20%)**
  - **Impact Metrics & Action Verbs (20%)**
  - **ATS Parseability & Formatting Diagnostics (15%)**
  - **Clarity & Tone (10%)**
- **Interactive Action Checklist**: Tick off Priority Fixes directly inside Executive Audit and track your completion progress bar.
- **Dynamic Bullet-Point Audit**: Audits actual bullets from your resume with one-click copy of improvement guidance.
- **ATS Parsed Plain-Text Preview, Scan History & Exports**: Track score improvements locally (`localStorage`) and export to **Print/PDF**, **Markdown (`.md`)**, or **JSON**.
- **Optional Gemini AI Integration**: Optionally supply your own Google Gemini API key locally in Settings for AI-generated bullet rewrites.

## Run Locally

Open `index.html` in any modern browser — no build step required.
