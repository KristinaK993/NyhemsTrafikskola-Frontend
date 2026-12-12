import { ApiRequestError, BookingApiUnavailableError } from '../api/client'
import { isValidSwedishPhoneNumber, swedishPhoneErrorMessage } from './swedishPhone'

export type InquirySubmitError =
  | { kind: 'field'; field: string; message: string }
  | { kind: 'unavailable' }
  | { kind: 'message'; message: string }
  | { kind: 'error' }

// Client-side rules for the contact fields, matching InquiryValidator in the backend.
export function getContactFieldError(field: 'fullName' | 'phone' | 'email', value: string): string | undefined {
  const trimmed = value.trim()
  if (field === 'fullName') {
    if (!trimmed) return 'Fyll i för- och efternamn.'
    if (trimmed.split(/\s+/).length < 2) return 'Ange både förnamn och efternamn.'
  }
  if (field === 'phone') {
    if (!trimmed) return 'Fyll i ditt telefonnummer.'
    if (!isValidSwedishPhoneNumber(trimmed)) return swedishPhoneErrorMessage
  }
  if (field === 'email') {
    if (!trimmed) return 'Fyll i din e-postadress.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Ange en giltig e-postadress.'
  }
  return undefined
}

// Turns a failed submit into something the form can show: an error under one of the fields that can display one,
// the API's own message for rate limiting and other validation errors, or a generic error.
export function describeInquiryError(error: unknown, fieldsWithErrorText: readonly string[]): InquirySubmitError {
  if (error instanceof BookingApiUnavailableError) return { kind: 'unavailable' }
  if (error instanceof ApiRequestError) {
    if (error.field && fieldsWithErrorText.includes(error.field)) return { kind: 'field', field: error.field, message: error.message }
    if (error.status === 429 || error.status === 400) return { kind: 'message', message: error.message }
  }
  return { kind: 'error' }
}
