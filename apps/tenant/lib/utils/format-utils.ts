export function formatPhoneNumber(phone: string): string {
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, "")

  // Format as (XXX) XXX-XXXX
  if (cleaned.length === 11 && cleaned.startsWith("1")) {
    return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`
  } else if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`
  }

  return phone
}

export function formatCurrency(amount: number, currency = "USD", locale = "en-US"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency,
  }).format(amount)
}

export function getInitials(firstName: string, lastName: string): string {
  if (!firstName || !lastName) return "U"
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
}

export function getFullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`
}

export function getStatusColor(status: string): string {
  const statusColors: Record<string, string> = {
    scheduled: "bg-blue-100 text-blue-700",
    confirmed: "bg-green-100 text-green-700",
    "checked-in": "bg-purple-100 text-purple-700",
    "in-progress": "bg-yellow-100 text-yellow-700",
    completed: "bg-success/10 text-success",
    cancelled: "bg-muted text-muted-foreground",
    "no-show": "bg-destructive/10 text-destructive",
  }

  return statusColors[status] || "bg-muted text-muted-foreground"
}

export function formatAddress(address: {
  street: string
  city: string
  state: string
  zipCode: string
  country?: string
}): string {
  const parts = [address.street, address.city, address.state, address.zipCode]
  if (address.country && address.country !== "USA") {
    parts.push(address.country)
  }
  return parts.filter(Boolean).join(", ")
}
