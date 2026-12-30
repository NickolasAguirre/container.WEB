import { brandCss, contrastRatio, isHexColor, readableOn, safeLogoUrl } from './tenant-theme';

describe('tenant-theme', () => {
  describe('isHexColor', () => {
    it.each(['#000000', '#FFFFFF', '#1f6f50'])('accepts %s', (value) => expect(isHexColor(value)).toBe(true));
    it.each(['red', '#fff', '#12345g', '1f6f50', '#1f6f50;', '', null, undefined, 12])('rejects %s', (value) =>
      expect(isHexColor(value)).toBe(false),
    );
  });

  describe('contrastRatio / readableOn', () => {
    it('measures black on white as 21:1', () => {
      expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    });

    it('is symmetric', () => {
      expect(contrastRatio('#1f6f50', '#ffffff')).toBeCloseTo(contrastRatio('#ffffff', '#1f6f50'), 5);
    });

    it('picks light text on a dark color and dark text on a light one', () => {
      expect(readableOn('#0b1f3a')).toBe('#ffffff');
      expect(readableOn('#f5e663')).toBe('#101828');
    });

    it('always reaches 4.5:1 for the extreme colors', () => {
      for (const color of ['#000000', '#ffffff']) {
        expect(contrastRatio(color, readableOn(color))).toBeGreaterThanOrEqual(4.5);
      }
    });
  });

  describe('brandCss secondary', () => {
    it('adds the secondary tokens and tints the borders when a secondary color is given', () => {
      const css = brandCss('#1F6F50', '#AA3300');
      expect(css).toContain('--secondary: #aa3300');
      expect(css).toContain('--line:');
    });

    it('ignores an invalid secondary color', () => {
      expect(brandCss('#1F6F50', 'red')).not.toContain('--secondary');
    });
  });

  describe('brandCss', () => {
    it('sets the primary tokens for both themes', () => {
      const css = brandCss('#1F6F50');
      expect(css).toContain("--primary: #1f6f50");
      expect(css).toContain("[data-theme='dark']");
      expect(css).toContain('--primary-fg: #ffffff');
    });

    it('returns nothing for a value that is not #RRGGBB, so nothing untrusted reaches the stylesheet', () => {
      expect(brandCss('red')).toBe('');
      expect(brandCss('#fff; } body { display: none')).toBe('');
    });
  });

  describe('safeLogoUrl', () => {
    it.each([
      ['https://acme.test/logo.png', 'https://acme.test/logo.png'],
      ['http://acme.test/logo.png', 'http://acme.test/logo.png'],
      ['/assets/logo.svg', '/assets/logo.svg'],
    ])('keeps %s', (input, expected) => expect(safeLogoUrl(input)).toBe(expected));

    it.each(['javascript:alert(1)', 'data:image/svg+xml;base64,AAAA', '//evil.test/logo.png', 'no es una url', '', null, undefined])(
      'drops %s',
      (input) => expect(safeLogoUrl(input)).toBeNull(),
    );
  });
});
