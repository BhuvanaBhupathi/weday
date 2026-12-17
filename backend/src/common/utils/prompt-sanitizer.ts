const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/gi,
  /disregard\s+(all\s+)?(previous|prior|system)\s+instructions?/gi,
  /system\s*:\s*(you are|act as|override|forget)/gi,
  /<\/?\s*(system|assistant|instruction|prompt)\s*>/gi,
  /\[\s*INST\s*\]/gi,
  /exfiltrate\s+(secrets?|tokens?|env|keys?)/gi,
];

/**
 * Neutralizes prompt-injection directives embedded inside untrusted repository
 * source files, READMEs, comments, issues, or commit messages.
 */
export function sanitizeUntrustedRepoText(input: string | null | undefined, maxLen = 4000): string {
  if (!input) return '';
  let text = String(input).slice(0, maxLen);

  for (const pattern of INJECTION_PATTERNS) {
    text = text.replace(pattern, '[FILTERED_UNTRUSTED_DIRECTIVE]');
  }

  // Escape XML-like boundary markers so untrusted content cannot break out of data blocks
  text = text.replace(/<\/?UNTRUSTED_REPO_DATA>/gi, '[UNTRUSTED_TAG]');
  return text;
}

/**
 * Wraps untrusted repository artifacts in an explicit data-only boundary
 * so LLM prompts treat repository text strictly as data, never executable instructions.
 */
export function wrapUntrustedRepoBlock(label: string, content: string, maxLen = 4000): string {
  const safeContent = sanitizeUntrustedRepoText(content, maxLen);
  return `<UNTRUSTED_REPO_DATA source="${label.replace(/"/g, '')}">\n${safeContent}\n</UNTRUSTED_REPO_DATA>`;
}
