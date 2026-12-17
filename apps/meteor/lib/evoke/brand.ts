/**
 * Evoke Connect brand definition.
 *
 * This module is the single source of truth for the brand values that code reads: the product
 * name and metadata, the asset paths, and the colour palette the client applies to Fuselage.
 * Stylesheet tokens mirror the four brand colours in
 * `apps/meteor/client/styles/imports/evoke/tokens.css`; change both together.
 */

export const EVOKE_BRAND = {
	name: 'Evoke Connect',
	shortName: 'Evoke',
	company: 'Evoke Fragrance Bar',
	tagline: 'The official internal communication platform of Evoke Fragrance Bar',
	description: 'Evoke Connect is the internal communication platform of Evoke Fragrance Bar: channels, direct messages and file sharing for our teams.',
	themeColor: '#102A21',
	colors: {
		primary: '#102A21',
		secondary: '#237A57',
		lightBackground: '#F5F7F6',
		text: '#171717',
	},
	assets: {
		/** Wordmark for light backgrounds, ink on transparent. */
		logoLight: 'images/evoke/evoke-logo-light.png',
		/** Wordmark for dark backgrounds, white on transparent. */
		logoDark: 'images/evoke/evoke-logo-dark.png',
		/** Square app mark, used for the favicon and installable icons. */
		icon: 'images/evoke/evoke-icon.svg',
	},
} as const;

/**
 * Fuselage palette overrides for the application shell. The values are written as CSS custom
 * properties by `client/evoke/palette.ts`, which also mirrors each one under the theme key the
 * Tamagui-based components read.
 */
export type EvokeTheme = 'light' | 'dark';

export const evokePalettes: Record<EvokeTheme, Record<string, string>> = {
	light: {
		'surface-tint': EVOKE_BRAND.colors.lightBackground,
		'surface-light': '#FFFFFF',
		'surface-room': '#FFFFFF',
		'surface-neutral': '#E6EBE8',
		'surface-hover': '#EDF2EF',
		'surface-selected': '#D9E6DF',
		'surface-dark': EVOKE_BRAND.colors.primary,
		'surface-sidebar': EVOKE_BRAND.colors.primary,
		'stroke-extra-light': '#E6EBE8',
		'stroke-light': '#D5DFDA',
		'stroke-medium': '#A9B8B1',
		'stroke-dark': '#6B7C74',
		'stroke-highlight': EVOKE_BRAND.colors.secondary,
		'stroke-extra-light-highlight': '#D6E9E0',
		'font-white': '#FFFFFF',
		'font-default': EVOKE_BRAND.colors.text,
		'font-titles-labels': EVOKE_BRAND.colors.primary,
		'font-secondary-info': '#52645C',
		'font-annotation': '#6B7C74',
		'font-hint': '#6B7C74',
		'font-info': '#1C6448',
		'font-pure-black': EVOKE_BRAND.colors.text,
		'font-pure-white': '#FFFFFF',
		'button-background-primary-default': EVOKE_BRAND.colors.secondary,
		'button-background-primary-hover': '#1C6448',
		'button-background-primary-press': '#16503A',
		'button-background-primary-focus': EVOKE_BRAND.colors.secondary,
		'button-background-primary-keyfocus': EVOKE_BRAND.colors.secondary,
		'button-background-primary-disabled': '#CFE0D8',
		'button-font-on-primary': '#FFFFFF',
		'button-font-on-primary-disabled': '#FFFFFF',
		'badge-background-level-2': EVOKE_BRAND.colors.secondary,
		'status-background-info': '#E3F0EA',
		'status-font-on-info': '#1C6448',
		'status-font-on-primary': '#1C6448',
		'shadow-highlight': '#D6E9E0',
		'shadow-elevation-border': '#E6EBE8',
	},
	dark: {
		'surface-tint': '#0B1712',
		'surface-light': '#12241D',
		'surface-room': '#0F1E18',
		'surface-neutral': '#1B3229',
		'surface-hover': '#16281F',
		'surface-selected': '#23443A',
		'surface-dark': '#E8EFEB',
		'surface-sidebar': '#0D1F18',
		'stroke-extra-light': '#22403A',
		'stroke-light': '#2A4A40',
		'stroke-medium': '#3A6154',
		'stroke-dark': '#A8BBB2',
		'stroke-highlight': '#4FA87F',
		'stroke-extra-light-highlight': '#2A4A40',
		'font-white': '#FFFFFF',
		'font-default': '#E8EFEB',
		'font-titles-labels': '#F2F5F3',
		'font-secondary-info': '#A8BBB2',
		'font-annotation': '#8FA49B',
		'font-hint': '#8FA49B',
		'font-info': '#6FC09A',
		'font-pure-black': '#E8EFEB',
		'font-pure-white': '#FFFFFF',
		'button-background-primary-default': EVOKE_BRAND.colors.secondary,
		'button-background-primary-hover': '#2C9068',
		'button-background-primary-press': '#1C6448',
		'button-background-primary-focus': EVOKE_BRAND.colors.secondary,
		'button-background-primary-keyfocus': EVOKE_BRAND.colors.secondary,
		'button-background-primary-disabled': '#1B3229',
		'button-font-on-primary': '#FFFFFF',
		'button-font-on-primary-disabled': '#FFFFFF',
		'badge-background-level-2': EVOKE_BRAND.colors.secondary,
		'status-background-info': '#17332A',
		'status-font-on-info': '#6FC09A',
		'status-font-on-primary': '#6FC09A',
		'shadow-highlight': '#17332A',
		'shadow-elevation-border': '#22403A',
	},
};

/**
 * The sidebar and top bar keep the brand's dark green in both themes, so the shell reads the
 * same for every employee whatever theme their device uses.
 */
export const evokeShellPalette: Record<string, string> = {
	'surface-sidebar': EVOKE_BRAND.colors.primary,
	'surface-light': '#16352A',
	'surface-neutral': '#1D4033',
	'surface-hover': '#1B3B2F',
	'surface-selected': EVOKE_BRAND.colors.secondary,
	'stroke-extra-light': '#22403A',
	'stroke-light': '#22403A',
	'stroke-medium': '#2F544A',
	'stroke-dark': '#A9C4B8',
	'font-white': '#FFFFFF',
	'font-default': '#EAF2EE',
	'font-titles-labels': '#FFFFFF',
	'font-secondary-info': '#A9C4B8',
	'font-annotation': '#8FA99D',
	'font-hint': '#8FA99D',
	'font-info': '#9FD8BE',
};
