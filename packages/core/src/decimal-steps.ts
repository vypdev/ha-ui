/** Express finite JavaScript numbers on one decimal grid without binary rounding. */
export function scaleDecimals(values: readonly number[]) {
  const parts = values.map(value => {
    const [mantissa, exponent = '0'] = String(value).split('e');
    const [integer, fraction = ''] = mantissa.split('.');
    return {coefficient: BigInt(integer + fraction), exponent: Number(exponent) - fraction.length};
  });
  const exponent = Math.min(...parts.map(part => part.exponent));
  const scaled = parts.map(part => part.coefficient * 10n ** BigInt(part.exponent - exponent));
  return {scaled, exponent};
}
