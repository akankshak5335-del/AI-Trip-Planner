/**
 * Strict email validation for user registration
 * Only allows @gmail.com and .edu.in domains
 */

// Strict regex patterns
const GMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i
const EDU_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.edu\.in$/i

// Combined pattern for quick validation
const EMAIL_DOMAIN_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.(edu\.in|gmail\.com)$/i

/**
 * Validates email with strict rules:
 * - Must be properly formatted
 * - Must be @gmail.com or end with .edu.in
 * - Local part (before @) cannot be empty or malformed
 * - Domain part must not have consecutive dots or other invalid patterns
 */
export function validateRegistrationEmail(email: string): {
  isValid: boolean
  error: string | null
} {
  if (!email || typeof email !== 'string') {
    return { isValid: false, error: null }
  }

  const trimmed = email.trim()

  if (trimmed.length === 0) {
    return { isValid: false, error: null }
  }

  // Check basic format first
  if (!trimmed.includes('@')) {
    return { isValid: false, error: 'Please enter a valid email address' }
  }

  const parts = trimmed.split('@')

  // Must have exactly one @
  if (parts.length !== 2) {
    return { isValid: false, error: 'Please enter a valid email address' }
  }

  const [localPart, domainPart] = parts

  // Local part validation
  if (!localPart || localPart.length === 0) {
    return { isValid: false, error: 'Please enter a valid email address' }
  }

  // Local part must not start or end with dot
  if (localPart.startsWith('.') || localPart.endsWith('.')) {
    return { isValid: false, error: 'Please enter a valid email address' }
  }

  // Local part must not have consecutive dots
  if (localPart.includes('..')) {
    return { isValid: false, error: 'Please enter a valid email address' }
  }

  // Domain part validation
  if (!domainPart || domainPart.length === 0) {
    return { isValid: false, error: 'Please enter a valid email address' }
  }

  // Domain must contain at least one dot for .edu.in
  if (!domainPart.includes('.')) {
    return { isValid: false, error: 'Please enter a valid Gmail or .edu.in email address' }
  }

  // Check for consecutive dots in domain
  if (domainPart.includes('..')) {
    return { isValid: false, error: 'Please enter a valid email address' }
  }

  // Check domain ends with .edu.in or is exactly gmail.com
  const normalizedDomain = domainPart.toLowerCase()

  if (normalizedDomain === 'gmail.com') {
    return { isValid: true, error: null }
  }

  if (normalizedDomain.endsWith('.edu.in')) {
    // Verify proper format for edu.in
    if (EDU_PATTERN.test(trimmed)) {
      return { isValid: true, error: null }
    }
    return { isValid: false, error: 'Please enter a valid .edu.in email address' }
  }

  // Not an allowed domain
  return { isValid: false, error: 'Only Gmail and .edu.in addresses are accepted' }
}

/**
 * Simple boolean check for email validity
 */
export function isValidRegistrationEmail(email: string): boolean {
  const result = validateRegistrationEmail(email)
  return result.isValid
}

/**
 * Get error message for an email
 */
export function getRegistrationEmailError(email: string): string | null {
  const result = validateRegistrationEmail(email)
  return result.error
}

/**
 * Check if email is in a "reviewable" state - has some input but not yet valid
 * Used to determine when to show validation feedback
 */
export function isEmailInReviewState(email: string): boolean {
  if (!email || typeof email !== 'string') return false
  const trimmed = email.trim()
  // Show feedback when there's meaningful input but not yet complete
  return trimmed.length > 0 && !trimmed.includes('@') || trimmed.includes('@') && !isValidRegistrationEmail(trimmed)
}