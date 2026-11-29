# NotebookLM Book Splitter 📚✂️

**تقسیم هوشمند کتاب‌های حجیم PDF برای مطالعه عمیق و مرحله‌به‌مرحله در Google NotebookLM**

A **100% client-side, zero-server** web app built for professors, researchers, and students who want to study 500-page PDF books chapter-by-chapter in **Google NotebookLM** without NotebookLM compressing the whole book into 15 slides.

## Features / امکانات
- **Zero installation (Mac & Windows)**: Runs directly in any modern browser on GitHub Pages — no Python, no VS Code, no `.exe`/`.dmg` security warnings.
- **100% Private**: PDF parsing and splitting happen locally inside the user's browser (`pdfjs-dist` + `pdf-lib` + `jszip`). Books are never uploaded to any third-party server.
- **Smart Chapter Detection**:
  1. **Instant PDF Bookmarks** (no API key needed)
  2. **Gemini AI Chapters & Topic Splitting** (BYOK free Gemini API key, including **Gemini Vision** fallback for scanned TOCs!)
  3. **Fixed Page Chunks** + 1-click **Split long chapters (> 35 pages)**
- **Bilingual UI**: Full **Persian (RTL)** and **English (LTR)** support.
- **NotebookLM-Ready ZIP Export**: Numbered chapter PDFs (`01_Chapter_1.pdf`, ...) plus a ready-to-copy `00_NotebookLM_Study_Prompts.txt` guide.

## Local Development
```bash
npm install
npm run dev
```

## Deploy Free on GitHub Pages
1. Push this repository to GitHub (`main` branch).
2. In your repository **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) automatically builds and publishes the live site!
