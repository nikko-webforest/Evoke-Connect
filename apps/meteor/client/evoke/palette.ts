import { evokePalettes, evokeShellPalette } from '../../lib/evoke/brand';
import type { EvokeTheme } from '../../lib/evoke/brand';

/**
 * Builds the palette CSS handed to `PaletteStyleTag`. Declaring `--rcx-color-*` here is enough:
 * the component mirrors every one of them under the theme key the Tamagui components read.
 */
const paletteCss = (selector: string, values: Record<string, string>) =>
	`${selector} {\n${Object.entries(values)
		.map(([name, value]) => `--rcx-color-${name}: ${value};`)
		.join('\n')}\n}`;

/** The application canvas: page background, room surfaces and the base text colours. */
export const evokeAppPalette = (theme: EvokeTheme) => paletteCss(':root', evokePalettes[theme]);

/** The conversation area, which carries its own palette inside the main layout. */
export const evokeContentPalette = (theme: EvokeTheme) => paletteCss('.rcx-content--main, .rcx-tile', evokePalettes[theme]);

/** The workspace shell: sidebar, side panels and the top bar. */
export const evokeShellPaletteCss = () =>
	paletteCss('.rcx-sidebar--main, .rcx-sidebar-rail, .rcx-sidepanel, .rcx-navbar', evokeShellPalette);
