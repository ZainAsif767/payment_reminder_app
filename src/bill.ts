export function readBill(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
  const dateLine =
    lines.find((s) => /\b(due|pay by|deadline)\b/i.test(s) && /\d+[./-]\d+[./-]\d+/.test(s)) ?? ''
  const match = dateLine.match(/\b(\d{1,4})[./-](\d{1,2})[./-](\d{2,4})\b/)
  let dueDate = ''
  if (match) {
    const [a, b, c] = match.slice(1).map(Number)
    const [year, month, day] =
      a >= 1900 ? [a, b, c] : a > 12 ? [c, b, a] : b > 12 ? [c, a, b] : [0, 0, 0]
    if (year >= 1900 && year <= 9999) {
      const d = new Date(Date.UTC(year, month - 1, day))
      if (d.getUTCMonth() === month - 1 && d.getUTCDate() === day) dueDate = d.toISOString().slice(0, 10)
    }
  }
  const amountLine =
    lines.find(
      (l) =>
        /\b(total due|balance due|amount payable|amount due|total)\b/i.test(l) &&
        /\d/.test(l) &&
        l !== dateLine,
    ) ?? ''
  const amount = amountLine.match(/(?:^|[^\d.,])(\d{1,3}(?:,\d{3})+|\d{1,9})(?:\.(\d{2}))?(?![\d.,])/)
  const currency = amountLine.toUpperCase().match(/\b(USD|PKR|INR|GBP|EUR|CAD|AUD)\b/)?.[1]
  const reference = lines
    .join('\n')
    .match(/\b(?:ref(?:erence)?|invoice)\s*(?:no\.?|number)?\s*[:#-]?\s*([A-Z0-9-]{4,40})\b/i)?.[1]
  return {
    title: lines[0]?.slice(0, 120) ?? '',
    amount: amount ? amount[1].replace(/,/g, '') + '.' + (amount[2] ?? '00') : '',
    currency,
    dueDate,
    dateLine,
    amountLine,
    reference,
  }
}
