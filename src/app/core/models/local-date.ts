export function localDaysAgo(today: Date, days: number): string {
  return new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() - days))
    .toISOString().slice(0, 10);
}
