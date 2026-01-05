
import { AccountSettings } from "@/components/account/account-settings"

export default function AccountPage() {
    return (
        <div className="container mx-auto py-6 max-w-4xl space-y-6">
            <div className="space-y-1">
                <h2 className="text-2xl font-bold tracking-tight">My Account</h2>
                <p className="text-muted-foreground">
                    Manage your account settings, password, and security preferences.
                </p>
            </div>
            <div className="py-4">
                <AccountSettings />
            </div>
        </div>
    )
}
