/** Pure inert presentation-text policy shared by component contracts. */
export function presentationText(value:unknown,maximum:number,empty=false):value is string {
  if (typeof value!=='string' || (!value.trim() && !(empty && value==='')) || Array.from(value).length>maximum) return false;
  return !/[\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u.test(value);
}

/** Accept bounded local path commands for decorative SVG. */
export function presentationIconPath(value:unknown):value is string {
  return presentationText(value,16_384)&&/^[Mm][0-9MmLlHhVvCcSsQqTtAaZzEe.,+ -]+$/u.test(value);
}
