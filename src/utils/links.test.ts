// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { encryptText } from './crypto';
import {
  createTelegramShareLink,
  createWhatsAppShareLink,
  generateCSV,
  generateAssignmentLink,
  generateTSV,
} from './links';

vi.mock('./crypto', () => ({
  encryptText: vi.fn(async (value: string) => `encrypted:${value}`),
}));

describe('generateAssignmentLink', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/planner/');
    vi.mocked(encryptText).mockClear();
  });

  it('includes instructions and encrypts the recipient hint payload', async () => {
    const link = await generateAssignmentLink(
      'Alex',
      'Sam',
      'Likes board games',
      '<p>Hello {{participant}}</p>'
    );
    const params = new URLSearchParams(link.slice(link.indexOf('?') + 1));

    expect(link).toContain('/planner/#/pairing?');
    expect(params.get('from')).toBe('Alex');
    expect(params.get('to')).toBe('encrypted:{"name":"Sam","hint":"Likes board games"}');
    expect(params.get('info')).toBe('<p>Hello {{participant}}</p>');
  });

  it('omits blank instructions from the link', async () => {
    const link = await generateAssignmentLink('Alex', 'Sam', undefined, '  ');
    const params = new URLSearchParams(link.slice(link.indexOf('?') + 1));

    expect(params.has('info')).toBe(false);
    expect(params.has('theme')).toBe(false);
    expect(vi.mocked(encryptText)).toHaveBeenCalledWith('Sam');
  });

  it('includes the secret-gift theme in recipient links', async () => {
    const link = await generateAssignmentLink('Alex', 'Sam', undefined, undefined, 'secret-gift');
    const params = new URLSearchParams(link.slice(link.indexOf('?') + 1));

    expect(params.get('theme')).toBe('secret-gift');
  });
});

describe('createWhatsAppShareLink', () => {
  it('encodes the complete share message as WhatsApp message text', () => {
    const message = 'Hi Alex! Your assignment: https://example.com/#/pairing?from=Alex&to=encrypted%3D';
    const shareUrl = new URL(createWhatsAppShareLink(message));

    expect(shareUrl.origin).toBe('https://wa.me');
    expect(shareUrl.searchParams.get('text')).toBe(message);
  });
});

describe('social share links', () => {
  const assignmentLink = 'https://example.com/#/pairing?from=Alex&to=encrypted%3D';
  const message = 'Hi Alex! Your assignment is ready.';

  it('passes the URL and message separately to Telegram', () => {
    const shareUrl = new URL(createTelegramShareLink(assignmentLink, message));

    expect(shareUrl.origin).toBe('https://t.me');
    expect(shareUrl.pathname).toBe('/share/url');
    expect(shareUrl.searchParams.get('url')).toBe(assignmentLink);
    expect(shareUrl.searchParams.get('text')).toBe(message);
  });

  it('omits empty optional message fields', () => {
    const telegramUrl = new URL(createTelegramShareLink(assignmentLink, '  '));

    expect(telegramUrl.searchParams.has('text')).toBe(false);
  });
});

describe('delimited exports', () => {
  it('generates comma-separated CSV and quotes fields containing commas, quotes, or newlines', () => {
    expect(generateCSV([[
      'Alex, Jr.',
      'Sam "Santa"',
      'https://example.com/assignment?from=Alex,\nto=Sam',
    ]])).toBe(
      'Giver,Receiver,Secret Link\r\n"Alex, Jr.","Sam ""Santa""","https://example.com/assignment?from=Alex,\nto=Sam"'
    );
  });

  it('generates tab-separated TSV and quotes fields containing tabs', () => {
    expect(generateTSV([['Alex\tJr.', 'Sam', 'https://example.com/assignment']])).toBe(
      'Giver\tReceiver\tSecret Link\r\n"Alex\tJr."\tSam\thttps://example.com/assignment'
    );
  });

  it('preserves empty exports and empty fields', () => {
    expect(generateCSV([])).toBe('Giver,Receiver,Secret Link');
    expect(generateTSV([])).toBe('Giver\tReceiver\tSecret Link');
    expect(generateCSV([['', '', '']])).toBe('Giver,Receiver,Secret Link\r\n,,');
    expect(generateTSV([['', '', '']])).toBe('Giver\tReceiver\tSecret Link\r\n\t\t');
  });

  it('quotes quotes and line breaks inside TSV fields', () => {
    expect(generateTSV([['Alex "A"', 'Sam\r\nSanta', 'https://example.com/assignment']])).toBe(
      'Giver\tReceiver\tSecret Link\r\n"Alex ""A"""\t"Sam\r\nSanta"\thttps://example.com/assignment'
    );
  });

  it('prefixes formula-like spreadsheet cells with an apostrophe in CSV and TSV', () => {
    expect(generateCSV([['=1+1', '  @SUM(A1:A2)', 'https://example.com/assignment']])).toBe(
      'Giver,Receiver,Secret Link\r\n"\'=1+1","\'  @SUM(A1:A2)",https://example.com/assignment'
    );
    expect(generateTSV([['\t=1+1', '+2', 'https://example.com/assignment']])).toBe(
      'Giver\tReceiver\tSecret Link\r\n"\'\t=1+1"\t"\'+2"\thttps://example.com/assignment'
    );
  });

  it('protects formula-like values starting with a minus or carriage return', () => {
    expect(generateCSV([['-1+1', 'Sam', 'https://example.com/assignment']])).toBe(
      'Giver,Receiver,Secret Link\r\n"\'-1+1",Sam,https://example.com/assignment'
    );
    expect(generateTSV([['\r=1+1', 'Sam', 'https://example.com/assignment']])).toBe(
      'Giver\tReceiver\tSecret Link\r\n"\'\r=1+1"\tSam\thttps://example.com/assignment'
    );
  });
});
