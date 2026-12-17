import { QueryClientProvider } from '@tanstack/react-query';
import { Suspense } from 'react';
import { createPortal } from 'react-dom';

import { EVOKE_BRAND } from '../../../lib/evoke/brand';
import PageLoading from '../../components/PageLoading';
import { preloadedLazy } from '../../lib/preloadedLazy';
import { queryClient } from '../../lib/queryClient';
import OutermostErrorBoundary from './OutermostErrorBoundary';

const MeteorProvider = preloadedLazy(() => import('../../providers/MeteorProvider'));
const AppLayout = preloadedLazy(() => import('./AppLayout'));

const AppRoot = () => (
	<OutermostErrorBoundary>
		{createPortal(
			<>
				<meta charSet='utf-8' />
				<meta httpEquiv='content-type' content='text/html; charset=utf-8' />
				<meta httpEquiv='expires' content='-1' />
				<meta httpEquiv='X-UA-Compatible' content='IE=edge' />
				<meta name='fragment' content='!' />
				<meta name='distribution' content='global' />
				<meta name='viewport' content='width=device-width, initial-scale=1, interactive-widget=resizes-content' />
				<meta name='rating' content='general' />
				<meta name='mobile-web-app-capable' content='yes' />
				<meta name='apple-mobile-web-app-capable' content='yes' />
				<meta name='msapplication-TileImage' content='images/evoke/evoke-icon-144.png' />
				<meta name='msapplication-config' content='images/browserconfig.xml' />
				<meta name='description' content={EVOKE_BRAND.description} />
				<meta name='theme-color' content={EVOKE_BRAND.themeColor} />
				<meta property='og:image' content='images/evoke/evoke-icon-512.png' />
				<meta property='twitter:image' content='images/evoke/evoke-icon-512.png' />
				<link rel='manifest' href='images/manifest.json' />
				<link rel='chrome-webstore-item' href='https://chrome.google.com/webstore/detail/nocfbnnmjnndkbipkabodnheejiegccf' />
				<link rel='mask-icon' href='images/evoke/evoke-icon.svg' color={EVOKE_BRAND.themeColor} />
				<link rel='apple-touch-icon' sizes='180x180' href='images/evoke/evoke-icon-180.png' />
				<link rel='apple-touch-icon-precomposed' href='images/evoke/evoke-icon-180.png' />
			</>,
			document.head,
		)}
		<Suspense fallback={<PageLoading />}>
			<QueryClientProvider client={queryClient}>
				<MeteorProvider>
					<AppLayout />
				</MeteorProvider>
			</QueryClientProvider>
		</Suspense>
	</OutermostErrorBoundary>
);

export default AppRoot;
