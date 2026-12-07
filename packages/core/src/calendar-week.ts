export function calendarWeekStart(locale: string, firstWeekday: number | null): number {
  if (firstWeekday !== null) return firstWeekday;
  const local = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => {firstDay: number}; weekInfo?: {firstDay: number};
  };
  return (local.getWeekInfo?.().firstDay ?? local.weekInfo?.firstDay ?? (local.maximize().region === 'US' ? 7 : 1)) % 7;
}
