export function createWhatsAppUrl(number, message) {
  const digits = number.replace(/\D/g, '');
  if (!/^\d{10,15}$/.test(digits)) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
