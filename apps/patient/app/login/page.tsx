'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@healthai/ui'
import { Button } from '@healthai/ui'
import { Input } from '@healthai/ui'
import { Label } from '@healthai/ui'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/components/ui/use-toast'
import { Heart, Shield, Clock, Users, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [resolvingTenant, setResolvingTenant] = useState(true)
  const [resolvedTenant, setResolvedTenant] = useState<{ id: string, name: string } | null>(null)
  const { login, isAuthenticated } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard')
    }
  }, [isAuthenticated, router])




  // Resolve Tenant on Mount
  useEffect(() => {
    const resolveTenant = async () => {
      setResolvingTenant(true)
      try {
        // Ensure window is defined
        if (typeof window !== 'undefined') {
          const hostname = window.location.hostname
          const parts = hostname.split('.')
          let subdomain = ''

          if (parts.length > 1) {
            if (hostname.includes('localhost')) {
              if (parts.length >= 2 && parts[0] !== 'localhost') subdomain = parts[0]
            } else {
              if (parts[0] !== 'www') subdomain = parts[0]
            }
          }

          if (subdomain) {
            const res = await fetch(`/api/resolve-tenant?subdomain=${subdomain}`)
            if (res.ok) {
              const data = await res.json()
              setResolvedTenant({ id: data.tenantId, name: data.tenantName || 'Your Clinic' })
            }
          }
        }
      } catch (e) {
        console.error(e)
      } finally {
        setResolvingTenant(false)
      }
    }
    resolveTenant()
  }, [])

  // Early return must happen AFTER all hooks are called
  if (isAuthenticated) return null

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // Use resolved tenantId if available
      const tenantId = resolvedTenant?.id

      // Pass resolved tenantId as the 3rd argument (tenantId parameter)
      const success = await login(email, password, tenantId || undefined)

      if (success) {
        toast({
          title: 'Welcome back!',
          description: 'You have successfully logged in to your patient portal.',
        })
        router.push('/dashboard')
      } else {
        toast({
          title: 'Login failed',
          description: 'Please check your email and password, or contact your healthcare provider.',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Login error',
        description: 'An unexpected error occurred. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm bg-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2 text-white hover:text-white/80 transition-colors">
              <ArrowLeft className="h-5 w-5" />
              <div className="flex items-center gap-2">
                <div className="bg-[#FF6B35] p-2 rounded-lg">
                  <Heart className="h-6 w-6 text-white" />
                </div>
                <span className="text-xl font-bold">HealthAI Patient Portal</span>
              </div>
            </Link>
            <div className="text-sm text-white/60">
              Secure • Private • Always Available
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left side - Welcome content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl font-bold text-white leading-tight">
                Welcome Back to Your{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4]">
                  Health Portal
                </span>
              </h1>
              <p className="text-xl text-white/70 leading-relaxed">
                Access your medical records, schedule appointments, and communicate with your healthcare team - all in one secure place.
              </p>
            </div>

            {/* Features */}
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-10 h-10 bg-[#FF6B35]/10 rounded-lg flex items-center justify-center">
                  <Shield className="h-5 w-5 text-[#FF6B35]" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">Secure & Private</h3>
                  <p className="text-sm text-white/60">Your health information is protected with bank-level security.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-10 h-10 bg-[#4ECDC4]/10 rounded-lg flex items-center justify-center">
                  <Clock className="h-5 w-5 text-[#4ECDC4]" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">24/7 Access</h3>
                  <p className="text-sm text-white/60">View your records and manage appointments anytime, anywhere.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-10 h-10 bg-[#FF6B35]/10 rounded-lg flex items-center justify-center">
                  <Users className="h-5 w-5 text-[#FF6B35]" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">Care Team Connection</h3>
                  <p className="text-sm text-white/60">Stay connected with your doctors and healthcare providers.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-10 h-10 bg-[#4ECDC4]/10 rounded-lg flex items-center justify-center">
                  <Heart className="h-5 w-5 text-[#4ECDC4]" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">Personalized Care</h3>
                  <p className="text-sm text-white/60">Get insights and reminders tailored to your health needs.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right side - Login form */}
          <div className="flex justify-center">
            <Card className="w-full max-w-md bg-white/10 backdrop-blur-sm border-white/20">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl text-white">
                  {resolvingTenant ? 'Loading...' : resolvedTenant ? `Sign In to ${resolvedTenant.name}` : 'Sign In'}
                </CardTitle>
                <CardDescription className="text-white/70">
                  Enter your credentials to access your patient portal
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-white">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-white">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full h-12 text-base bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Signing in...' : 'Sign In'}
                  </Button>
                </form>

                <div className="mt-6 text-center">
                  <p className="text-sm text-white/60 mb-2">
                    Don't have an account?{' '}
                    <Link href="/register" className="text-[#4ECDC4] hover:underline font-medium">
                      Sign Up
                    </Link>
                  </p>
                  <p className="text-sm text-white/60">
                    Need help accessing your account?{' '}
                    <a href="#" className="text-[#4ECDC4] hover:underline">
                      Contact Support
                    </a>
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/10 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-sm text-white/50">
            <p>© 2025 HealthAI Patient Portal. Your privacy and security are our top priorities.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}