import { PaletteStyleTag } from '@rocket.chat/fuselage';
import { useThemeMode } from '@rocket.chat/ui-client';

import { evokeContentPalette, evokeShellPaletteCss } from '../../../evoke/palette';
import { codeBlock } from '../lib/codeBlockStyles';

export const MainLayoutStyleTags = () => {
	const theme = useThemeMode();

	/* High contrast keeps its own accessible palette; the Evoke palette covers the light and dark themes. */
	const contentPalette = theme === 'light' || theme === 'dark' ? evokeContentPalette(theme) : undefined;

	return (
		<>
			<PaletteStyleTag theme={theme} selector='.rcx-content--main, .rcx-tile' palette={contentPalette} tagId={`main-palette-${theme}`} />
			<PaletteStyleTag theme='dark' selector='.rcx-sidebar--main, .rcx-sidebar-rail, .rcx-sidepanel, .rcx-navbar' palette={evokeShellPaletteCss()} tagId='sidebar-palette' />
			{theme === 'dark' && <PaletteStyleTag selector='.rcx-content--main' palette={codeBlock} tagId='codeBlock-palette' />}
		</>
	);
};
