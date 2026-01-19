'use client'

export function ReloadButton() {
    return (
        <button
            onClick={() => window.location.reload()}
            className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition-colors"
        >
            Try Again
        </button>
    )
}
