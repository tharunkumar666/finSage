
import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			fontFamily: {
				// Families come from the tokens in src/tokens.css; each stack carries the Noto Sans ₹ subset second.
				sans: ['var(--font-body)'],
				body: ['var(--font-body)'],
				display: ['var(--font-display)'],
				figure: ['var(--font-figure)', { fontFeatureSettings: '"tnum" 1, "lnum" 1' }],
			},
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				success: {
					DEFAULT: 'hsl(var(--success))',
					foreground: 'hsl(var(--success-foreground))'
				},
				warning: {
					DEFAULT: 'hsl(var(--warning))',
					foreground: 'hsl(var(--warning-foreground))'
				},
				info: {
					DEFAULT: 'hsl(var(--info))',
					foreground: 'hsl(var(--info-foreground))'
				},
				signal: {
					DEFAULT: 'hsl(var(--signal))',
					deep: 'hsl(var(--signal-deep))',
					soft: 'hsl(var(--signal-soft))',
					foreground: 'hsl(var(--signal-foreground))',
					'on-soft': 'hsl(var(--on-soft))'
				},
				gain: {
					DEFAULT: 'hsl(var(--gain))',
					soft: 'hsl(var(--gain-soft))'
				},
				loss: {
					DEFAULT: 'hsl(var(--loss))',
					soft: 'hsl(var(--loss-soft))'
				},
				error: {
					DEFAULT: 'hsl(var(--error))',
					soft: 'hsl(var(--error-soft))'
				},
				// Compartment tints: identity of a part of the plan, never a state.
				data: {
					investments: 'var(--d-investments)',
					goals: 'var(--d-goals)',
					debt: 'var(--d-debt)'
				},
				compartment: {
					investments: 'hsl(var(--investments))',
					goals: 'hsl(var(--goals))',
					debt: 'hsl(var(--debt))',
					tray: 'hsl(var(--tray))'
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)',
				xl: 'calc(var(--radius) + 4px)',
				'2xl': 'calc(var(--radius) + 8px)',
				card: 'var(--radius-card)',
				control: 'var(--radius-input)',
				pill: 'var(--radius-pill)',
			},
			transitionDuration: {
				micro: '120ms',
				short: '220ms',
				long: '420ms',
			},
			transitionTimingFunction: {
				dose: 'cubic-bezier(0.16, 1, 0.3, 1)',
			},
			keyframes: {
				'accordion-down': {
					from: { opacity: '0', transform: 'translateY(-4px)' },
					to: { opacity: '1', transform: 'translateY(0)' }
				},
				'accordion-up': {
					from: { opacity: '1', transform: 'translateY(0)' },
					to: { opacity: '0', transform: 'translateY(-4px)' }
				},
				'fade-in': {
					'0%': { opacity: '0', transform: 'translateY(16px)' },
					'100%': { opacity: '1', transform: 'translateY(0)' }
				},
				'fade-in-right': {
					'0%': { opacity: '0', transform: 'translateX(16px)' },
					'100%': { opacity: '1', transform: 'translateX(0)' }
				},
				'scale-in': {
					'0%': { transform: 'scale(0.95)', opacity: '0' },
					'100%': { transform: 'scale(1)', opacity: '1' }
				},
				'slide-up': {
					'0%': { transform: 'translateY(100%)', opacity: '0' },
					'100%': { transform: 'translateY(0)', opacity: '1' }
				},
			},
			animation: {
				'accordion-down': 'accordion-down 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
				'accordion-up': 'accordion-up 0.15s cubic-bezier(0.7, 0, 0.84, 0)',
				'fade-in': 'fade-in 0.5s ease-out',
				'fade-in-right': 'fade-in-right 0.5s ease-out',
				'scale-in': 'scale-in 0.3s ease-out',
				'slide-up': 'slide-up 0.6s ease-out',
				'enter': 'fade-in 0.5s ease-out, scale-in 0.3s ease-out'
			},
			backgroundSize: {
				'300': '300% 300%',
			}
		}
	},
	plugins: [tailwindcssAnimate],
} satisfies Config;
