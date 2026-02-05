import type { Config } from "tailwindcss"

const config = {
    darkMode: ["class"],
    content: [
        './pages/**/*.{ts,tsx}',
        './components/**/*.{ts,tsx}',
        './app/**/*.{ts,tsx}',
        './src/**/*.{ts,tsx}',
        '../../packages/ui/src/**/*.{ts,tsx}',
    ],
    prefix: "",
    theme: {
        container: {
            center: true,
            padding: "2rem",
            screens: {
                "2xl": "1400px",
            },
        },
        extend: {
            colors: {
                border: "var(--border)",
                input: "var(--input)",
                ring: "var(--ring)",
                background: "var(--background)",
                foreground: "var(--foreground)",
                primary: {
                    DEFAULT: "var(--primary)",
                    foreground: "var(--primary-foreground)",
                },
                secondary: {
                    DEFAULT: "var(--secondary)",
                    foreground: "var(--secondary-foreground)",
                },
                destructive: {
                    DEFAULT: "var(--destructive)",
                    foreground: "var(--destructive-foreground)",
                },
                muted: {
                    DEFAULT: "var(--muted)",
                    foreground: "var(--muted-foreground)",
                },
                accent: {
                    DEFAULT: "var(--accent)",
                    foreground: "var(--accent-foreground)",
                },
                popover: {
                    DEFAULT: "var(--popover)",
                    foreground: "var(--popover-foreground)",
                },
                card: {
                    DEFAULT: "var(--card)",
                    foreground: "var(--card-foreground)",
                },
                sidebar: {
                    DEFAULT: 'var(--sidebar)',
                    foreground: 'var(--sidebar-foreground)',
                    primary: 'var(--sidebar-primary)',
                    'primary-foreground': 'var(--sidebar-primary-foreground)',
                    accent: 'var(--sidebar-accent)',
                    'accent-foreground': 'var(--sidebar-accent-foreground)',
                    border: 'var(--sidebar-border)',
                    ring: 'var(--sidebar-ring)',
                },
                // Status colors for badges and alerts
                success: {
                    DEFAULT: 'var(--success)',
                    foreground: 'var(--success-foreground)',
                },
                warning: {
                    DEFAULT: 'var(--warning)',
                    foreground: 'var(--warning-foreground)',
                },
                info: {
                    DEFAULT: 'var(--info)',
                    foreground: 'var(--info-foreground)',
                },
            },
            borderRadius: {
                lg: "var(--radius, 0.625rem)",
                md: "calc(var(--radius, 0.625rem) - 2px)",
                sm: "calc(var(--radius, 0.625rem) - 4px)",
            },
            spacing: {
                // Density-aware spacing
                'density-xs': 'var(--spacing-xs, 0.5rem)',
                'density-sm': 'var(--spacing-sm, 0.75rem)',
                'density-md': 'var(--spacing-md, 1rem)',
                'density-lg': 'var(--spacing-lg, 1.5rem)',
                'density-xl': 'var(--spacing-xl, 2rem)',
            },
            fontSize: {
                // Override default Tailwind font sizes with theme-aware CSS variables
                // This allows text-xs, text-sm, etc. to automatically scale with theme
                'xs': 'var(--font-size-xs, 0.75rem)',
                'sm': 'var(--font-size-sm, 0.875rem)',
                'base': 'var(--font-size-md, 1rem)',
                'lg': 'var(--font-size-lg, 1.125rem)',
                'xl': 'var(--font-size-xl, 1.25rem)',
                '2xl': 'var(--font-size-2xl, 1.5rem)',
                '3xl': 'var(--font-size-3xl, 1.875rem)',
                '4xl': 'calc(var(--font-size-3xl, 1.875rem) * 1.2)',
                '5xl': 'calc(var(--font-size-3xl, 1.875rem) * 1.5)',
            },
            keyframes: {
                "accordion-down": {
                    from: { height: "0" },
                    to: { height: "var(--radix-accordion-content-height)" },
                },
                "accordion-up": {
                    from: { height: "var(--radix-accordion-content-height)" },
                    to: { height: "0" },
                },
                "pulse-glow": {
                    "0%, 100%": { boxShadow: "0 0 15px rgba(6, 182, 212, 0.4)" },
                    "50%": { boxShadow: "0 0 25px rgba(6, 182, 212, 0.6)" },
                },
            },
            animation: {
                "accordion-down": "accordion-down 0.2s ease-out",
                "accordion-up": "accordion-up 0.2s ease-out",
                "pulse-glow": "pulse-glow 2s ease-in-out infinite",
            },
            boxShadow: {
                'glow-primary': '0 0 15px rgba(6, 182, 212, 0.4), 0 0 30px rgba(6, 182, 212, 0.2)',
                'glow-accent': '0 0 15px rgba(139, 92, 246, 0.4), 0 0 30px rgba(139, 92, 246, 0.2)',
            },
        },
    },
    plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config
