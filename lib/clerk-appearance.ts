import { validateRegistrationEmail } from './email-validation'

export const clerkAppearance = {
  variables: {
    borderRadius: '0.5rem',
  },
  elements: {
    formButtonPrimary: 'bg-primary hover:bg-primary/90 text-primary-foreground',
    footerActionLink: 'text-primary hover:text-primary/90',
  },
  form: {
    root: {
      gap: '1rem',
    },
    label: {
      fontSize: '0.875rem',
      fontWeight: '500',
      color: 'hsl(var(--foreground))',
    },
    input: {
      padding: '0.75rem 1rem',
      borderRadius: '0.5rem',
      border: '1px solid hsl(var(--border))',
      backgroundColor: 'hsl(var(--secondary/50))',
    },
  },
  card: {
    borderRadius: '1rem',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  },
}

export async function validateEmailField(email: string): Promise<string | null> {
  const trimmed = email.trim()

  if (!trimmed) {
    return null
  }

  if (!validateRegistrationEmail(trimmed).isValid) {
    return 'Please enter a valid Gmail or .edu.in email address.'
  }

  return null
}