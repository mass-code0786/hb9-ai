export function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  return `${phone.startsWith("+") ? "+" : ""}••••••${last4}`;
}
