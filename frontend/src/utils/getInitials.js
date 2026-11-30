/**
 * Extract initials from a name or email
 * @param {string} fullName - User's full name
 * @param {string} email - User's email (fallback if fullName not provided)
 * @returns {string} - Initials (e.g., "SO" for "Somto Otika")
 */
export const getInitials = (fullName, email) => {
  if (fullName && fullName.trim()) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      // Multiple words: use first letter of each word
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    } else if (parts.length === 1) {
      // Single word: use first two letters
      return parts[0].substring(0, 2).toUpperCase();
    }
  }

  // Fallback to email
  if (email && email.includes('@')) {
    const localPart = email.split('@')[0];
    return localPart.substring(0, 2).toUpperCase();
  }

  return '?';
};
