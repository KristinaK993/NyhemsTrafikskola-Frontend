export const swedishPhoneErrorMessage = 'Ange ett giltigt svenskt telefonnummer med högst 10 siffror, till exempel 070-123 45 67.'

// Same rule as SwedishPhoneNumber in the backend: Swedish numbers, written with 0 or +46/0046, at most 10 digits nationally.
export function isValidSwedishPhoneNumber(value: string) {
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 50) return false

  const hasPlusPrefix = trimmed.startsWith('+')
  const body = hasPlusPrefix ? trimmed.slice(1) : trimmed
  if (!/^[0-9 ()-]+$/.test(body)) return false

  const digits = body.replace(/\D/g, '')
  let national = digits
  if (hasPlusPrefix || digits.startsWith('0046')) {
    const countryPrefix = hasPlusPrefix ? '46' : '0046'
    if (!digits.startsWith(countryPrefix)) return false
    let subscriber = digits.slice(countryPrefix.length)
    if (subscriber.startsWith('0')) subscriber = subscriber.slice(1)
    if (!subscriber) return false
    national = `0${subscriber}`
  }

  return national.length >= 7 && national.length <= 10 && national[0] === '0' && national[1] !== '0'
}
