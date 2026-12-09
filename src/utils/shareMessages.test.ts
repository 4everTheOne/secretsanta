import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SHARE_MESSAGE_TEMPLATES,
  getShareMessageLanguage,
  migrateShareMessageTemplates,
  renderShareMessage,
  updateDefaultShareMessageTemplates,
} from './shareMessages';

describe('share message templates', () => {
  it('renders the participant and link placeholders while leaving unknown placeholders intact', () => {
    expect(renderShareMessage(
      'Hi {{ participant }}. Gift for {{recipient}}: {{link}} {{unknown}}',
      {
        participant: 'Alex',
        recipient: 'Sam',
        link: 'https://example.com/assignment?from=Alex&to=secret',
      }
    )).toBe(
      'Hi Alex. Gift for Sam: https://example.com/assignment?from=Alex&to=secret {{unknown}}'
    );
  });

  it('uses localized defaults that include the participant and assignment link, not the recipient', () => {
    for (const template of Object.values(DEFAULT_SHARE_MESSAGE_TEMPLATES)) {
      expect(template).toContain('{{participant}}');
      expect(template).toContain('{{link}}');
      expect(template).not.toContain('{{recipient}}');
    }
  });

  it('fills missing stored languages from defaults while preserving custom templates', () => {
    const templates = migrateShareMessageTemplates({
      en: 'Custom: {{link}}',
      pt: 42,
    });

    expect(templates.en).toBe('Custom: {{link}}');
    expect(templates.pt).toBe(DEFAULT_SHARE_MESSAGE_TEMPLATES.pt);
    expect(templates.es).toBe(DEFAULT_SHARE_MESSAGE_TEMPLATES.es);
    expect(templates.fr).toBe(DEFAULT_SHARE_MESSAGE_TEMPLATES.fr);
  });

  it('updates untouched defaults when changing themes while preserving customized languages', () => {
    const updated = updateDefaultShareMessageTemplates(
      {
        ...DEFAULT_SHARE_MESSAGE_TEMPLATES,
        pt: 'Mensagem personalizada: {{link}}',
      },
      'secret-santa',
      'secret-gift'
    );

    expect(updated.en).toContain('gift exchange');
    expect(updated.pt).toBe('Mensagem personalizada: {{link}}');
    expect(updated.es).toContain('Amigo Invisible');
    expect(updated.fr).toContain('échange de cadeaux');
  });

  it('maps regional language codes to supported templates and falls back to English', () => {
    expect(getShareMessageLanguage('pt-PT')).toBe('pt');
    expect(getShareMessageLanguage('ES-MX')).toBe('es');
    expect(getShareMessageLanguage('de-DE')).toBe('en');
  });
});
