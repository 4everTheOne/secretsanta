// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { encryptText } from './crypto';
import {
  createTelegramShareLink,
  createWhatsAppShareLink,
  generateAssignmentLink,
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
    expect(vi.mocked(encryptText)).toHaveBeenCalledWith('Sam');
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
