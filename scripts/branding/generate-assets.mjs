#!/usr/bin/env node
/*
 * Generates the Evoke Connect brand assets from the official artwork.
 *
 * Source: scripts/branding/evoke-logo.png (white "evoke" wordmark on black).
 * Output: apps/meteor/_public/images/logo/* — the files the asset registry, the web manifest and
 * the login layout already point at, so a workspace keeps its logo after an upgrade and a fresh
 * install starts branded — plus the wordmark used by the client's loading screen.
 *
 * Run inside the app container, which has sharp installed:
 *   docker compose -f docker-compose.base44.yml exec -T app node scripts/branding/generate-assets.mjs
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCE = path.join(ROOT, 'scripts/branding/evoke-logo.png');
const OUT_DIR = path.join(ROOT, 'apps/meteor/_public/images/logo');
const EVOKE_DIR = path.join(ROOT, 'apps/meteor/_public/images/evoke');

const PRIMARY = { r: 0x10, g: 0x2a, b: 0x21 };
const WHITE = { r: 255, g: 255, b: 255 };
const BLACK = { r: 0, g: 0, b: 0 };

/** Where the first letter sits in the trimmed wordmark: the wordmark has five letters. */
const GLYPH_CROP = { left: 0.02, top: 0.3, width: 0.21, height: 0.62 };

/** Rebuilds the artwork as a transparent PNG whose alpha is the artwork's luminance. */
const wordmark = async (rgb) => {
	const { data, info } = await sharp(SOURCE).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
	const { width, height } = info;
	const rgba = Buffer.alloc(width * height * 4);
	for (let i = 0; i < width * height; i += 1) {
		rgba[i * 4] = rgb.r;
		rgba[i * 4 + 1] = rgb.g;
		rgba[i * 4 + 2] = rgb.b;
		rgba[i * 4 + 3] = data[i];
	}
	return sharp(rgba, { raw: { width, height, channels: 4 } })
		.trim({ threshold: 12 })
		.png()
		.toBuffer({ resolveWithObject: true });
};

const scaled = async (image, width) => sharp(image.data).resize({ width }).png().toBuffer({ resolveWithObject: true });

const glyphOf = async (image) => {
	const { width, height } = image.info;
	return sharp(image.data)
		.extract({
			left: Math.round(width * GLYPH_CROP.left),
			top: Math.round(height * GLYPH_CROP.top),
			width: Math.round(width * GLYPH_CROP.width),
			height: Math.round(height * GLYPH_CROP.height),
		})
		.png()
		.toBuffer({ resolveWithObject: true });
};

const roundedSquare = (size, fill, radius) =>
	`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${fill}"/></svg>`;

/** The app mark: the wordmark's first letter centred on the brand tile. */
const iconPng = async (glyph, size, { radius = Math.round(size * 0.22), glyphHeight = Math.round(size * 0.42) } = {}) => {
	const resized = await sharp(glyph.data)
		.resize({ height: glyphHeight, width: Math.round(size * 0.8), fit: 'inside' })
		.png()
		.toBuffer({ resolveWithObject: true });
	const background = Buffer.from(roundedSquare(size, '#102a21', radius));
	return sharp(background)
		.composite([{ input: resized.data, gravity: 'center' }])
		.png()
		.toBuffer();
};

/** Packs PNG frames into an .ico container (PNG-compressed entries, as current browsers expect). */
const ico = (frames) => {
	const header = Buffer.alloc(6);
	header.writeUInt16LE(0, 0);
	header.writeUInt16LE(1, 2);
	header.writeUInt16LE(frames.length, 4);
	let offset = 6 + frames.length * 16;
	const entries = frames.map(({ size, data }) => {
		const entry = Buffer.alloc(16);
		entry.writeUInt8(size >= 256 ? 0 : size, 0);
		entry.writeUInt8(size >= 256 ? 0 : size, 1);
		entry.writeUInt8(0, 2);
		entry.writeUInt8(0, 3);
		entry.writeUInt16LE(1, 4);
		entry.writeUInt16LE(32, 6);
		entry.writeUInt32LE(data.length, 8);
		entry.writeUInt32LE(offset, 12);
		offset += data.length;
		return entry;
	});
	return Buffer.concat([header, ...entries, ...frames.map((frame) => frame.data)]);
};

const write = async (name, data) => {
	await writeFile(path.join(OUT_DIR, name), data);
	console.log('wrote', name);
};

const main = async () => {
	await mkdir(OUT_DIR, { recursive: true });
	await mkdir(EVOKE_DIR, { recursive: true });

	const light = await wordmark(PRIMARY);
	const dark = await wordmark(WHITE);
	const black = await wordmark(BLACK);

	/* Wordmark at 3× the artwork, so it stays crisp at the largest size the layouts render. */
	const lightLarge = await scaled(light, 837);
	const darkLarge = await scaled(dark, 837);
	await write('logo.png', lightLarge.data);
	await write('logo_dark.png', darkLarge.data);
	await writeFile(path.join(EVOKE_DIR, 'evoke-logo-light.png'), lightLarge.data);
	await writeFile(path.join(EVOKE_DIR, 'evoke-logo-dark.png'), darkLarge.data);

	const asSvg = ({ data, info }) =>
		`<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}" viewBox="0 0 ${info.width} ${info.height}"><image width="${info.width}" height="${info.height}" href="data:image/png;base64,${data.toString('base64')}"/></svg>`;

	await write('logo.svg', asSvg(lightLarge));
	await write('logo_dark.svg', asSvg(darkLarge));

	/* App mark. */
	const glyph = await glyphOf(light);
	const blackGlyph = await glyphOf(black);
	const master = await iconPng(glyph, 1024);

	const iconNames = {
		512: 'android-chrome-512x512.png',
		192: 'android-chrome-192x192.png',
		180: 'apple-touch-icon.png',
		150: 'mstile-150x150.png',
		144: 'mstile-144x144.png',
		70: 'mstile-70x70.png',
	};
	for (const [size, name] of Object.entries(iconNames)) {
		const resized = await sharp(master).resize({ width: Number(size), height: Number(size) }).png().toBuffer();
		await write(name, resized);
		if (name === 'apple-touch-icon.png') await write('apple-touch-icon-precomposed.png', resized);
	}

	await write('1024x1024.png', master);
	await write('mstile-310x310.png', await sharp(master).resize({ width: 310, height: 310 }).png().toBuffer());
	await write(
		'mstile-310x150.png',
		await sharp(Buffer.from(roundedSquare(310, '#102a21', 0)))
			.composite([{ input: await sharp(glyph.data).resize({ height: 90 }).png().toBuffer(), gravity: 'center' }])
			.png()
			.toBuffer(),
	);

	for (const size of [16, 32]) {
		await write(`favicon-${size}x${size}.png`, await sharp(master).resize({ width: size, height: size }).png().toBuffer());
	}

	const svgGlyph = await sharp(glyph.data).resize({ height: 230 }).png().toBuffer({ resolveWithObject: true });
	await write(
		'icon.svg',
		`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
	<rect width="512" height="512" rx="112" fill="#102a21"/>
	<image href="data:image/png;base64,${svgGlyph.data.toString('base64')}" x="${Math.round((512 - svgGlyph.info.width) / 2)}" y="${Math.round((512 - svgGlyph.info.height) / 2)}" width="${svgGlyph.info.width}" height="${svgGlyph.info.height}"/>
</svg>`,
	);

	/* Safari pins the tab with the silhouette of this file: the tile with the letter cut out. */
	const pinned = await sharp(blackGlyph.data).resize({ height: 220 }).png().toBuffer({ resolveWithObject: true });
	await write(
		'safari-pinned-tab.svg',
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
	<defs><mask id="tile"><rect width="512" height="512" rx="112" fill="#fff"/><image href="data:image/png;base64,${pinned.data.toString('base64')}" x="${Math.round((512 - pinned.info.width) / 2)}" y="${Math.round((512 - pinned.info.height) / 2)}" width="${pinned.info.width}" height="${pinned.info.height}"/></mask></defs>
	<rect width="512" height="512" fill="#000" mask="url(#tile)"/>
</svg>`,
	);

	const frames = [];
	for (const size of [16, 32, 48]) {
		frames.push({ size, data: await sharp(master).resize({ width: size, height: size }).png().toBuffer() });
	}
	await writeFile(path.join(ROOT, 'apps/meteor/_public/favicon.ico'), ico(frames));
	console.log('wrote favicon.ico');

	/* Icons the manifest and the page metadata reference. */
	await writeFile(path.join(EVOKE_DIR, 'evoke-icon.svg'), await readFile(path.join(OUT_DIR, 'icon.svg')));
	for (const size of [512, 192, 180, 144]) {
		await writeFile(
			path.join(EVOKE_DIR, `evoke-icon-${size}.png`),
			await sharp(master).resize({ width: size, height: size }).png().toBuffer(),
		);
	}
	await writeFile(path.join(EVOKE_DIR, 'evoke-icon-maskable-512.png'), await iconPng(glyph, 512, { radius: 0, glyphHeight: 230 }));
	console.log('wrote images/evoke/*');
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
