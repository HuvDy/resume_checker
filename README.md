# ResumeAI — Free ATS Score Checker & Resume Optimizer

**Live Demo:** https://huvdy.github.io/resume_checker/

A modern, privacy-first, **100% client-side** ATS Resume Score Checker and optimizer built with vanilla HTML, CSS, and JavaScript. No accounts, no credit limits, and zero server uploads — every PDF, DOCX, TXT, or pasted resume is parsed directly inside your browser.

## Features

- **Multi-Format Parsing**: Drag-and-drop **PDF** (with Y-coordinate line preservation via PDF.js), **DOCX** (Mammoth.js), **TXT**, or **Paste Text**.
- **Real Job Description Keyword Matcher**: Extracts required technical skills, acronyms, and repeated domain keywords from any pasted job posting — plus 8 curated role profiles when no JD is provided.
- **Weighted, Deterministic 0–100 ATS Score**:
  - **Keyword Match (35%)**
  - **Sections & Contact Completeness (20%)**
  - **Impact Metrics & Action Verbs (20%)**
  - **ATS Parseability & Formatting Diagnostics (15%)**
  - **Clarity & Tone (10%)**
- **Executive Audit Dashboard**: Animated radial gauge, 5-pillar horizontal bars, score delta vs. previous scan, strengths & priority fixes.
- **Dynamic Bullet-Point Audit**: Audits actual bullets extracted from your uploaded resume and flags weak phrases, missing verbs, missing metrics, and overly long lines.
- **ATS Parsed Plain-Text Preview**: Inspect the exact text an Applicant Tracking System reads.
- **Local Scan History & Exports**: Track score improvements across edits (`localStorage`) and export reports to **Print/PDF**, **Markdown (`.md`)**, or **JSON**.
- **Optional Gemini AI Integration**: Add your own Google Gemini API key locally in Settings for AI-generated bullet rewrites and coaching (works completely without any key by default).
- **Light & Dark Theme** with responsive desktop/mobile layout.

## Run Locally

Just open `index.html` in any modern browser — no build step required.
