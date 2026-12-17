import { EVOKE_BRAND } from '../../lib/evoke/brand';

const PageLoading = () => (
	<div className='page-loading' role='alert' aria-busy='true' aria-live='polite' aria-label='loading'>
		<picture>
			<source srcSet={`/${EVOKE_BRAND.assets.logoDark}`} media='(prefers-color-scheme: dark)' />
			<img className='evoke-loading-logo' src={`/${EVOKE_BRAND.assets.logoLight}`} alt={EVOKE_BRAND.name} width={132} />
		</picture>
		<div className='loading__animation'>
			<div className='loading__animation__bounce' />
			<div className='loading__animation__bounce' />
			<div className='loading__animation__bounce' />
		</div>
	</div>
);

export default PageLoading;
