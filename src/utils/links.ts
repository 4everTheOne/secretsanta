import Papa from 'papaparse';
import { encryptText } from "./crypto";
import { ReceiverData } from "../types";

export async function generateAssignmentLink(giver: string, receiver: string, receiverHint?: string, instructions?: string) {
  const baseUrl = `${window.location.origin}${window.location.pathname.replace(/\/[^/]*$/, '')}`;
  
  // If there's a hint, encrypt a JSON object
  const dataToEncrypt = receiverHint
    ? JSON.stringify({ name: receiver, hint: receiverHint } as ReceiverData)
    : receiver;
    
  const encryptedReceiver = await encryptText(dataToEncrypt);
  const params = new URLSearchParams({
    from: giver,
    to: encryptedReceiver,
  });
  
  if (instructions?.trim()) {
    params.set('info', instructions.trim());
  }

  return `${baseUrl}/#/pairing?${params.toString()}`;
}

export function createWhatsAppShareLink(message: string): string {
  const params = new URLSearchParams({ text: message });
  return `https://wa.me/?${params.toString()}`;
}

export function createTelegramShareLink(assignmentLink: string, message: string): string {
  const params = new URLSearchParams({ url: assignmentLink });
  if (message.trim()) {
    params.set('text', message);
  }
  return `https://t.me/share/url?${params.toString()}`;
}

function generateDelimitedExport(
  assignments: [string, string, string][],
  delimiter: string
): string {
  const rows: string[][] = [
    ['Giver', 'Receiver', 'Secret Link'],
    ...assignments,
  ];

  return Papa.unparse(rows, {
    delimiter,
    newline: '\r\n',
    escapeFormulae: /^(?:[\t\r]|\s*[=+\-@])/,
  });
}

export function generateCSV(assignments: [string, string, string][]): string {
  return generateDelimitedExport(assignments, ',');
}

export function generateTSV(assignments: [string, string, string][]): string {
  return generateDelimitedExport(assignments, '\t');
} 