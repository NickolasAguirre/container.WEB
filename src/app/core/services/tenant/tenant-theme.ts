const HEX_COLOR = /^#[0-9a-f]{6}$/i;

const LIGHT_FG = '#ffffff';
const DARK_FG = '#101828';

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value);
}

/** Relative luminance (WCAG 2.x) of a `#RRGGBB` color. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Text color that reads best on `background`: white or a dark green, whichever has more contrast. */
export function readableOn(background: string): string {
  return contrastRatio(background, LIGHT_FG) >= contrastRatio(background, DARK_FG) ? LIGHT_FG : DARK_FG;
}

/**
 * CSS that overrides the primary design tokens with the company color, for both themes.
 * In the dark theme the color is lightened so it keeps its contrast on the dark surfaces.
 * Returns an empty string when the color is not a `#RRGGBB` value, so nothing untrusted reaches the stylesheet.
 */
export function brandCss(primary: string, secondary?: string): string {
  if (!isHexColor(primary)) return '';
  const light = primary.toLowerCase();
  const dark = `color-mix(in srgb, ${light} 65%, white)`;
  return `
:root, :root[data-theme='light'] {
  --primary: ${light};
  --primary-hover: color-mix(in srgb, ${light} 85%, black);
  --primary-fg: ${readableOn(light)};
  --primary-soft: color-mix(in srgb, ${light} 14%, var(--surface));
}
:root[data-theme='dark'] {
  --primary: ${dark};
  --primary-hover: color-mix(in srgb, ${light} 45%, white);
  --primary-fg: ${DARK_FG};
  --primary-soft: color-mix(in srgb, ${light} 22%, var(--surface));
}${secondaryCss(secondary)}`;
}

/** Neutral line colors of each theme (`--line` in styles.css): the secondary color tints them, so borders follow the brand. */
const LINE_LIGHT = '#e3e6ec';
const LINE_DARK = '#263040';

/**
 * CSS for the secondary color: tokens for secondary buttons and highlights, and the border color (`--line`) tinted with it.
 * Empty when the color is missing or not `#RRGGBB`.
 */
function secondaryCss(secondary: string | undefined): string {
  if (secondary === undefined || !isHexColor(secondary)) return '';
  const light = secondary.toLowerCase();
  const dark = `color-mix(in srgb, ${light} 65%, white)`;
  return `
:root, :root[data-theme='light'] {
  --secondary: ${light};
  --secondary-hover: color-mix(in srgb, ${light} 85%, black);
  --secondary-fg: ${readableOn(light)};
  --secondary-soft: color-mix(in srgb, ${light} 14%, var(--surface));
  --line: color-mix(in srgb, ${light} 28%, ${LINE_LIGHT});
}
:root[data-theme='dark'] {
  --secondary: ${dark};
  --secondary-hover: color-mix(in srgb, ${light} 45%, white);
  --secondary-fg: ${DARK_FG};
  --secondary-soft: color-mix(in srgb, ${light} 22%, var(--surface));
  --line: color-mix(in srgb, ${light} 35%, ${LINE_DARK});
}`;
}

/** A logo address that is safe to put in an `<img>`: http(s) or a path of this site. Anything else is dropped. */
export function safeLogoUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}
