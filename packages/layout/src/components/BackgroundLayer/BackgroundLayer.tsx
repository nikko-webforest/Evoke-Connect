import type { ReactNode } from 'react';

import { useLayoutContext } from '../../contexts/LayoutContext.js';
import { useDarkMode } from '../../DarkModeProvider.js';
import BackgroundImage from './BackgroundImage.js';
import { Wrapper } from './BackgroundLayer.styles.js';

export type BackgroundLayerProps = {
	children?: ReactNode;
};

const BackgroundLayer = ({ children }: BackgroundLayerProps) => {
	const { background, backgroundDark = background } = useLayoutContext();
	const darkMode = useDarkMode();
	/* The brand tokens are declared by the application; the fallbacks keep the layer usable on its own. */
	const backgroundColor = darkMode ? 'var(--evoke-login-background-dark, #0b1712)' : 'var(--evoke-login-background-light, #eaf0ec)';
	const color = darkMode ? '#ffffff' : 'var(--evoke-color-text, #171717)';
	const backgroundImage = darkMode ? backgroundDark : background;

	return (
		<Wrapper color={color} backgroundImage={backgroundImage}>
			{!backgroundImage && <BackgroundImage backgroundColor={backgroundColor} />}
			{children}
		</Wrapper>
	);
};

export default BackgroundLayer;
