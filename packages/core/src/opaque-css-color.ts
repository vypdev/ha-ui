import {opaqueHexColor} from './picker-colors.js';

/** Normalize standalone opaque CSS colors to their canonical sRGB form. */
export function opaqueCssColor(document: Document, value: string): string | undefined {
  const raw = value.trim();
  if (!raw || /\bcurrentcolor\b/iu.test(raw)) return undefined;
  if (opaqueHexColor.test(raw)) return raw.toLowerCase();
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
