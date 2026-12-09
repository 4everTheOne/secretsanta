import DOMPurify from 'dompurify';

export interface InstructionVariables {
  participant: string;
  recipient: string;
  giftHint: string;
}

const ALLOWED_INSTRUCTION_TAGS = ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'h2'];

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character);
}

export function interpolateInstructions(
  template: string,
  values: InstructionVariables
): string {
  const variables: Record<string, string> = {
    participant: escapeHtml(values.participant),
    recipient: escapeHtml(values.recipient),
    giftHint: escapeHtml(values.giftHint),
  };

  return template.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (placeholder, key: string) =>
    Object.prototype.hasOwnProperty.call(variables, key) ? variables[key] : placeholder
  );
}

export function sanitizeInstructionHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ALLOWED_INSTRUCTION_TAGS,
    ALLOWED_ATTR: [],
  });
}
