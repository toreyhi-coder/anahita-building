
import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
	return [
		{ title: "داشبورد | سامانه مدیریت ساختمان آناهیتا" },
		{ name: "description", content: "سامانه مدیریت ساختمان آناهیتا" },
	];
}

const units = [
	{ number: 1, charge: 1500000, balance: 0, status: "پرداخت تأیید شده" },
	{ number: 2, charge: 1500000, balance: -300000, status: "در انتظار تأیید" },
	{ number: 3, charge: 1500000, balance: 200000, status: "پرداخت تأیید شده" },
	{ number: 4, charge: 1500000, balance: 0, status: "پرداخت نشده" },
	{ number: 5, charge: 1500000, balance: -500000, status: "پرداخت تأیید شده" },
	{ number: 6, charge: 1500000, balance: 150000, status: "پرداخت نشده" },
	{ number: 7, charge: 1500000, balance: 0, status: "در انتظار تأیید" },
	{ number: 8, charge: 1500000, balance: -200000, status: "پرداخت تأیید شده" },
	{ number: 9, charge: 1500000, balance: 100000, status: "پرداخت نشده" },
	{ number: 10, charge: 1500000, balance: 0, status: "پرداخت تأیید شده" },
];

const money = (value: number) =>
	Math.abs(value).toLocaleString("fa-IR");

export default function Home() {
	return (
		<main dir="rtl" className="min-h-screen bg-[#f5f6fc] text-slate-800">
			<aside className="fixed right-0 top-0 hidden h-screen w-64 bg-[#171b3d] p-6 text-white lg:block">
				<div className="mb-10">
					<div className="mb-2 text-2xl font-black">آناهیتا</div>
					<div className="text-xs text-indigo-200">سامانه مدیریت ساختمان</div>
				</div>
				<nav className="space-y-2 text-sm">
					<div className="rounded-xl bg-gradient-to-l from-indigo-600 to-purple-600 p-3 font-bold">▦ داشبورد</div>
					<div className="rounded-xl p-3 text-indigo-100">▤ شارژ و پرداخت‌ها</div>
					<div className="rounded-xl p-3 text-indigo-100">▥ گزارش‌های مالی</div>
					<div className="rounded-xl p-3 text-indigo-100">⚙ نگهداری و تعمیرات</div>
					<div className="rounded-xl p-3 text-indigo-100">☎ دفترچه مخاطبین</div>
					<div className="rounded-xl p-3 text-indigo-100">♙ مدیریت ساکنان</div>
					<div className="rounded-xl p-3 text-indigo-100">⚙ تنظیمات</div>
				</nav>
				<div className="absolute bottom-6 right-6 text-xs text-indigo-300">نسخه نمایشی سامانه</div>
			</aside>

			<section className="p-5 sm:p-8 lg:mr-64">
				<header className="mb-8 flex flex-wrap items-center justify-between gap-4">
					<div>
						<p className="text-sm text-slate-500">چهارشنبه، ۲۶ آذر ۱۴۰۵</p>
						<h1 className="mt-2 text-2xl font-black text-[#20264f]">سلام، خوش آمدید</h1>
						<p className="mt-1 text-sm text-slate-500">نمای کلی وضعیت ساختمان آناهیتا</p>
					</div>
					<div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm">
						<span className="text-slate-500">آخرین ورود: </span>
						<span className="font-bold">اطلاعات نمایشی</span>
					</div>
				</header>

				<div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
					<div className="rounded-2xl bg-gradient-to-br from-[#252c62] to-[#6651bd] p-5 text-white shadow-lg">
						<p className="text-sm text-indigo-100">شارژ ماه جاری هر واحد</p>
						<p className="mt-3 text-2xl font-black">۱٬۵۰۰٬۰۰۰</p>
						<p className="mt-2 text-xs text-indigo-100">ریال ـ مبلغ نمایشی</p>
					</div>
					<div className="rounded-2xl bg-white p-5 shadow-sm">
						<p className="text-sm text-slate-500">واحدهای پرداخت‌شده</p>
						<p className="mt-3 text-3xl font-black text-emerald-600">۵ از ۱۰</p>
						<p className="mt-2 text-xs text-slate-400">تأیید مدیر ساختمان</p>
					</div>
					<div className="rounded-2xl bg-white p-5 shadow-sm">
						<p className="text-sm text-slate-500">در انتظار تأیید</p>
						<p className="mt-3 text-3xl font-black text-amber-500">۲ واحد</p>
						<p className="mt-2 text-xs text-slate-400">نیازمند بررسی مدیر</p>
					</div>
					<div className="rounded-2xl bg-white p-5 shadow-sm">
						<p className="text-sm text-slate-500">پرداخت‌نشده</p>
						<p className="mt-3 text-3xl font-black text-rose-500">۳ واحد</p>
						<p className="mt-2 text-xs text-slate-400">تا پایان دوره جاری</p>
					</div>
				</div>

				<div className="mb-7 rounded-2xl bg-white p-5 shadow-sm">
					<div className="mb-5 flex flex-wrap items-center justify-between gap-3">
						<div>
							<h2 className="text-lg font-black text-[#20264f]">وضعیت شارژ و پرداخت واحدها</h2>
							<p className="mt-1 text-xs text-slate-500">گزارش یکپارچه ساختمان ـ اطلاعات نمونه</p>
						</div>
						<select className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm" defaultValue="آذر ۱۴۰۵">
							<option>آذر ۱۴۰۵</option>
							<option>آبان ۱۴۰۵</option>
							<option>مهر ۱۴۰۵</option>
						</select>
					</div>

					<div className="overflow-x-auto">
						<table className="w-full min-w-[850px] text-right text-sm">
							<thead className="bg-slate-50 text-slate-500">
								<tr>
									<th className="rounded-r-lg p-3">واحد</th>
									<th className="p-3">شارژ دوره (ریال)</th>
									<th className="p-3">بدهکار / بستانکار قبلی (ریال)</th>
									<th className="p-3">مبلغ نهایی قابل پرداخت (ریال)</th>
									<th className="rounded-l-lg p-3">وضعیت پرداخت</th>
								</tr>
							</thead>
							<tbody>
								{units.map((unit) => {
									const total = unit.charge + unit.balance;
									return (
										<tr key={unit.number} className="border-b border-slate-100 last:border-0">
											<td className="p-3 font-bold">واحد {unit.number}</td>
											<td className="p-3 tabular-nums">{money(unit.charge)}</td>
											<td className={`p-3 tabular-nums font-bold ${unit.balance < 0 ? "text-emerald-600" : unit.balance > 0 ? "text-rose-600" : "text-slate-400"}`}>
												{unit.balance === 0 ? "—" : `${unit.balance > 0 ? "+" : "−"}${money(unit.balance)}`}
												{unit.balance < 0 ? " بستانکار" : unit.balance > 0 ? " بدهکار" : ""}
											</td>
											<td className="p-3 font-black tabular-nums">{money(total)}</td>
											<td className="p-3">
												<span className={`rounded-full px-3 py-1 text-xs font-bold ${
													unit.status === "پرداخت تأیید شده"
														? "bg-emerald-50 text-emerald-700"
														: unit.status === "در انتظار تأیید"
															? "bg-amber-50 text-amber-700"
															: "bg-rose-50 text-rose-700"
												}`}>
													{unit.status === "پرداخت تأیید شده" ? "✓ " : ""}
													{unit.status}
												</span>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
					<p className="mt-4 text-xs text-slate-400">
						مبالغ بدهکاری به شارژ اضافه و مبالغ بستانکاری از شارژ کسر می‌شوند. ارقام این جدول صرفاً نمایشی هستند.
					</p>
				</div>

				<div className="grid gap-5 xl:grid-cols-2">
					<div className="rounded-2xl bg-white p-5 shadow-sm">
						<h2 className="font-black text-[#20264f]">گزارش هزینه‌های ساختمان</h2>
						<p className="mt-1 text-xs text-slate-500">نمایش نمونه هزینه‌های ماه‌های اخیر</p>
						<div className="mt-7 flex h-40 items-end justify-around gap-3">
							{[45, 70, 55, 85, 60, 95].map((height, index) => (
								<div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
									<div className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-indigo-700 to-purple-400" style={{ height: `${height}%` }} />
									<span className="text-xs text-slate-400">{["تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر"][index]}</span>
								</div>
							))}
						</div>
					</div>
					<div className="rounded-2xl bg-white p-5 shadow-sm">
						<h2 className="font-black text-[#20264f]">یادآوری‌های ساختمان</h2>
						<div className="mt-5 space-y-4">
							<div className="rounded-xl bg-amber-50 p-4">
								<p className="font-bold text-amber-800">سرویس دوره‌ای آسانسور</p>
								<p className="mt-1 text-xs text-amber-700">یادآوری نمونه ـ ماهانه</p>
							</div>
							<div className="rounded-xl bg-indigo-50 p-4">
								<p className="font-bold text-indigo-800">نظافت مشاعات</p>
								<p className="mt-1 text-xs text-indigo-700">یادآوری نمونه ـ هر دو هفته</p>
							</div>
							<div className="rounded-xl bg-emerald-50 p-4">
								<p className="font-bold text-emerald-800">بازبینی تجهیزات ایمنی</p>
								<p className="mt-1 text-xs text-emerald-700">یادآوری نمونه ـ دوره‌ای</p>
							</div>
						</div>
					</div>
				</div>

				<footer className="mt-8 text-center text-xs text-slate-400">
					سامانه مدیریت ساختمان آناهیتا | نسخه نمایشی
				</footer>
			</section>
		</main>
	);
}
