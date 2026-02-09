/**
 * Hospital Portal - PWA Manifest Template
 *
 * PURPOSE: Progressive Web App configuration
 * Enables installable app with offline support
 *
 * FILE NAMING: manifest.ts
 * LOCATION: apps/hospital/app/manifest.ts
 */

import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Hospital Portal - HealthAI',
    short_name: 'Hospital',
    description: 'Hospital management system for Indian healthcare',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#2563EB',
    orientation: 'portrait-primary',
    scope: '/',
    lang: 'en-IN',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    screenshots: [
      {
        src: '/screenshots/dashboard.png',
        sizes: '1280x720',
        type: 'image/png',
        // @ts-ignore - form_factor is valid but not in types
        form_factor: 'wide',
        label: 'Hospital Dashboard',
      },
      {
        src: '/screenshots/mobile.png',
        sizes: '750x1334',
        type: 'image/png',
        // @ts-ignore
        form_factor: 'narrow',
        label: 'Mobile View',
      },
    ],
    categories: ['medical', 'health', 'business'],
    shortcuts: [
      {
        name: 'New Patient',
        short_name: 'Patient',
        description: 'Register a new patient',
        url: '/patients/new',
        icons: [{ src: '/icons/shortcut-patient.png', sizes: '96x96' }],
      },
      {
        name: 'OPD Queue',
        short_name: 'OPD',
        description: 'View OPD queue',
        url: '/opd/queue',
        icons: [{ src: '/icons/shortcut-opd.png', sizes: '96x96' }],
      },
      {
        name: 'Emergency',
        short_name: 'Emergency',
        description: 'Emergency admissions',
        url: '/emergency',
        icons: [{ src: '/icons/shortcut-emergency.png', sizes: '96x96' }],
      },
    ],
    related_applications: [],
    prefer_related_applications: false,
  }
}

// ============================================================================
// SERVICE WORKER REGISTRATION (Optional)
// ============================================================================

/*
// Create: apps/hospital/public/sw.js

const CACHE_NAME = 'hospital-v1'
const OFFLINE_URL = '/offline'

// Assets to cache on install
const PRECACHE_ASSETS = [
  '/',
  '/offline',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

// Install event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS)
    })
  )
  self.skipWaiting()
})

// Activate event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    })
  )
  self.clients.claim()
})

// Fetch event - Network first, fallback to cache
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match(OFFLINE_URL)
      })
    )
  }
})
*/

// ============================================================================
// SERVICE WORKER REGISTRATION HOOK
// ============================================================================

/*
// Create: apps/hospital/lib/hooks/use-service-worker.ts

'use client'

import { useEffect } from 'react'

export function useServiceWorker() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('SW registered:', registration.scope)
        })
        .catch((error) => {
          console.error('SW registration failed:', error)
        })
    }
  }, [])
}
*/
