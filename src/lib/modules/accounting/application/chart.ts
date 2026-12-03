/**
 * Default chart of accounts. Ported from the Python app's AKUN_DEFAULT (Indonesian names kept),
 * plus the e-commerce accounts 1112, 4160 and 4210. Seeded idempotently; every code here is
 * referenced directly by the posting rules, so system accounts cannot be deleted or retyped.
 */

import type { AccountSubtype, AccountType, NormalBalance } from '../domain/accounting.ts';

export interface DefaultAccount {
	readonly accountCode: string;
	readonly name: string;
	readonly type: AccountType;
	readonly subtype: AccountSubtype;
	readonly normalBalance: NormalBalance;
	readonly isCash: boolean;
}

export const DEFAULT_ACCOUNTS: readonly DefaultAccount[] = [
	{
		accountCode: '1100',
		name: 'Kas',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: true
	},
	{
		accountCode: '1110',
		name: 'Bank',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: true
	},
	{
		accountCode: '1112',
		name: 'Saldo Payment Gateway',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: true
	},
	{
		accountCode: '1120',
		name: 'Piutang Usaha',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1130',
		name: 'Persediaan Barang',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1140',
		name: 'Biaya Dibayar Dimuka',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1150',
		name: 'Cadangan Kerugian Piutang',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '1160',
		name: 'Piutang Karyawan',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1180',
		name: 'PPN Masukan (Dapat Dikreditkan)',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1181',
		name: 'PPh 23 Dibayar Dimuka',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1182',
		name: 'Angsuran PPh Pasal 25',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1183',
		name: 'PPh 22 Dibayar Dimuka',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1195',
		name: 'PPh 21 Dibayar Dimuka',
		type: 'asset',
		subtype: 'current_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1200',
		name: 'Peralatan',
		type: 'asset',
		subtype: 'fixed_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1210',
		name: 'Kendaraan',
		type: 'asset',
		subtype: 'fixed_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1220',
		name: 'Gedung & Bangunan',
		type: 'asset',
		subtype: 'fixed_asset',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '1290',
		name: 'Akumulasi Penyusutan',
		type: 'asset',
		subtype: 'fixed_asset',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2100',
		name: 'Hutang Usaha',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2110',
		name: 'Hutang Pajak',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2111',
		name: 'Hutang PPN',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2112',
		name: 'Hutang PPh Pasal 23',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2117',
		name: 'Hutang PPh Pasal 4 ayat (2)',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2118',
		name: 'Hutang PPh Pasal 22',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2119',
		name: 'Hutang PPh Pasal 26',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2121',
		name: 'Hutang PPh Pasal 15',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2122',
		name: 'Hutang PPh Final UMKM',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2123',
		name: 'Hutang PPh 21 Bukan Pegawai',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2120',
		name: 'Hutang Gaji',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2130',
		name: 'Pendapatan Diterima Dimuka',
		type: 'liability',
		subtype: 'current_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '2200',
		name: 'Hutang Bank',
		type: 'liability',
		subtype: 'long_term_liability',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '3100',
		name: 'Modal Pemilik',
		type: 'equity',
		subtype: 'equity',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '3200',
		name: 'Laba Ditahan',
		type: 'equity',
		subtype: 'equity',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '3300',
		name: 'Prive / Penarikan Owner',
		type: 'equity',
		subtype: 'equity',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '4100',
		name: 'Pendapatan Penjualan',
		type: 'revenue',
		subtype: 'operating_revenue',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '4150',
		name: 'Retur Penjualan',
		type: 'revenue',
		subtype: 'operating_revenue',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '4160',
		name: 'Potongan Penjualan (Diskon/Kupon)',
		type: 'revenue',
		subtype: 'operating_revenue',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '4200',
		name: 'Pendapatan Jasa',
		type: 'revenue',
		subtype: 'operating_revenue',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '4210',
		name: 'Pendapatan Ongkos Kirim',
		type: 'revenue',
		subtype: 'operating_revenue',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '4300',
		name: 'Pendapatan Lain-lain',
		type: 'revenue',
		subtype: 'other_revenue',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '5100',
		name: 'Harga Pokok Penjualan',
		type: 'expense',
		subtype: 'cogs',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '5150',
		name: 'Retur Pembelian',
		type: 'expense',
		subtype: 'cogs',
		normalBalance: 'credit',
		isCash: false
	},
	{
		accountCode: '5190',
		name: 'Koreksi Persediaan',
		type: 'expense',
		subtype: 'cogs',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6100',
		name: 'Beban Gaji',
		type: 'expense',
		subtype: 'operating_expense',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6110',
		name: 'Beban Sewa',
		type: 'expense',
		subtype: 'operating_expense',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6120',
		name: 'Beban Listrik & Air',
		type: 'expense',
		subtype: 'operating_expense',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6130',
		name: 'Beban Penyusutan',
		type: 'expense',
		subtype: 'depreciation',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6140',
		name: 'Beban Pemasaran',
		type: 'expense',
		subtype: 'operating_expense',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6150',
		name: 'Beban Administrasi',
		type: 'expense',
		subtype: 'operating_expense',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6160',
		name: 'Beban Bunga',
		type: 'expense',
		subtype: 'interest',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6170',
		name: 'Beban Pajak',
		type: 'expense',
		subtype: 'tax',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6171',
		name: 'Beban PPh Final',
		type: 'expense',
		subtype: 'tax',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6180',
		name: 'Beban Lainnya',
		type: 'expense',
		subtype: 'operating_expense',
		normalBalance: 'debit',
		isCash: false
	},
	{
		accountCode: '6190',
		name: 'Beban Kerugian Piutang',
		type: 'expense',
		subtype: 'operating_expense',
		normalBalance: 'debit',
		isCash: false
	}
];
