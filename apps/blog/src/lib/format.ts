const VI_DATE_FORMATTER = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export function formatDateVi(value: Date | string | null | undefined): string {
  if (!value) {
    return '';
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return VI_DATE_FORMATTER.format(date);
}

export function estimateReadingTimeMinutes(html: string | null | undefined): number {
  if (!html) {
    return 1;
  }
  const plainText = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!plainText) {
    return 1;
  }

  const wordCount = plainText.split(' ').length;
  return Math.max(1, Math.ceil(wordCount / 220));
}
