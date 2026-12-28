export function formatPrice(paise: number) {
  const digits = paise % 100 ? 2 : 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(paise / 100)
}

export const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)
