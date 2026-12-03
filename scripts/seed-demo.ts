/**
 * Idempotent demo catalog seed: brands, categories, products (with variants)
 * and storefront banners. Product photos are served from
 * `static/images/products/` at `/images/products/<file>`; banner images from
 * `static/images/banners/` at `/images/banners/<file>`. Re-running updates rows
 * in place (products/brands/categories keyed by slug / sku, banners by a fixed
 * id) and replaces each product's image rows.
 *
 * Also deactivates (never deletes) legacy banners from `scripts/seed.ts` whose
 * local image under `static/` is missing.
 *
 * Usage: pnpm run seed:demo
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { and, eq } from 'drizzle-orm';
import { createPostgresDb } from '#lib/server/db/core.ts';
import { createSqliteDb } from '#lib/server/db/sqlite.ts';
import * as postgres from '#lib/server/db/schema.pg.ts';
import * as sqlite from '#lib/server/db/schema.sqlite.ts';

const provider = process.env.DB_PROVIDER;

if (provider !== 'postgres' && provider !== 'sqlite') {
	throw new Error('DB_PROVIDER must be "sqlite" or "postgres"');
}

const schema = provider === 'postgres' ? postgres : sqlite;

const db =
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	(
		provider === 'postgres'
			? createPostgresDb(process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? '').db
			: createSqliteDb(process.env.SQLITE_PATH || './data/ecommerce.sqlite').db
	) as any;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const s = schema as any;
const now = new Date();
const id = () => crypto.randomUUID();
const daysFromNow = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

const STATIC_DIR = fileURLToPath(new URL('../static/', import.meta.url));
const IMAGE_DIR = join(STATIC_DIR, 'images/products/');
const IMAGE_URL_PREFIX = '/images/products/';
const BANNER_IMAGE_DIR = join(STATIC_DIR, 'images/banners/');
const BANNER_URL_PREFIX = '/images/banners/';
const DEMO_BANNER_ID_PREFIX = 'demo-banner-';

type BrandSlug = 'vorlen' | 'nordara' | 'kestrel-row' | 'lumi-atelier' | 'hearthwood';
type CategorySlug = 'electronics' | 'fashion' | 'shoes' | 'accessories' | 'beauty' | 'home-living';

/** Option values: [value, stock, optional colorHex]. */
type OptionSeed = {
	name: string;
	values: [value: string, stock: number, colorHex?: string][];
};

type ProductSeed = {
	/** Suffix of the product sku (`DEMO-<code>`). */
	code: string;
	name: string;
	slug: string;
	/** File name inside static/images/products/. */
	image: string;
	brand: BrandSlug;
	category: CategorySlug;
	shortDescription: string;
	description: string;
	/** IDR, whole rupiah. */
	price: number;
	compareAtPrice?: number;
	/** Average rating on a 0-5 scale, stored as hundredths (4.6 -> 460). */
	rating: number;
	ratingCount: number;
	soldCount: number;
	isFeatured?: boolean;
	isNewArrival?: boolean;
	isDeal?: boolean;
	/** Days from the seed run until the deal ends (deals only). */
	dealEndsInDays?: number;
	specs: Record<string, string>;
	/** Stock for the single "Standard" variant when `options` is not set. */
	stock?: number;
	options?: OptionSeed;
};

const BRANDS: { name: string; slug: BrandSlug; description: string }[] = [
	{ name: 'Vorlen', slug: 'vorlen', description: 'Everyday audio and smart devices.' },
	{ name: 'Nordara', slug: 'nordara', description: 'Minimal essentials for the wardrobe.' },
	{ name: 'Kestrel Row', slug: 'kestrel-row', description: 'Footwear and leather goods.' },
	{ name: 'Lumi Atelier', slug: 'lumi-atelier', description: 'Skincare and fragrance.' },
	{ name: 'Hearthwood', slug: 'hearthwood', description: 'Homeware for slow mornings.' }
];

const CATEGORIES: { name: string; slug: CategorySlug; description: string }[] = [
	{ name: 'Electronics', slug: 'electronics', description: 'Audio, wearables and gadgets.' },
	{ name: 'Fashion', slug: 'fashion', description: 'Apparel for every day.' },
	{ name: 'Shoes', slug: 'shoes', description: 'Sneakers, trainers and boots.' },
	{
		name: 'Accessories',
		slug: 'accessories',
		description: 'Bags, watches and small leather goods.'
	},
	{ name: 'Beauty', slug: 'beauty', description: 'Skincare, makeup and fragrance.' },
	{ name: 'Home & Living', slug: 'home-living', description: 'Lighting, ceramics and decor.' }
];

type BannerKey = 'hero' | 'promo' | 'cta' | 'category';

type BannerSeed = {
	/** Stable id (`demo-banner-*`) so re-runs update the same row. */
	id: string;
	key: BannerKey;
	title: string;
	subtitle: string;
	/** File name inside static/images/banners/. */
	image: string;
	/** File name inside static/images/banners/, when a mobile crop exists. */
	mobileImage?: string;
	ctaLabel: string;
	ctaUrl: string;
	position: number;
};

const BANNERS: BannerSeed[] = [
	// Hero carousel
	{
		id: 'demo-banner-hero-audio',
		key: 'hero',
		title: 'Sound that follows you',
		subtitle: 'Aurelia headphones with adaptive noise cancelling and 40 hours of battery.',
		image: 'hero-audio.jpg',
		mobileImage: 'hero-audio-mobile.jpg',
		ctaLabel: 'Shop headphones',
		ctaUrl: '/products/aurelia-wireless-headphones',
		position: 0
	},
	{
		id: 'demo-banner-hero-fashion',
		key: 'hero',
		title: 'Everyday fits, made to layer',
		subtitle: 'Denim, knits and tees in relaxed cuts you will reach for daily.',
		image: 'hero-fashion.jpg',
		mobileImage: 'hero-fashion-mobile.jpg',
		ctaLabel: 'Shop fashion',
		ctaUrl: '/categories/fashion',
		position: 1
	},
	{
		id: 'demo-banner-hero-sneakers',
		key: 'hero',
		title: 'Step into your next favorite pair',
		subtitle: 'Clean court sneakers and runners built for all-day comfort.',
		image: 'hero-sneakers.jpg',
		mobileImage: 'hero-sneakers-mobile.jpg',
		ctaLabel: 'Shop shoes',
		ctaUrl: '/categories/shoes',
		position: 2
	},
	{
		id: 'demo-banner-hero-beauty',
		key: 'hero',
		title: 'Glow that lasts all day',
		subtitle: 'Hydrating serums, matte lipsticks and warm evening fragrance.',
		image: 'hero-beauty.jpg',
		mobileImage: 'hero-beauty-mobile.jpg',
		ctaLabel: 'Shop beauty',
		ctaUrl: '/categories/beauty',
		position: 3
	},

	// Promo strip
	{
		id: 'demo-banner-promo-deals',
		key: 'promo',
		title: 'Big savings on top picks',
		subtitle: 'Limited-time markdowns across electronics, shoes and beauty.',
		image: 'promo-deals.jpg',
		ctaLabel: 'Shop deals',
		ctaUrl: '/products?deal=true',
		position: 0
	},

	// Call to action
	{
		id: 'demo-banner-cta-new-arrivals',
		key: 'cta',
		title: 'Fresh arrivals, just landed',
		subtitle: 'New this week: smartwatches, knits, Chelsea boots and more.',
		image: 'cta-new-arrivals.jpg',
		ctaLabel: "See what's new",
		ctaUrl: '/products?newArrival=true',
		position: 0
	},

	// Category tiles
	{
		id: 'demo-banner-category-electronics',
		key: 'category',
		title: 'Electronics',
		subtitle: 'Headphones, watches and gadgets that work hard.',
		image: 'category-electronics.jpg',
		ctaLabel: 'Shop electronics',
		ctaUrl: '/categories/electronics',
		position: 0
	},
	{
		id: 'demo-banner-category-fashion',
		key: 'category',
		title: 'Fashion',
		subtitle: 'Layering pieces for every day of the week.',
		image: 'category-fashion.jpg',
		ctaLabel: 'Shop fashion',
		ctaUrl: '/categories/fashion',
		position: 1
	},
	{
		id: 'demo-banner-category-shoes',
		key: 'category',
		title: 'Shoes',
		subtitle: 'Sneakers, trainers and boots for every step.',
		image: 'category-shoes.jpg',
		ctaLabel: 'Shop shoes',
		ctaUrl: '/categories/shoes',
		position: 2
	},
	{
		id: 'demo-banner-category-accessories',
		key: 'category',
		title: 'Accessories',
		subtitle: 'Leather goods and watches that finish the look.',
		image: 'category-accessories.jpg',
		ctaLabel: 'Shop accessories',
		ctaUrl: '/categories/accessories',
		position: 3
	},
	{
		id: 'demo-banner-category-beauty',
		key: 'category',
		title: 'Beauty',
		subtitle: 'Serums, lipsticks and fragrance worth reaching for.',
		image: 'category-beauty.jpg',
		ctaLabel: 'Shop beauty',
		ctaUrl: '/categories/beauty',
		position: 4
	},
	{
		id: 'demo-banner-category-home-living',
		key: 'category',
		title: 'Home & Living',
		subtitle: 'Warm lighting and ceramics for slow mornings.',
		image: 'category-home-living.jpg',
		ctaLabel: 'Shop home & living',
		ctaUrl: '/categories/home-living',
		position: 5
	}
];

const PRODUCTS: ProductSeed[] = [
	// Electronics
	{
		code: 'ELEC-001',
		name: 'Aurelia Wireless Headphones',
		slug: 'aurelia-wireless-headphones',
		image: 'wireless-headphones.jpg',
		brand: 'vorlen',
		category: 'electronics',
		shortDescription: 'Over-ear wireless headphones with adaptive noise cancelling.',
		description:
			'Aurelia pairs 40 mm drivers with adaptive noise cancelling that adjusts to your surroundings. Memory foam cushions and a foldable frame keep them comfortable on long commutes.',
		price: 1299000,
		compareAtPrice: 1599000,
		rating: 4.6,
		ratingCount: 182,
		soldCount: 540,
		isFeatured: true,
		specs: { Battery: 'Up to 40 hours', Connectivity: 'Bluetooth 5.3', Weight: '265 g' },
		options: {
			name: 'Color',
			values: [
				['Black', 14, '#111827'],
				['Sand', 8, '#d6c7a1'],
				['Navy', 6, '#1e3a8a']
			]
		}
	},
	{
		code: 'ELEC-002',
		name: 'Pulse Fit Smartwatch',
		slug: 'pulse-fit-smartwatch',
		image: 'smartwatch.jpg',
		brand: 'vorlen',
		category: 'electronics',
		shortDescription: 'Fitness smartwatch with GPS and a week-long battery.',
		description:
			'Pulse Fit tracks heart rate, sleep and more than 90 workout modes. The always-on AMOLED display stays readable in bright sunlight.',
		price: 899000,
		compareAtPrice: 1099000,
		rating: 4.4,
		ratingCount: 96,
		soldCount: 310,
		isNewArrival: true,
		specs: { Display: '1.4 inch AMOLED', Battery: 'Up to 7 days', 'Water rating': '5 ATM' },
		options: {
			name: 'Color',
			values: [
				['Graphite', 9, '#374151'],
				['Silver', 7, '#cbd5e1']
			]
		}
	},
	{
		code: 'ELEC-003',
		name: 'Tactile 87 Mechanical Keyboard',
		slug: 'tactile-87-mechanical-keyboard',
		image: 'mechanical-keyboard.jpg',
		brand: 'vorlen',
		category: 'electronics',
		shortDescription: 'Compact 87-key hot-swappable keyboard with RGB backlight.',
		description:
			'A tenkeyless layout frees up desk space while keeping the function row. Hot-swappable switches let you change the feel without soldering.',
		price: 749000,
		compareAtPrice: 899000,
		rating: 4.7,
		ratingCount: 233,
		soldCount: 410,
		isDeal: true,
		dealEndsInDays: 7,
		specs: {
			Layout: '87 keys, tenkeyless',
			Switches: 'Hot-swappable, linear',
			Connection: 'USB-C, 2.4 GHz'
		},
		stock: 25
	},
	{
		code: 'ELEC-004',
		name: 'Lumen Instant Camera',
		slug: 'lumen-instant-camera',
		image: 'instant-camera.jpg',
		brand: 'vorlen',
		category: 'electronics',
		shortDescription: 'Instant film camera with a built-in selfie mirror.',
		description:
			'Lumen prints credit-card-sized photos in about a minute. Auto exposure and a close-up lens make it easy to shoot indoors or out.',
		price: 1450000,
		rating: 4.3,
		ratingCount: 74,
		soldCount: 120,
		isFeatured: true,
		isNewArrival: true,
		specs: { Film: 'Instant, credit-card size', Lens: 'Fixed 60 mm', Flash: 'Built-in auto' },
		stock: 12
	},
	{
		code: 'ELEC-005',
		name: 'Tidewave Bluetooth Speaker',
		slug: 'tidewave-bluetooth-speaker',
		image: 'bluetooth-speaker.jpg',
		brand: 'vorlen',
		category: 'electronics',
		shortDescription: 'Waterproof portable speaker with 360-degree sound.',
		description:
			'Tidewave fills a room with 360-degree sound and shrugs off splashes, sand and the occasional drop. Pair two units for stereo.',
		price: 459000,
		compareAtPrice: 549000,
		rating: 4.5,
		ratingCount: 311,
		soldCount: 890,
		isDeal: true,
		dealEndsInDays: 3,
		specs: { Output: '20 W', Battery: 'Up to 12 hours', Rating: 'IP67' },
		options: {
			name: 'Color',
			values: [
				['Teal', 10, '#0f766e'],
				['Charcoal', 12, '#374151']
			]
		}
	},

	// Fashion
	{
		code: 'FASH-001',
		name: 'Classic Denim Trucker Jacket',
		slug: 'classic-denim-trucker-jacket',
		image: 'denim-jacket.jpg',
		brand: 'nordara',
		category: 'fashion',
		shortDescription: 'Mid-wash denim jacket with a relaxed fit.',
		description:
			'A timeless trucker silhouette in sturdy mid-wash denim. Metal buttons and two chest pockets make it easy to layer over tees or knits.',
		price: 389000,
		compareAtPrice: 459000,
		rating: 4.4,
		ratingCount: 88,
		soldCount: 205,
		isFeatured: true,
		specs: { Material: '100% cotton denim', Fit: 'Relaxed', Care: 'Machine wash cold' },
		options: {
			name: 'Size',
			values: [
				['S', 6],
				['M', 10],
				['L', 9],
				['XL', 4]
			]
		}
	},
	{
		code: 'FASH-002',
		name: 'Essential Cotton Crew Tee',
		slug: 'essential-cotton-crew-tee',
		image: 'white-tshirt.jpg',
		brand: 'nordara',
		category: 'fashion',
		shortDescription: 'Heavyweight 240 GSM crew-neck tee in organic cotton.',
		description:
			'Dense organic cotton that keeps its shape wash after wash. A ribbed collar and reinforced seams make it a reliable everyday staple.',
		price: 129000,
		compareAtPrice: 159000,
		rating: 4.8,
		ratingCount: 415,
		soldCount: 1210,
		isFeatured: true,
		specs: { Material: '100% organic cotton', Weight: '240 GSM', Fit: 'Regular' },
		options: {
			name: 'Size',
			values: [
				['XS', 10],
				['S', 18],
				['M', 22],
				['L', 16],
				['XL', 8]
			]
		}
	},
	{
		code: 'FASH-003',
		name: 'Merino Blend Knit Sweater',
		slug: 'merino-blend-knit-sweater',
		image: 'knit-sweater.jpg',
		brand: 'nordara',
		category: 'fashion',
		shortDescription: 'Fine-gauge knit in a merino and cotton blend.',
		description:
			'A soft fine-gauge knit that layers easily under a coat. The merino blend adds warmth without bulk.',
		price: 329000,
		rating: 4.2,
		ratingCount: 57,
		soldCount: 98,
		isNewArrival: true,
		specs: { Material: '70% merino, 30% cotton', Gauge: '12GG', Care: 'Hand wash' },
		options: {
			name: 'Color',
			values: [
				['Oatmeal', 7, '#d8c3a5'],
				['Forest', 5, '#14532d']
			]
		}
	},

	// Shoes
	{
		code: 'SHOE-001',
		name: 'Court Low Leather Sneakers',
		slug: 'court-low-leather-sneakers',
		image: 'white-sneakers.jpg',
		brand: 'kestrel-row',
		category: 'shoes',
		shortDescription: 'Clean low-top sneakers in smooth full-grain leather.',
		description:
			'Court Low pairs a minimal profile with a cushioned insole for all-day wear. The leather upper wipes clean in seconds.',
		price: 599000,
		compareAtPrice: 749000,
		rating: 4.5,
		ratingCount: 176,
		soldCount: 480,
		isFeatured: true,
		specs: { Upper: 'Full-grain leather', Sole: 'Rubber cupsole', Closure: 'Lace-up' },
		options: {
			name: 'Size',
			values: [
				['39', 4],
				['40', 6],
				['41', 8],
				['42', 7],
				['43', 5]
			]
		}
	},
	{
		code: 'SHOE-002',
		name: 'Vantage Runner Trainers',
		slug: 'vantage-runner-trainers',
		image: 'running-shoes.jpg',
		brand: 'kestrel-row',
		category: 'shoes',
		shortDescription: 'Lightweight daily trainers with responsive foam.',
		description:
			'Vantage uses a responsive foam midsole and a breathable knit upper for runs of any length. A grippy outsole handles wet pavement.',
		price: 679000,
		rating: 4.6,
		ratingCount: 240,
		soldCount: 640,
		isDeal: true,
		dealEndsInDays: 5,
		specs: { Weight: '260 g (size 42)', Drop: '8 mm', Upper: 'Engineered knit' },
		options: {
			name: 'Size',
			values: [
				['40', 5],
				['41', 9],
				['42', 9],
				['43', 6],
				['44', 3]
			]
		}
	},
	{
		code: 'SHOE-003',
		name: 'Harbor Chelsea Leather Boots',
		slug: 'harbor-chelsea-leather-boots',
		image: 'leather-boots.jpg',
		brand: 'kestrel-row',
		category: 'shoes',
		shortDescription: 'Elastic-side leather boots with a stacked heel.',
		description:
			'Harbor Chelsea boots are cut from oiled leather with a stacked heel for steady footing. Elastic side panels make them easy to slip on.',
		price: 849000,
		rating: 4.3,
		ratingCount: 67,
		soldCount: 133,
		isNewArrival: true,
		specs: { Upper: 'Oiled leather', Heel: '35 mm stacked', Lining: 'Textile' },
		options: {
			name: 'Size',
			values: [
				['40', 3],
				['41', 4],
				['42', 5],
				['43', 4],
				['44', 2]
			]
		}
	},

	// Accessories
	{
		code: 'ACC-001',
		name: 'Atlas Leather Daypack',
		slug: 'atlas-leather-daypack',
		image: 'leather-backpack.jpg',
		brand: 'kestrel-row',
		category: 'accessories',
		shortDescription: 'Full-grain leather backpack with a padded laptop sleeve.',
		description:
			'Atlas carries a 14-inch laptop and daily essentials with ease. The full-grain leather darkens and softens with age.',
		price: 1090000,
		compareAtPrice: 1290000,
		rating: 4.7,
		ratingCount: 129,
		soldCount: 210,
		isFeatured: true,
		specs: { Capacity: '18 L', Laptop: 'Up to 14 inch', Material: 'Full-grain leather' },
		options: {
			name: 'Color',
			values: [
				['Tan', 5, '#a16207'],
				['Black', 7, '#111827']
			]
		}
	},
	{
		code: 'ACC-002',
		name: 'Solenne Polarized Sunglasses',
		slug: 'solenne-polarized-sunglasses',
		image: 'sunglasses.jpg',
		brand: 'nordara',
		category: 'accessories',
		shortDescription: 'Round acetate frames with polarized UV400 lenses.',
		description:
			'Solenne frames are hand-finished acetate with lightweight polarized lenses. They cut glare on the road and on the water.',
		price: 289000,
		compareAtPrice: 359000,
		rating: 4.1,
		ratingCount: 45,
		soldCount: 150,
		isDeal: true,
		dealEndsInDays: 10,
		specs: { Lens: 'Polarized, UV400', Frame: 'Acetate', Case: 'Hard case included' },
		stock: 30
	},
	{
		code: 'ACC-003',
		name: 'Meridian Analog Watch',
		slug: 'meridian-analog-watch',
		image: 'analog-watch.jpg',
		brand: 'kestrel-row',
		category: 'accessories',
		shortDescription: 'Slim analog watch with a genuine leather strap.',
		description:
			'Meridian keeps its look understated with a slim case and a quartz movement. A genuine leather strap completes the classic profile.',
		price: 699000,
		rating: 4.4,
		ratingCount: 91,
		soldCount: 260,
		isNewArrival: true,
		specs: { Movement: 'Quartz', Case: '38 mm stainless steel', 'Water resistance': '30 m' },
		options: {
			name: 'Color',
			values: [
				['Silver', 6, '#cbd5e1'],
				['Gold', 4, '#ca8a04']
			]
		}
	},
	{
		code: 'ACC-004',
		name: 'Bifold Full-Grain Wallet',
		slug: 'bifold-full-grain-wallet',
		image: 'leather-wallet.jpg',
		brand: 'nordara',
		category: 'accessories',
		shortDescription: 'Slim bifold wallet with six card slots.',
		description:
			'A slim bifold that carries cards, cash and a few receipts without bulk. Full-grain leather is stitched by hand along every edge.',
		price: 219000,
		compareAtPrice: 259000,
		rating: 4.5,
		ratingCount: 138,
		soldCount: 420,
		specs: { Slots: '6 card slots', Material: 'Full-grain leather', Size: '11 x 9 cm' },
		options: {
			name: 'Color',
			values: [
				['Brown', 12, '#78350f'],
				['Black', 10, '#111827']
			]
		}
	},

	// Beauty
	{
		code: 'BEAU-001',
		name: 'Nocturne Eau de Parfum',
		slug: 'nocturne-eau-de-parfum',
		image: 'perfume.jpg',
		brand: 'lumi-atelier',
		category: 'beauty',
		shortDescription: 'Warm amber and sandalwood eau de parfum, 50 ml.',
		description:
			'Nocturne opens with bergamot and pink pepper, settles into jasmine and dries down to sandalwood and amber. Built to last through an evening out.',
		price: 890000,
		compareAtPrice: 990000,
		rating: 4.6,
		ratingCount: 102,
		soldCount: 230,
		isFeatured: true,
		specs: {
			Concentration: 'Eau de parfum',
			Notes: 'Bergamot, jasmine, sandalwood',
			Volume: '50 ml'
		},
		stock: 18
	},
	{
		code: 'BEAU-002',
		name: 'Dew Hydrating Serum',
		slug: 'dew-hydrating-serum',
		image: 'skincare-serum.jpg',
		brand: 'lumi-atelier',
		category: 'beauty',
		shortDescription: 'Lightweight hyaluronic serum for everyday hydration.',
		description:
			'Dew layers hyaluronic acid of three molecular weights to draw moisture into the skin. It absorbs quickly and sits well under sunscreen and makeup.',
		price: 259000,
		compareAtPrice: 319000,
		rating: 4.5,
		ratingCount: 264,
		soldCount: 730,
		isDeal: true,
		dealEndsInDays: 6,
		specs: { Volume: '30 ml', Skin: 'All skin types', 'Key ingredient': 'Hyaluronic acid' },
		stock: 40
	},
	{
		code: 'BEAU-003',
		name: 'Velvet Matte Lipstick',
		slug: 'velvet-matte-lipstick',
		image: 'lipstick.jpg',
		brand: 'lumi-atelier',
		category: 'beauty',
		shortDescription: 'Long-wear matte lipstick in three warm shades.',
		description:
			'Velvet glides on evenly and sets to a comfortable matte finish. Shea butter in the formula keeps lips from feeling dry.',
		price: 145000,
		rating: 4.3,
		ratingCount: 58,
		soldCount: 310,
		isNewArrival: true,
		specs: { Finish: 'Matte', Weight: '3.5 g', Wear: 'Up to 8 hours' },
		options: {
			name: 'Shade',
			values: [
				['Rosewood', 9, '#9f1239'],
				['Crimson', 7, '#b91c1c'],
				['Nude', 8, '#c08a73']
			]
		}
	},

	// Home & Living
	{
		code: 'HOME-001',
		name: 'Stoneware Everyday Mug',
		slug: 'stoneware-everyday-mug',
		image: 'ceramic-mug.jpg',
		brand: 'hearthwood',
		category: 'home-living',
		shortDescription: 'Stoneware mug with a satin glaze, 350 ml.',
		description:
			'Thrown-style stoneware with a satin glaze that feels good in the hand. Dishwasher and microwave safe for daily use.',
		price: 119000,
		rating: 4.7,
		ratingCount: 176,
		soldCount: 690,
		specs: { Capacity: '350 ml', Material: 'Stoneware', Care: 'Dishwasher and microwave safe' },
		options: {
			name: 'Color',
			values: [
				['Sage', 14, '#84a98c'],
				['Cream', 12, '#f5efe0']
			]
		}
	},
	{
		code: 'HOME-002',
		name: 'Arc Linen Table Lamp',
		slug: 'arc-linen-table-lamp',
		image: 'table-lamp.jpg',
		brand: 'hearthwood',
		category: 'home-living',
		shortDescription: 'Linen shade table lamp with a warm, dimmable glow.',
		description:
			'The Arc lamp throws a soft, even light through its linen shade. A steel arc base keeps the footprint small on a bedside table or desk.',
		price: 485000,
		compareAtPrice: 580000,
		rating: 4.4,
		ratingCount: 49,
		soldCount: 88,
		isFeatured: true,
		specs: { Height: '48 cm', Shade: 'Linen', Bulb: 'E27, not included' },
		stock: 15
	},
	{
		code: 'HOME-003',
		name: 'Fiddle Leaf Potted Plant',
		slug: 'fiddle-leaf-potted-plant',
		image: 'potted-plant.jpg',
		brand: 'hearthwood',
		category: 'home-living',
		shortDescription: 'Live indoor plant in a 15 cm ceramic pot.',
		description:
			'A healthy fiddle leaf fig shipped in a matte ceramic pot. Bright, indirect light and weekly watering keep the leaves glossy.',
		price: 265000,
		rating: 4.2,
		ratingCount: 33,
		soldCount: 61,
		isDeal: true,
		dealEndsInDays: 4,
		specs: { Height: '60 to 70 cm', Pot: '15 cm ceramic', Light: 'Bright, indirect' },
		stock: 8
	},
	{
		code: 'HOME-004',
		name: 'Cedar Smoke Scented Candle',
		slug: 'cedar-smoke-scented-candle',
		image: 'scented-candle.jpg',
		brand: 'hearthwood',
		category: 'home-living',
		shortDescription: 'Soy wax candle with cedar and smoked vanilla.',
		description:
			'Cedar Smoke burns for up to 50 hours in a reusable glass jar. Hand-poured in small batches with cotton wicks.',
		price: 176000,
		rating: 4.6,
		ratingCount: 120,
		soldCount: 380,
		isNewArrival: true,
		specs: { Wax: 'Soy blend', Burn: 'Up to 50 hours', Wick: 'Cotton' },
		stock: 20
	}
];

/** Every product gets a product sku `DEMO-<code>`; variant skus extend it. */
function skuFor(product: ProductSeed): string {
	return `DEMO-${product.code}`;
}

function tokenFor(value: string): string {
	return value.toUpperCase().replace(/[^A-Z0-9]+/g, '');
}

function assertUniqueKeys() {
	const skus = new Set<string>();
	const slugs = new Set<string>();
	for (const product of PRODUCTS) {
		const sku = skuFor(product);
		if (skus.has(sku) || slugs.has(product.slug)) {
			throw new Error(`Duplicate demo product key: ${sku} / ${product.slug}`);
		}
		skus.add(sku);
		slugs.add(product.slug);
	}
}

/** Warns (does not fail) for product and banner images missing from static/images/. */
function checkImages(): { products: number; banners: number } {
	const missing = { products: 0, banners: 0 };
	const productFiles = new Set(PRODUCTS.map((product) => product.image));
	for (const file of productFiles) {
		if (!existsSync(join(IMAGE_DIR, file))) {
			missing.products++;
			console.warn(`Warning: missing static/images/products/${file} (seeded anyway)`);
		}
	}
	const bannerFiles = new Set(
		BANNERS.flatMap((banner) => [banner.image, banner.mobileImage].filter(Boolean) as string[])
	);
	for (const file of bannerFiles) {
		if (!existsSync(join(BANNER_IMAGE_DIR, file))) {
			missing.banners++;
			console.warn(`Warning: missing static/images/banners/${file} (seeded anyway)`);
		}
	}
	return missing;
}

async function upsertBy(table: any, key: string, value: unknown, data: Record<string, unknown>) {
	const [existing] = await db.select().from(table).where(eq(table[key], value)).limit(1);
	if (existing) {
		await db
			.update(table)
			.set({ ...data, updatedAt: now })
			.where(eq(table.id, existing.id));
		return existing.id as string;
	}
	const rowId = id();
	await db.insert(table).values({ id: rowId, ...data, createdAt: now, updatedAt: now });
	return rowId;
}

/** Upserts by fixed id: several banners share a key, so key-based upsert is not usable. */
async function upsertBanner(banner: BannerSeed) {
	const data = {
		key: banner.key,
		title: banner.title,
		subtitle: banner.subtitle,
		imageUrl: BANNER_URL_PREFIX + banner.image,
		mobileImageUrl: banner.mobileImage ? BANNER_URL_PREFIX + banner.mobileImage : null,
		ctaLabel: banner.ctaLabel,
		ctaUrl: banner.ctaUrl,
		position: banner.position,
		active: true,
		startsAt: null,
		endsAt: null
	};
	const [existing] = await db
		.select({ id: s.banners.id })
		.from(s.banners)
		.where(eq(s.banners.id, banner.id))
		.limit(1);
	if (existing) {
		await db
			.update(s.banners)
			.set({ ...data, updatedAt: now })
			.where(eq(s.banners.id, banner.id));
		return;
	}
	await db.insert(s.banners).values({ id: banner.id, ...data, createdAt: now, updatedAt: now });
}

/**
 * Deactivates legacy banners (from scripts/seed.ts) whose local `/...` image is
 * not under static/. Never deletes rows, skips demo banners and absolute URLs.
 */
async function deactivateBrokenLegacyBanners(): Promise<number> {
	const rows = await db
		.select({ id: s.banners.id, imageUrl: s.banners.imageUrl, active: s.banners.active })
		.from(s.banners);
	let deactivated = 0;
	for (const row of rows) {
		if (!row.active) continue;
		if (String(row.id).startsWith(DEMO_BANNER_ID_PREFIX)) continue;
		const imageUrl = String(row.imageUrl ?? '');
		if (!imageUrl.startsWith('/') || imageUrl.startsWith('//')) continue;
		if (existsSync(join(STATIC_DIR, imageUrl))) continue;

		await db
			.update(s.banners)
			.set({ active: false, updatedAt: now })
			.where(eq(s.banners.id, row.id));
		deactivated++;
	}
	return deactivated;
}

async function ensureOption(productId: string, name: string, position: number) {
	const [existing] = await db
		.select({ id: s.productOptions.id })
		.from(s.productOptions)
		.where(and(eq(s.productOptions.productId, productId), eq(s.productOptions.name, name)))
		.limit(1);
	if (existing) return existing.id as string;

	const optionId = id();
	await db.insert(s.productOptions).values({
		id: optionId,
		productId,
		name,
		position,
		createdAt: now,
		updatedAt: now
	});
	return optionId;
}

async function ensureOptionValue(
	optionId: string,
	value: string,
	position: number,
	colorHex?: string
) {
	const [existing] = await db
		.select({ id: s.productOptionValues.id })
		.from(s.productOptionValues)
		.where(
			and(eq(s.productOptionValues.optionId, optionId), eq(s.productOptionValues.value, value))
		)
		.limit(1);
	if (existing) return existing.id as string;

	const optionValueId = id();
	await db.insert(s.productOptionValues).values({
		id: optionValueId,
		optionId,
		value,
		colorHex: colorHex ?? null,
		position,
		createdAt: now,
		updatedAt: now
	});
	return optionValueId;
}

async function replaceProductImage(productId: string, url: string, alt: string) {
	await db.delete(s.productImages).where(eq(s.productImages.productId, productId));
	await db.insert(s.productImages).values({
		id: id(),
		productId,
		url,
		path: null,
		alt,
		position: 0,
		createdAt: now,
		updatedAt: now
	});
}

async function main() {
	console.log(`Seeding demo catalog into ${provider}…`);
	assertUniqueKeys();
	const missingImages = checkImages();

	const brandIds: Record<string, string> = {};
	for (const brand of BRANDS) {
		brandIds[brand.slug] = await upsertBy(s.brands, 'slug', brand.slug, {
			name: brand.name,
			slug: brand.slug,
			logoUrl: null,
			description: brand.description,
			status: 'active'
		});
	}

	// Category image = the image of its first product in the list.
	const categoryIds: Record<string, string> = {};
	for (const [position, category] of CATEGORIES.entries()) {
		const firstProduct = PRODUCTS.find((product) => product.category === category.slug);
		categoryIds[category.slug] = await upsertBy(s.categories, 'slug', category.slug, {
			name: category.name,
			slug: category.slug,
			parentId: null,
			description: category.description,
			imageUrl: firstProduct ? IMAGE_URL_PREFIX + firstProduct.image : null,
			position,
			status: 'active'
		});
	}

	let variantCount = 0;
	let optionValueCount = 0;

	for (const product of PRODUCTS) {
		const sku = skuFor(product);
		const isDeal = product.isDeal ?? false;
		const productId = await upsertBy(s.products, 'slug', product.slug, {
			sku,
			name: product.name,
			slug: product.slug,
			description: product.description,
			shortDescription: product.shortDescription,
			brandId: brandIds[product.brand],
			categoryId: categoryIds[product.category],
			status: 'active',
			price: product.price,
			compareAtPrice: product.compareAtPrice ?? null,
			currency: 'IDR',
			ratingAvg: Math.round(product.rating * 100),
			ratingCount: product.ratingCount,
			soldCount: product.soldCount,
			isFeatured: product.isFeatured ?? false,
			isNewArrival: product.isNewArrival ?? false,
			isDeal,
			dealEndsAt: isDeal ? daysFromNow(product.dealEndsInDays ?? 7) : null,
			specsJson: product.specs,
			shippingInfo: 'Ships in 2–4 business days.',
			returnPolicy: '30-day returns.'
		});

		await replaceProductImage(productId, IMAGE_URL_PREFIX + product.image, product.name);

		if (product.options) {
			const { name: optionName, values } = product.options;
			const optionId = await ensureOption(productId, optionName, 0);
			for (const [position, [value, stock, colorHex]] of values.entries()) {
				await ensureOptionValue(optionId, value, position, colorHex);
				optionValueCount++;

				const variantSku = `${sku}-${tokenFor(value)}`;
				await upsertBy(s.productVariants, 'sku', variantSku, {
					productId,
					sku: variantSku,
					name: value,
					price: product.price,
					compareAtPrice: product.compareAtPrice ?? null,
					stock,
					status: 'active',
					optionValuesJson: { [optionName]: value }
				});
				variantCount++;
			}
		} else {
			await upsertBy(s.productVariants, 'sku', `${sku}-STD`, {
				productId,
				sku: `${sku}-STD`,
				name: 'Standard',
				price: product.price,
				compareAtPrice: product.compareAtPrice ?? null,
				stock: product.stock ?? 0,
				status: 'active',
				optionValuesJson: null
			});
			variantCount++;
		}
	}

	for (const banner of BANNERS) {
		await upsertBanner(banner);
	}
	const legacyDeactivated = await deactivateBrokenLegacyBanners();

	console.log('Demo seed complete.');
	console.log(`  brands:         ${BRANDS.length}`);
	console.log(`  categories:     ${CATEGORIES.length}`);
	console.log(`  products:       ${PRODUCTS.length}`);
	console.log(`  product images: ${PRODUCTS.length}`);
	console.log(`  option values:  ${optionValueCount}`);
	console.log(`  variants:       ${variantCount}`);
	console.log(`  banners:        ${BANNERS.length}`);
	console.log(`  legacy banners deactivated (missing image): ${legacyDeactivated}`);
	console.log(
		`  missing images: ${missingImages.products} product, ${missingImages.banners} banner`
	);
}

async function closeDb() {
	const client = db.$client;
	if (provider === 'postgres') {
		await client.end();
	} else {
		client.close();
	}
}

try {
	await main();
} finally {
	await closeDb();
}
