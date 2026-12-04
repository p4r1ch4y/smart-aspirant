/**
 * App version shown in Settings: "0.DDMMYY.HHMM", the moment the app was built, in Indian
 * Standard Time. Computed by next.config.ts at build time, so it never needs editing by hand.
 * Plain relative imports only: next.config.ts loads this file before path aliases exist.
 */
export function buildStamp(at: Date = new Date(), timeZone = 'Asia/Kolkata'): string {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(at);
    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '00';
    return `0.${get('day')}${get('month')}${get('year')}.${get('hour')}${get('minute')}`;
}
