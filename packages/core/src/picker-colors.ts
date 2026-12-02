const palette = [
  ['primary', 'Primary', 'Primario'], ['accent', 'Accent', 'Acento'],
  ['red', 'Red', 'Rojo'], ['pink', 'Pink', 'Rosa'], ['purple', 'Purple', 'Morado'],
  ['deep-purple', 'Deep purple', 'Morado oscuro'], ['indigo', 'Indigo', 'Índigo'],
  ['blue', 'Blue', 'Azul'], ['light-blue', 'Light blue', 'Azul claro'], ['cyan', 'Cyan', 'Cian'],
  ['teal', 'Teal', 'Verde azulado'], ['green', 'Green', 'Verde'], ['light-green', 'Light green', 'Verde claro'],
  ['lime', 'Lime', 'Lima'], ['yellow', 'Yellow', 'Amarillo'], ['amber', 'Amber', 'Ámbar'],
  ['orange', 'Orange', 'Naranja'], ['deep-orange', 'Deep orange', 'Naranja oscuro'], ['brown', 'Brown', 'Marrón'],
  ['light-grey', 'Light grey', 'Gris claro'], ['grey', 'Grey', 'Gris'], ['dark-grey', 'Dark grey', 'Gris oscuro'],
  ['blue-grey', 'Blue grey', 'Gris azulado'], ['black', 'Black', 'Negro'], ['white', 'White', 'Blanco'],
] as const;

const tokens = new Set<string>(palette.map(([id]) => id));
const hexColor = /^#[0-9a-f]{6}$/iu;

export function paletteOptions(spanish: boolean) {
  return palette.map(([id, en, es]) => ({id, color: id, label: spanish ? es : en}));
}

/** CSS input is restricted to fixed theme aliases and opaque six-digit literals. */
export function pickerColorCss(color: string): string | undefined {
  if (tokens.has(color)) return `var(--${color}-color)`;
  if (hexColor.test(color)) return color;
  return undefined;
}

/** Normalize standalone opaque CSS colors to their canonical sRGB form. */
export function opaqueCssColor(document: Document, value: string): string | undefined {
  const raw = value.trim();
  if (!raw || /\bcurrentcolor\b/iu.test(raw)) return undefined;
  if (hexColor.test(raw)) return raw.toLowerCase();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d');
  if (!context) return undefined;
  // Invalid writes retain the last color. Use two starting colors to distinguish a valid match.
  context.fillStyle = '#010203';
  context.fillStyle = raw;
  if (context.fillStyle === '#010203') {
    context.fillStyle = '#030201';
    context.fillStyle = raw;
    if (context.fillStyle === '#030201') return undefined;
  }
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
  if (alpha !== 255) return undefined;
  return '#' + [red, green, blue].map(channel => channel.toString(16).padStart(2, '0')).join('');
}
