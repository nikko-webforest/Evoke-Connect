import { useThemeMode } from '@rocket.chat/ui-client';

import { EVOKE_BRAND } from '../../lib/evoke/brand';

export type EvokeLogoProps = {
	/** Rendered width in pixels; the wordmark keeps its aspect ratio. */
	width?: number;
	/** Force a variant for surfaces that keep the brand's dark shell in both themes. */
	variant?: 'auto' | 'light' | 'dark';
	className?: string;
};

/**
 * The Evoke wordmark, in the variant that reads on the surface it sits on.
 */
const EvokeLogo = ({ width = 148, variant = 'auto', className }: EvokeLogoProps) => {
	const theme = useThemeMode();
	const isDark = variant === 'auto' ? theme === 'dark' : variant === 'dark';
	const src = isDark ? EVOKE_BRAND.assets.logoDark : EVOKE_BRAND.assets.logoLight;

	return (
		<img
			src={`/${src}`}
			alt={EVOKE_BRAND.name}
			width={width}
			height={Math.round((width * 84) / 279)}
			className={className}
			style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
		/>
	);
};

export default EvokeLogo;
