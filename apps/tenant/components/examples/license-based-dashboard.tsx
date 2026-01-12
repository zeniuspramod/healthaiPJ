'use client'

import { useEffect, useState } from 'react'
import { TenantConfigService } from '@/lib/services/tenant-config-service'

/**
 * Example: License-Based UI Rendering
 * 
 * This component demonstrates how to fetch licenses from super-admin
 * and conditionally render UI based on what licenses the tenant has.
 */

interface License {
    key: string
    licenseKey: string
    name: string
    description: string
    category: string
    hasQuantity: boolean
    quantity: number | null
    isActive: boolean
}

interface TenantConfig {
    tenantId: string
    tenantName: string
    deploymentModel: string
    subdomain: string
    licenses: License[]
}

export function LicenseBasedDashboard() {
    const [config, setConfig] = useState<TenantConfig | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchConfig() {
            try {
                const data = await TenantConfigService.getTenantConfig()
                setConfig(data)
            } catch (error) {
                console.error('Failed to fetch config:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchConfig()
    }, [])

    if (loading) {
        return <div>Loading tenant configuration...</div>
    }

    if (!config) {
        return <div>Failed to load configuration</div>
    }

    // Check for specific licenses
    const hasPharmacy = TenantConfigService.hasLicense(config, 'module:pharmacy')
    const hasLab = TenantConfigService.hasLicense(config, 'module:lab')
    const hasPatientCare = TenantConfigService.hasLicense(config, 'patient_care')
    const hasClinicalOps = TenantConfigService.hasLicense(config, 'clinical_operations')
    const hasTelehealth = TenantConfigService.hasLicense(config, 'telehealth_communication')
    const hasAI = TenantConfigService.hasLicense(config, 'ai_analytics')
    const hasMedicalDevices = TenantConfigService.hasLicense(config, 'medical_devices')
    const hasAdmin = TenantConfigService.hasLicense(config, 'administration')

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold mb-4">
                Welcome to {config.tenantName}
            </h1>

            <div className="mb-6">
                <h2 className="text-lg font-semibold mb-2">Active Licenses</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {config.licenses.map((license) => (
                        <div
                            key={license.licenseKey}
                            className="border rounded-lg p-4 bg-white shadow-sm"
                        >
                            <h3 className="font-semibold text-blue-600">{license.name}</h3>
                            <p className="text-sm text-gray-600 mt-1">{license.description}</p>
                            <div className="mt-2 text-xs text-gray-500">
                                <div>Category: {license.category}</div>
                                <div>UUID: {license.licenseKey.substring(0, 8)}...</div>
                                {license.hasQuantity && (
                                    <div>Quantity: {license.quantity || 'Unlimited'}</div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Pharmacy Module */}
                {hasPharmacy ? (
                    <div className="border rounded-lg p-4 bg-green-50">
                        <h3 className="font-semibold text-green-700">💊 Pharmacy</h3>
                        <p className="text-sm mt-2">Manage prescriptions and inventory</p>
                        <button className="mt-3 px-4 py-2 bg-green-600 text-white rounded">
                            Open Pharmacy
                        </button>
                    </div>
                ) : (
                    <div className="border rounded-lg p-4 bg-gray-100">
                        <h3 className="font-semibold text-gray-500">💊 Pharmacy</h3>
                        <p className="text-sm mt-2 text-gray-600">Not available in your plan</p>
                        <button className="mt-3 px-4 py-2 bg-gray-400 text-white rounded cursor-not-allowed" disabled>
                            Upgrade to Access
                        </button>
                    </div>
                )}

                {/* Laboratory Module */}
                {hasLab ? (
                    <div className="border rounded-lg p-4 bg-blue-50">
                        <h3 className="font-semibold text-blue-700">🔬 Laboratory</h3>
                        <p className="text-sm mt-2">Manage lab tests and results</p>
                        <button className="mt-3 px-4 py-2 bg-blue-600 text-white rounded">
                            Open Laboratory
                        </button>
                    </div>
                ) : (
                    <div className="border rounded-lg p-4 bg-gray-100">
                        <h3 className="font-semibold text-gray-500">🔬 Laboratory</h3>
                        <p className="text-sm mt-2 text-gray-600">Not available in your plan</p>
                        <button className="mt-3 px-4 py-2 bg-gray-400 text-white rounded cursor-not-allowed" disabled>
                            Upgrade to Access
                        </button>
                    </div>
                )}

                {/* Patient Care */}
                {hasPatientCare ? (
                    <div className="border rounded-lg p-4 bg-purple-50">
                        <h3 className="font-semibold text-purple-700">👥 Patient Care</h3>
                        <p className="text-sm mt-2">Patient management and coordination</p>
                        <button className="mt-3 px-4 py-2 bg-purple-600 text-white rounded">
                            Open Patient Care
                        </button>
                    </div>
                ) : (
                    <div className="border rounded-lg p-4 bg-gray-100">
                        <h3 className="font-semibold text-gray-500">👥 Patient Care</h3>
                        <p className="text-sm mt-2 text-gray-600">Not available in your plan</p>
                        <button className="mt-3 px-4 py-2 bg-gray-400 text-white rounded cursor-not-allowed" disabled>
                            Upgrade to Access
                        </button>
                    </div>
                )}

                {/* Clinical Operations */}
                {hasClinicalOps ? (
                    <div className="border rounded-lg p-4 bg-indigo-50">
                        <h3 className="font-semibold text-indigo-700">🏥 Clinical Operations</h3>
                        <p className="text-sm mt-2">Clinical workflow management</p>
                        <button className="mt-3 px-4 py-2 bg-indigo-600 text-white rounded">
                            Open Clinical Ops
                        </button>
                    </div>
                ) : (
                    <div className="border rounded-lg p-4 bg-gray-100">
                        <h3 className="font-semibold text-gray-500">🏥 Clinical Operations</h3>
                        <p className="text-sm mt-2 text-gray-600">Not available in your plan</p>
                        <button className="mt-3 px-4 py-2 bg-gray-400 text-white rounded cursor-not-allowed" disabled>
                            Upgrade to Access
                        </button>
                    </div>
                )}

                {/* Telehealth */}
                {hasTelehealth ? (
                    <div className="border rounded-lg p-4 bg-teal-50">
                        <h3 className="font-semibold text-teal-700">📹 Telehealth</h3>
                        <p className="text-sm mt-2">Virtual consultations</p>
                        <button className="mt-3 px-4 py-2 bg-teal-600 text-white rounded">
                            Open Telehealth
                        </button>
                    </div>
                ) : (
                    <div className="border rounded-lg p-4 bg-gray-100">
                        <h3 className="font-semibold text-gray-500">📹 Telehealth</h3>
                        <p className="text-sm mt-2 text-gray-600">Not available in your plan</p>
                        <button className="mt-3 px-4 py-2 bg-gray-400 text-white rounded cursor-not-allowed" disabled>
                            Upgrade to Access
                        </button>
                    </div>
                )}

                {/* AI & Analytics */}
                {hasAI ? (
                    <div className="border rounded-lg p-4 bg-orange-50">
                        <h3 className="font-semibold text-orange-700">🤖 AI & Analytics</h3>
                        <p className="text-sm mt-2">AI-powered insights</p>
                        <button className="mt-3 px-4 py-2 bg-orange-600 text-white rounded">
                            Open Analytics
                        </button>
                    </div>
                ) : (
                    <div className="border rounded-lg p-4 bg-gray-100">
                        <h3 className="font-semibold text-gray-500">🤖 AI & Analytics</h3>
                        <p className="text-sm mt-2 text-gray-600">Not available in your plan</p>
                        <button className="mt-3 px-4 py-2 bg-gray-400 text-white rounded cursor-not-allowed" disabled>
                            Upgrade to Access
                        </button>
                    </div>
                )}

                {/* Medical Devices */}
                {hasMedicalDevices ? (
                    <div className="border rounded-lg p-4 bg-pink-50">
                        <h3 className="font-semibold text-pink-700">🔌 Medical Devices</h3>
                        <p className="text-sm mt-2">Device integration</p>
                        <button className="mt-3 px-4 py-2 bg-pink-600 text-white rounded">
                            Open Devices
                        </button>
                    </div>
                ) : (
                    <div className="border rounded-lg p-4 bg-gray-100">
                        <h3 className="font-semibold text-gray-500">🔌 Medical Devices</h3>
                        <p className="text-sm mt-2 text-gray-600">Not available in your plan</p>
                        <button className="mt-3 px-4 py-2 bg-gray-400 text-white rounded cursor-not-allowed" disabled>
                            Upgrade to Access
                        </button>
                    </div>
                )}

                {/* Administration */}
                {hasAdmin ? (
                    <div className="border rounded-lg p-4 bg-yellow-50">
                        <h3 className="font-semibold text-yellow-700">⚙️ Administration</h3>
                        <p className="text-sm mt-2">Administrative tools</p>
                        <button className="mt-3 px-4 py-2 bg-yellow-600 text-white rounded">
                            Open Admin
                        </button>
                    </div>
                ) : (
                    <div className="border rounded-lg p-4 bg-gray-100">
                        <h3 className="font-semibold text-gray-500">⚙️ Administration</h3>
                        <p className="text-sm mt-2 text-gray-600">Not available in your plan</p>
                        <button className="mt-3 px-4 py-2 bg-gray-400 text-white rounded cursor-not-allowed" disabled>
                            Upgrade to Access
                        </button>
                    </div>
                )}
            </div>

            {/* Debug Info */}
            <div className="mt-8 p-4 bg-gray-50 rounded border">
                <h3 className="font-semibold mb-2">Debug Info</h3>
                <pre className="text-xs overflow-auto">
                    {JSON.stringify(config, null, 2)}
                </pre>
            </div>
        </div>
    )
}
