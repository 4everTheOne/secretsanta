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

export function generateCSV(assignments: [string, string, string][]) {
  const csvContent = assignments
    .map(([giver, receiver, secretUrl]) => `${giver}\t${receiver}\t${secretUrl}`)
    .join('\n');
  return `Giver\tReceiver\tSecret Link\n${csvContent}`;
} 