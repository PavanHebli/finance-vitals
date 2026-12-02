"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { plainMath } from "@vitals/shared";

// Shows AI-written text (story, chat): Markdown for bold and lists, with any
// LaTeX math turned into plain math first (see packages/shared/src/aiText.ts).
// Use this everywhere the AI's words appear, so they all look the same.
export function AiText({ text }: { text: string }) {
  return <ReactMarkdown remarkPlugins={[remarkGfm]}>{plainMath(text)}</ReactMarkdown>;
}
