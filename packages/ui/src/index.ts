// Core Primitives
export * from './components/button'
export * from './components/input'
export * from './components/label'
export * from './components/card'
export * from './components/separator'
export * from './components/dialog'
export * from './components/alert'
export * from './components/alert-dialog'
export * from './components/toast'
export * from './components/toaster'
export * from './components/checkbox'
export * from './components/radio-group'
export * from './components/select'
export * from './components/collapsible'
export * from './components/switch'
export * from './components/slider'
export * from './components/textarea'
export * from './components/dropdown-menu'
export * from './components/popover'
export * from './components/tabs'
export * from './components/table'
export * from './components/avatar'
export * from './components/badge'
export * from './components/progress'
export * from './components/skeleton'
export * from './components/table-skeleton'
export * from './components/tooltip'
export * from './components/scroll-area'
export * from './components/calendar'
export * from './components/command'
export * from './components/form'
export * from './components/pagination'
export * from './components/use-toast'
export * from './components/lead-import-dialog'
export * from './components/whatsapp-template-form'
export * from './components/whatsapp-template-preview'
export * from './components/whatsapp-template-card'
export * from './components/whatsapp-button-editor'
export * from './components/rich-text-editor'
export * from './lib/utils'

// Utils
export function formatCurrency(amount: number, currency: string = "USD", locale: string = "en-US") {
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency,
    }).format(amount)
}
