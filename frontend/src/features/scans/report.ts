import { day, original, type Scan } from './analysis';
export function summary(r: Scan) {
  return [
    'ScamShield demo',
    r.input.kind,
    r.status,
    r.label,
    r.score === null ? 'N/A' : r.score + '/100',
    'Illustrative only. Verify independently.',
  ].join(' · ');
}
export function report(rows: Scan[], include = false, details = true) {
  const columns = ['ID', 'Date', 'Type', 'Demo status', 'Risk', 'Score'];
  if (details) columns.push('Warning indicators');
  if (include) columns.push('Original text');
  return [
    columns,
    ...rows.map((r) => {
      const cells = [
        r.id,
        day(r.date),
        r.input.kind,
        r.status,
        r.severity,
        String(r.score ?? 'N/A'),
      ];
      if (details)
        cells.push(
          r.evidence.map((e) => e.label + ' +' + e.points).join(' / ') || 'No evidence available',
        );
      if (include) cells.push(original(r.input));
      return cells;
    }),
  ];
}
export function csv(rows: Scan[], include = false, details = true) {
  return report(rows, include, details)
    .map((row) =>
      row
        .map((cell) => {
          const safe = /^[\s\p{C}]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(cell) ? "'" + cell : cell;
          return '"' + safe.replaceAll('"', '""') + '"';
        })
        .join(','),
    )
    .join('\r\n');
}
export function download(rows: Scan[], include: boolean, details: boolean) {
  const url = URL.createObjectURL(
    new Blob(['\ufeff', csv(rows, include, details)], { type: 'text/csv;charset=utf-8' }),
  );
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scamshield-demo.csv';
    a.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
export function printReport(rows: Scan[], include: boolean, details: boolean) {
  const [head, ...data] = report(rows, include, details);
  printText(
    'ScamShield demo',
    'ScamShield · Illustrative only. Verify independently.\n\n' +
      data.map((row) => row.map((cell, i) => head[i] + ': ' + cell).join('\n')).join('\n\n'),
  );
}
export function printText(title: string, text: string) {
  const frame = document.createElement('iframe');
  frame.title = 'Print report';
  frame.className = 'sr-only';
  document.body.append(frame);
  try {
    const target = frame.contentWindow;
    if (!target?.print) throw Error();
    const doc = target.document;
    doc.title = title;
    doc.body.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere';
    doc.body.textContent = text;
    target.print();
  } finally {
    frame.remove();
  }
}
