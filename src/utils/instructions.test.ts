// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';
import { interpolateInstructions, sanitizeInstructionHtml } from './instructions';

describe('interpolateInstructions', () => {
  it('replaces participant, recipient, and gift hint variables', () => {
    expect(interpolateInstructions(
      '<h2>Hi {{participant}}</h2><p>You are shopping for <strong>{{recipient}}</strong>. Hint: {{giftHint}}</p>',
      {
        participant: 'Alex',
        recipient: 'Sam',
        giftHint: 'Loves board games',
      }
    )).toBe('<h2>Hi Alex</h2><p>You are shopping for <strong>Sam</strong>. Hint: Loves board games</p>');
  });

  it('replaces an empty hint with an empty string and leaves unknown variables unchanged', () => {
    expect(interpolateInstructions('{{giftHint}} {{unknown}}', {
      participant: 'Alex',
      recipient: 'Sam',
      giftHint: '',
    })).toBe(' {{unknown}}');
  });

  it('escapes variable values before they are inserted into formatted content', () => {
    expect(interpolateInstructions('{{recipient}}', {
      participant: 'Alex',
      recipient: '<script>alert("x")</script>',
      giftHint: '',
    })).toBe('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  });

  it('keeps malicious variable values as text when rendered in sanitized instructions', () => {
    const recipient = '</p><img src=x onerror="alert(1)"><script>alert(1)</script>';
    const personalized = interpolateInstructions('<p>For {{recipient}}</p>', {
      participant: 'Alex',
      recipient,
      giftHint: '',
    });
    const document = new DOMParser().parseFromString(
      sanitizeInstructionHtml(personalized),
      'text/html'
    );

    expect(document.querySelector('img, script')).toBeNull();
    expect(document.querySelector('p')?.textContent).toBe(`For ${recipient}`);
  });
});

describe('sanitizeInstructionHtml', () => {
  it('preserves supported formatting and removes scripts, unsafe attributes, and unsupported tags', () => {
    const sanitized = sanitizeInstructionHtml(
      '<h2>Gift notes</h2><p onclick="steal()">Give <strong>thoughtfully</strong>.</p>' +
      '<img src="x" onerror="steal()"><script>steal()</script>'
    );

    expect(sanitized).toContain('<h2>Gift notes</h2>');
    expect(sanitized).toContain('<strong>thoughtfully</strong>');
    expect(sanitized).not.toMatch(/<script|<img|onclick|onerror|steal\(\)/i);
  });

  it('removes executable elements, event handlers, and unsafe links from instruction HTML', () => {
    const sanitized = sanitizeInstructionHtml(
      '<p onmouseover="alert(1)">Safe text</p>' +
      '<a href="javascript:alert(1)" onclick="alert(1)">open</a>' +
      '<svg onload="alert(1)"><script>alert(1)</script></svg>'
    );
    const document = new DOMParser().parseFromString(sanitized, 'text/html');
    const elements = [...document.body.querySelectorAll('*')];
    const hasEventHandler = elements.some(element =>
      [...element.attributes].some(attribute => attribute.name.startsWith('on'))
    );

    expect(document.body.textContent).toContain('Safe text');
    expect(document.querySelector('a, svg, script')).toBeNull();
    expect(hasEventHandler).toBe(false);
  });
});
