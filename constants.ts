@import "tailwindcss";

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
}

@layer utilities {
  .custom-scrollbar::-webkit-scrollbar {
    width: 4px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: #27272a;
    border-radius: 10px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: #3f3f46;
  }
}

/* Fix for PDF generation oklch color parsing error (compatibility fallback) */
.pdf-content {
  background-color: #ffffff !important;
  color: #000000 !important;
}

.pdf-content .text-zinc-500 { color: #71717a !important; }
.pdf-content .text-zinc-400 { color: #a1a1aa !important; }
.pdf-content .text-zinc-600 { color: #52525b !important; }
.pdf-content .bg-zinc-50 { background-color: #fafafa !important; }
.pdf-content .border-zinc-100 { border-color: #f4f4f5 !important; }
.pdf-content .border-zinc-200 { border-color: #e4e4e7 !important; }
.pdf-content .border-zinc-300 { border-color: #d4d4d8 !important; }
.pdf-content .text-purple-600 { color: #9333ea !important; }
.pdf-content .text-purple-400 { color: #c084fc !important; }
.pdf-content .bg-purple-50 { background-color: #faf5ff !important; }
.pdf-content .border-purple-100 { border-color: #f3e8ff !important; }
.pdf-content .text-emerald-600 { color: #059669 !important; }
.pdf-content .text-emerald-400 { color: #34d399 !important; }
.pdf-content .bg-emerald-50 { background-color: #ecfdf5 !important; }
.pdf-content .border-emerald-100 { border-color: #d1fae5 !important; }
