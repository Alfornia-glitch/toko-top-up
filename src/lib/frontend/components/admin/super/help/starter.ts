/**
 * Starter help content for "Import starter content" in the superadmin editor. Copied from the
 * former `storefront_help_*`, `storefront_shipping_*` and `storefront_pp_*` messages. Admin-only:
 * the storefront never imports this file. The shipping-cost FAQ is left out on purpose (the
 * superadmin writes it).
 */
import type { HelpContent } from '#shared/help.ts';

const PLACEHOLDER_ID_SHIPPING = '00000000-0000-4000-8000-000000000001';
const PLACEHOLDER_ID_PROTECTION = '00000000-0000-4000-8000-000000000002';

const HELP_STARTER_CONTENT: HelpContent = {
	home: {
		hero: {
			badge: { id: 'Dukungan', en: 'Support' },
			title: { id: 'Ada yang bisa kami bantu?', en: 'How can we help?' },
			subtitle: {
				id: 'Temukan jawaban tentang pesanan, pengiriman, pengembalian, dan akun Anda.',
				en: 'Find answers about orders, shipping, returns and your account.'
			},
			searchPlaceholder: { id: 'Cari topik bantuan...', en: 'Search help topics...' }
		},
		topics: [
			{
				id: 'shipping',
				icon: 'truck',
				title: { id: 'Pengiriman & pengantaran', en: 'Shipping & delivery' },
				description: {
					id: 'Estimasi waktu pengantaran, biaya kirim, dan pilihan kurir untuk setiap pesanan.',
					en: 'Delivery windows, shipping costs and carrier options for every order.'
				},
				href: '/help/shipping'
			},
			{
				id: 'protection',
				icon: 'shield-check',
				title: { id: 'Perlindungan pembelian', en: 'Purchase protection' },
				description: {
					id: 'Cara toko kami menjaga pembayaran dan pembelian Anda tetap aman dari checkout hingga diterima.',
					en: 'How our store keeps your payments and purchases safe from checkout to delivery.'
				},
				href: '/help/purchase-protection'
			},
			{
				id: 'returns',
				icon: 'rotate-ccw',
				title: { id: 'Pengembalian & pengembalian dana', en: 'Returns & refunds' },
				description: {
					id: 'Ajukan pengembalian, cek kelayakan, dan pantau status pengembalian dana Anda.',
					en: 'Start a return, check eligibility and follow the status of your refund.'
				},
				href: '/account/returns-refunds'
			},
			{
				id: 'tracking',
				icon: 'map-pin',
				title: { id: 'Lacak pesanan Anda', en: 'Track your order' },
				description: {
					id: 'Pantau paket Anda secara langsung dan lihat pembaruan pengiriman.',
					en: 'Follow your package in real time and view delivery updates.'
				},
				href: '/account/order-tracking'
			},
			{
				id: 'billing',
				icon: 'credit-card',
				title: { id: 'Pembayaran & tagihan', en: 'Payment & billing' },
				description: {
					id: 'Kelola metode pembayaran, data tagihan, dan faktur pesanan.',
					en: 'Manage payment methods, billing details and order invoices.'
				},
				href: '/account/payment'
			},
			{
				id: 'contact',
				icon: 'life-buoy',
				title: { id: 'Hubungi dukungan', en: 'Contact support' },
				description: {
					id: 'Buka tiket dukungan dan chat dengan tim layanan pelanggan kami.',
					en: 'Open a support ticket and chat with our customer care team.'
				},
				href: '/account/support-tickets'
			}
		],
		faqCategories: [
			{ id: 'delivery', label: { id: 'Pengiriman', en: 'Delivery' } },
			{ id: 'returns', label: { id: 'Pengembalian', en: 'Returns' } },
			{ id: 'payments', label: { id: 'Pembayaran', en: 'Payments' } },
			{ id: 'support', label: { id: 'Dukungan', en: 'Support' } }
		],
		faqs: [
			{
				id: 'delivery-time',
				categoryId: 'delivery',
				question: {
					id: 'Berapa lama pengiriman?',
					en: 'How long does delivery take?'
				},
				answer: {
					id: 'Pesanan standar tiba dalam 3–5 hari kerja. Pengiriman ekspres tersedia saat checkout untuk tiba dalam 1–2 hari kerja.',
					en: 'Standard orders arrive in 3–5 business days. Express delivery is available at checkout for 1–2 business day arrival.'
				}
			},
			{
				id: 'tracking',
				categoryId: 'delivery',
				question: { id: 'Bisakah saya melacak pesanan?', en: 'Can I track my order?' },
				answer: {
					id: 'Bisa. Setelah pesanan dikirim, Anda akan menerima tautan pelacakan melalui email dan dapat memantau progresnya kapan saja di halaman lacak pesanan.',
					en: 'Yes. Once your order ships you will receive a tracking link by email, and you can follow its progress anytime on the order tracking page.'
				}
			},
			{
				id: 'returns',
				categoryId: 'returns',
				question: {
					id: 'Apa kebijakan pengembalian Anda?',
					en: 'What is your return policy?'
				},
				answer: {
					id: 'Sebagian besar barang dapat dikembalikan dalam 30 hari setelah diterima untuk pengembalian dana. Barang harus belum dipakai dan dalam kemasan asli.',
					en: 'You can return most items within 30 days of delivery for a refund. Items must be unused and in their original packaging.'
				}
			},
			{
				id: 'refunds',
				categoryId: 'returns',
				question: {
					id: 'Berapa lama pengembalian dana diproses?',
					en: 'How long do refunds take?'
				},
				answer: {
					id: 'Pengembalian dana dikirim ke metode pembayaran asli dalam 5–7 hari kerja setelah kami menerima dan memeriksa barang Anda.',
					en: 'Refunds are issued to your original payment method within 5–7 business days after we receive and inspect your return.'
				}
			},
			{
				id: 'secure-checkout',
				categoryId: 'payments',
				question: { id: 'Apakah checkout aman?', en: 'Is checkout secure?' },
				answer: {
					id: 'Ya. Pembayaran diproses melalui koneksi terenkripsi oleh penyedia yang patuh PCI, dan kami tidak pernah menyimpan detail kartu lengkap Anda.',
					en: 'Yes. Payments are processed over an encrypted connection by PCI-compliant providers, and we never store your full card details.'
				}
			},
			{
				id: 'support-response',
				categoryId: 'support',
				question: {
					id: 'Seberapa cepat dukungan merespons?',
					en: 'How fast does support respond?'
				},
				answer: {
					id: 'Kami membalas sebagian besar permintaan dalam satu hari kerja, Senin sampai Jumat. Pesanan ekspres dan barang rusak diprioritaskan.',
					en: 'We reply to most requests within one business day, Monday through Friday. Express delivery orders and damaged items are prioritised.'
				}
			}
		],
		contact: {
			title: { id: 'Masih butuh bantuan?', en: 'Still need help?' },
			body: {
				id: 'Tim dukungan kami siap membantu dengan pertanyaan seputar pesanan, pengiriman, dan akun.',
				en: 'Our support team is ready to help with orders, delivery and account questions.'
			},
			showWhatsapp: false,
			showEmail: true,
			showPhone: false,
			primaryCta: {
				label: { id: 'Hubungi dukungan', en: 'Contact support' },
				href: '/account/support-tickets'
			},
			secondaryCta: {
				label: { id: 'Lacak pesanan', en: 'Track an order' },
				href: '/account/order-tracking'
			}
		},
		emptyState: {
			id: 'Belum ada bantuan yang tersedia. Silakan hubungi tim dukungan kami.',
			en: 'No help content is available yet. Please contact our support team.'
		}
	},
	articles: [
		{
			id: PLACEHOLDER_ID_SHIPPING,
			slug: 'shipping',
			published: true,
			icon: 'truck',
			title: { id: 'Pengiriman & pengantaran', en: 'Shipping & delivery' },
			summary: {
				id: 'Semua yang perlu Anda ketahui tentang waktu pengiriman, pelacakan paket, dan biaya kirim. Pilih metode yang sesuai dengan jadwal Anda saat checkout, lalu pantau pesanan Anda dari gudang kami hingga sampai di depan pintu.',
				en: 'Everything you need to know about delivery times, tracking your parcel and shipping costs. Choose the method that fits your schedule at checkout, then follow your order from our warehouse to your door.'
			},
			coverImage: null,
			seoTitle: null,
			seoDescription: null,
			blocks: [
				{
					type: 'heading',
					text: { id: 'Opsi pengiriman', en: 'Delivery options' }
				},
				{
					type: 'paragraph',
					text: {
						id: 'Metode dan estimasi waktu pengiriman yang tersedia. Biaya dihitung saat checkout sesuai tujuan Anda.',
						en: 'Available methods and estimated delivery windows. Costs are calculated at checkout based on your destination.'
					}
				},
				{ type: 'shippingRates' },
				{
					type: 'heading',
					text: { id: 'FAQ pengiriman', en: 'Shipping FAQ' }
				},
				{
					type: 'paragraph',
					text: {
						id: 'Jawaban untuk pertanyaan yang paling sering diterima tim dukungan kami.',
						en: 'Answers to the questions our support team hears most often.'
					}
				},
				{
					type: 'faq',
					items: [
						{
							question: {
								id: 'Berapa lama pesanan diproses?',
								en: 'How long does order processing take?'
							},
							answer: {
								id: 'Pesanan dikemas dalam 1–2 hari kerja setelah pembayaran diterima. Pesanan yang dibuat sebelum pukul 14.00 waktu setempat biasanya dikirim di hari yang sama, sedangkan pesanan di akhir pekan atau hari libur nasional dikirim pada hari kerja berikutnya.',
								en: 'Orders are picked and packed within 1–2 business days after payment clears. Orders placed before 2 PM local time usually ship the same day, while orders placed on weekends or public holidays ship on the next business day.'
							}
						},
						{
							question: {
								id: 'Bisakah saya meningkatkan ke pengiriman ekspres?',
								en: 'Can I upgrade to express delivery?'
							},
							answer: {
								id: 'Bisa. Opsi ekspres muncul di halaman checkout jika tersedia untuk alamat Anda. Pesanan ekspres diprioritaskan dan umumnya tiba dalam 1–2 hari kerja, dengan perkiraan waktu dan harga yang ditampilkan sebelum Anda mengonfirmasi pembayaran.',
								en: 'Yes. Express options appear at checkout whenever they are available for your address. Express orders are prioritised and typically arrive in 1–2 business days, with the exact estimate and price shown before you confirm payment.'
							}
						},
						{
							question: {
								id: 'Apakah Anda mengirim ke luar negeri?',
								en: 'Do you ship internationally?'
							},
							answer: {
								id: 'Kami mengirim ke sebagian besar negara di dunia. Waktu pengiriman internasional bervariasi menurut tujuan dan proses bea cukai. Bea masuk, pajak, dan biaya jasa kepabeanan menjadi tanggung jawab penerima dan tidak termasuk dalam ongkos kirim saat checkout.',
								en: 'We ship to most countries worldwide. International delivery times vary by destination and customs clearance. Import duties, taxes and brokerage fees are the responsibility of the recipient and are not included in the shipping cost at checkout.'
							}
						},
						{
							question: {
								id: 'Paket saya terlambat. Apa yang harus saya lakukan?',
								en: 'My package is late. What should I do?'
							},
							answer: {
								id: 'Jika status pelacakan tidak diperbarui selama 48 jam, atau pesanan melewati estimasi waktu tiba, hubungi tim dukungan kami dengan menyertakan nomor pesanan Anda. Kami akan membuka penelusuran ke kurir dan terus memberi kabar hingga paket ditemukan atau barang pengganti dikirim.',
								en: 'If tracking has not updated for 48 hours, or your order is past its estimated delivery window, contact our support team with your order number. We will open a carrier investigation and keep you updated until the parcel is found or a replacement is issued.'
							}
						},
						{
							question: {
								id: 'Bisakah saya mengubah alamat pengiriman setelah memesan?',
								en: 'Can I change my shipping address after ordering?'
							},
							answer: {
								id: 'Alamat dapat diubah selama pesanan belum dikemas. Hubungi dukungan secepatnya dengan nomor pesanan dan alamat yang benar. Setelah paket dalam perjalanan, kurir mungkin mengizinkan pengalihan alamat dengan biaya tambahan.',
								en: 'Address changes are possible before the order is packed. Contact support as soon as possible with your order number and the corrected address. Once a parcel is in transit, the carrier may allow a redirect for an additional fee.'
							}
						},
						{
							question: {
								id: 'Bagaimana cara melacak pesanan saya?',
								en: 'How do I track my order?'
							},
							answer: {
								id: 'Tautan pelacakan dikirim melalui email begitu paket diserahkan ke kurir. Anda juga dapat membuka Lacak Pesanan di akun Anda untuk melihat status terkini, nama kurir, dan perkiraan tanggal tiba.',
								en: 'A tracking link is emailed as soon as your parcel is handed to the carrier. You can also open Order Tracking in your account to see live status updates, the carrier name and the expected delivery date.'
							}
						},
						{
							question: {
								id: 'Bagaimana jika paket saya tiba dalam keadaan rusak?',
								en: 'What if my package arrives damaged?'
							},
							answer: {
								id: 'Silakan foto kemasan dan barang yang rusak, lalu hubungi dukungan dalam 7 hari setelah barang diterima. Kami akan mengatur barang pengganti atau pengembalian dana setelah klaim ke kurir ditinjau, dan Anda mungkin diminta menyimpan kemasan asli untuk pemeriksaan.',
								en: 'Please photograph the packaging and the damaged item, then contact support within 7 days of delivery. We will arrange a replacement or refund once the carrier claim is reviewed, and we may ask you to keep the original packaging for inspection.'
							}
						}
					]
				},
				{
					type: 'cta',
					title: { id: 'Butuh bantuan lebih lanjut?', en: 'Need more help?' },
					body: {
						id: 'Jelajahi pusat bantuan kami atau hubungi tim dukungan untuk pertanyaan seputar pesanan Anda.',
						en: 'Browse the rest of our help centre or contact our support team for order-specific questions.'
					},
					primary: {
						label: { id: 'Hubungi dukungan', en: 'Contact support' },
						href: '/account/support-tickets'
					},
					secondary: {
						label: { id: 'Kembali ke bantuan', en: 'Back to help' },
						href: '/help'
					}
				}
			]
		},
		{
			id: PLACEHOLDER_ID_PROTECTION,
			slug: 'purchase-protection',
			published: true,
			icon: 'shield-check',
			title: { id: 'Perlindungan pembelian', en: 'Purchase protection' },
			summary: {
				id: 'Belanja dengan tenang. Setiap pesanan yang memenuhi syarat dilindungi dari checkout hingga diterima dan bahkan setelahnya.',
				en: 'Shop with confidence. Every eligible order is covered from checkout to delivery and beyond.'
			},
			coverImage: null,
			seoTitle: null,
			seoDescription: null,
			blocks: [
				{
					type: 'heading',
					text: { id: 'Yang termasuk dalam perlindungan Anda', en: 'What your protection includes' }
				},
				{
					type: 'cards',
					items: [
						{
							icon: 'shield-check',
							title: { id: 'Pembayaran aman', en: 'Secure payments' },
							body: {
								id: 'Detail kartu dan token pembayaran dienkripsi dari ujung ke ujung, dengan pemantauan penipuan otomatis pada setiap checkout.',
								en: 'Card details and payment tokens are encrypted end to end, with automated fraud monitoring on every checkout.'
							}
						},
						{
							icon: 'truck',
							title: { id: 'Jaminan pengiriman', en: 'Delivery guarantee' },
							body: {
								id: 'Jika pesanan yang memenuhi syarat tidak pernah tiba, kami kembalikan dana penuh atau kirim pengganti tanpa biaya tambahan.',
								en: 'If an eligible order never arrives, we refund the full amount or send a replacement at no extra cost.'
							}
						},
						{
							icon: 'info',
							title: { id: 'Barang tidak sesuai deskripsi', en: 'Item not as described' },
							body: {
								id: 'Ditanggung jika barang yang Anda terima berbeda secara signifikan dari deskripsi, foto, atau spesifikasi produk.',
								en: 'Covered when the item you receive differs materially from the listing description, photos, or specifications.'
							}
						},
						{
							icon: 'package',
							title: { id: 'Kerusakan saat pengiriman', en: 'Damage in transit' },
							body: {
								id: 'Laporkan kerusakan dalam 48 jam setelah barang diterima, lengkap dengan foto kemasan dan barangnya, agar kami dapat menyelesaikannya.',
								en: 'Report damage within 48 hours of delivery with photos of the packaging and the item so we can make it right.'
							}
						},
						{
							icon: 'rotate-ccw',
							title: { id: 'Pengembalian 30 hari', en: '30-day returns' },
							body: {
								id: 'Barang yang belum dipakai dan dalam kondisi asli dapat dikembalikan dalam 30 hari setelah diterima untuk pengembalian dana atau kredit.',
								en: 'Unused items in their original condition can be returned within 30 days of delivery for a refund or credit.'
							}
						},
						{
							icon: 'life-buoy',
							title: { id: 'Dukungan khusus', en: 'Dedicated support' },
							body: {
								id: 'Tim kami meninjau setiap klaim secara langsung dan terus membantu Anda hingga kasus terselesaikan dengan adil.',
								en: 'Real people review every claim and work with you until the case reaches a fair resolution.'
							}
						}
					]
				},
				{
					type: 'heading',
					text: { id: 'Detail perlindungan', en: 'Coverage details' }
				},
				{
					type: 'heading',
					text: { id: 'Yang ditanggung', en: "What's covered" }
				},
				{
					type: 'list',
					style: 'check',
					items: [
						{
							id: 'Pesanan tiba dalam keadaan rusak, hilang, atau tidak pernah sampai',
							en: 'An order arrives damaged, is lost, or never shows up'
						},
						{
							id: 'Barang berbeda secara signifikan dari deskripsi produk',
							en: 'The item materially differs from the listing'
						},
						{
							id: 'Penjual gagal mengirim dalam batas waktu yang dijanjikan',
							en: 'The seller fails to ship within the promised window'
						},
						{
							id: 'Tagihan kartu yang tidak sah atau penipuan',
							en: 'Unauthorized or fraudulent card charges'
						},
						{
							id: 'Barang belum dipakai yang memenuhi syarat dikembalikan dalam 30 hari',
							en: 'Eligible unused items returned within 30 days'
						}
					]
				},
				{
					type: 'heading',
					text: { id: 'Yang tidak ditanggung', en: "What's not covered" }
				},
				{
					type: 'list',
					style: 'cross',
					items: [
						{
							id: 'Keausan wajar akibat pemakaian sehari-hari',
							en: 'Normal wear and tear from everyday use'
						},
						{
							id: 'Penyalahgunaan, kecelakaan, atau pemasangan yang tidak tepat',
							en: 'Misuse, accidents, or improper installation'
						},
						{
							id: 'Perbaikan atau modifikasi tanpa izin',
							en: 'Unauthorized repairs or modifications'
						},
						{
							id: 'Barang yang dilaporkan di luar batas waktu klaim',
							en: 'Items reported outside the claim window'
						},
						{
							id: 'Barang digital, kartu hadiah, dan konten yang dapat diunduh',
							en: 'Digital goods, gift cards, and downloadable content'
						}
					]
				},
				{
					type: 'heading',
					text: { id: 'Cara mengajukan klaim', en: 'How to file a claim' }
				},
				{
					type: 'steps',
					items: [
						{
							title: { id: 'Buka tiket dukungan', en: 'Open a support ticket' },
							description: {
								id: 'Mulai klaim dari akun Anda dan pilih pesanan yang perlu dibantu.',
								en: 'Start a claim from your account and select the order you need help with.'
							}
						},
						{
							title: {
								id: 'Sertakan nomor pesanan dan foto',
								en: 'Include your order number and photos'
							},
							description: {
								id: 'Lampirkan nomor pesanan serta foto yang jelas dari barang, kemasan, dan kerusakan (jika ada).',
								en: 'Attach the order number plus clear photos of the item, packaging, and any damage.'
							}
						},
						{
							title: {
								id: 'Dukungan meninjau dalam 2 hari kerja',
								en: 'Support reviews within 2 business days'
							},
							description: {
								id: 'Spesialis dukungan memeriksa bukti dan memberi tahu Anda langkah selanjutnya.',
								en: 'A support specialist checks the evidence and keeps you updated on the next steps.'
							}
						},
						{
							title: { id: 'Pilih penyelesaian Anda', en: 'Choose your resolution' },
							description: {
								id: 'Setelah disetujui, pilih pengembalian dana, barang pengganti, atau kredit toko, sesuai yang paling cocok untuk Anda.',
								en: 'Once approved, pick a refund, a replacement, or store credit — whichever works best for you.'
							}
						}
					]
				},
				{
					type: 'cta',
					title: { id: 'Perlu mengajukan klaim?', en: 'Need to file a claim?' },
					body: {
						id: 'Tim dukungan kami dapat membantu Anda memulai klaim, memantau progresnya, dan menemukan penyelesaian yang tepat untuk pesanan Anda.',
						en: 'Our support team can help you start a claim, track its progress, and find the right resolution for your order.'
					},
					primary: {
						label: { id: 'Hubungi dukungan', en: 'Contact support' },
						href: '/account/support-tickets'
					},
					secondary: {
						label: { id: 'Lihat pesanan Anda', en: 'View your orders' },
						href: '/account/orders'
					}
				}
			]
		}
	]
};

/** A fresh copy of the starter content with new article ids (`newId()` style, see 3.5). */
export function starterHelp(): HelpContent {
	const copy = JSON.parse(JSON.stringify(HELP_STARTER_CONTENT)) as HelpContent;
	for (const article of copy.articles) article.id = crypto.randomUUID();
	return copy;
}

export const HELP_STARTER: HelpContent = HELP_STARTER_CONTENT;
