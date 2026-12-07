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
export const opaqueHexColor = /^#[0-9a-f]{6}$/iu;

export function paletteOptions(spanish: boolean) {
  return palette.map(([id, en, es]) => ({id, color: id, label: spanish ? es : en}));
}

/** CSS input is restricted to fixed theme aliases and opaque six-digit literals. */
export function pickerColorCss(color: string): string | undefined {
  if (tokens.has(color)) return `var(--${color}-color)`;
  if (opaqueHexColor.test(color)) return color;
  return undefined;
}
