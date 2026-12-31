export function validateEmail(email) {
  const trimmed = (email || '').trim();
  if (!trimmed) return 'Email address is required.';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export function validatePassword(password) {
  if (!password) return 'Password is required.';
  if (password.length < 6) return 'Password must be at least 6 characters.';
  return null;
}

export function validateRequired(value, fieldName) {
  if (!value || !String(value).trim()) {
    return `${fieldName} is required.`;
  }
  return null;
}

export function validateMemberCount(count) {
  const num = Number(count);
  if (!Number.isInteger(num) || num < 1 || num > 50) {
    return 'Member count must be a whole number between 1 and 50.';
  }
  return null;
}
