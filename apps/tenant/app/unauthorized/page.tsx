/**
 * Unauthorized Access Page
 * Displayed when users don't have permission to access a resource
 */

import Link from 'next/link'
import { Button } from '@healthai/ui'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@healthai/ui'
import { AlertTriangle, Home, LogOut } from 'lucide-react'

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
            <AlertTriangle className="h-6 w-6 text-red-600" />
          </div>
          <CardTitle className="mt-4 text-2xl font-bold text-gray-900">
            Access Denied
          </CardTitle>
          <CardDescription className="mt-2 text-gray-600">
            You don't have permission to access this resource.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-gray-500 text-center">
            This could be because:
            <ul className="mt-2 text-left list-disc list-inside space-y-1">
              <li>You don't have the required role or permissions</li>
              <li>Your account doesn't have the necessary license</li>
              <li>You're trying to access another tenant's data</li>
              <li>Your session has expired</li>
            </ul>
          </div>
          
          <div className="flex flex-col space-y-2">
            <Button asChild className="w-full">
              <Link href="/dashboard">
                <Home className="mr-2 h-4 w-4" />
                Go to Dashboard
              </Link>
            </Button>
            
            <Button variant="outline" asChild className="w-full">
              <Link href="/api/auth/signout">
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Link>
            </Button>
          </div>
          
          <div className="text-xs text-gray-400 text-center">
            If you believe this is an error, please contact your administrator.
          </div>
        </CardContent>
      </Card>
    </div>
  )
}