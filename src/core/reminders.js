// Recordatorios fiables sin servidor: un archivo de calendario (.ics) con avisos diarios.
// El calendario del móvil se encarga de avisar aunque la app esté cerrada.
export function remindersIcs(times, url, name = 'Moi') {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const events = times.map((t, i) => {
    const hm = t.replace(':', '') + '00';
    return [
      'BEGIN:VEVENT', `UID:pajarito-${i}-${ymd}@nutriendo`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Europe/Madrid:${ymd}T${hm}`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY',
      `SUMMARY:🐦 ${name}\\, ¿qué has picoteado?`, `DESCRIPTION:Apúntalo en un toque: ${url}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:🐦 ${name}\\, ¿qué has picoteado?`, 'END:VALARM',
      'END:VEVENT',
    ].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nutriendo a mi pajarito//ES', ...events, 'END:VCALENDAR'].join('\r\n');
}
