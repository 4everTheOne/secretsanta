// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { encryptText } from './crypto';
import { generateAssignmentLink } from './links';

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
