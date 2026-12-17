
import { useEffect, useState } from "react";
import type { Route } from "./+types/home";

type Period = {
	id: number;
	jalali_year: number;
	jalali_month: number;
	title: string;
};

type UnitFinancial = {
	period_id: number;
	period_title: string;
	unit_id: number;
	unit_number: number;
	opening_balance: number;
	charge_amount: number;
	current_debit: number;
	current_credit: number;
	approved_payments: number;
	remaining_balance: number;
	pending_payments: number;
};

type PaymentStatus = "paid" | "pending" | "unpaid" | "empty" | "credit";

export function meta({}: Route.MetaArgs) {
	return [
		{ title: "داشبورد | سامانه مدیریت ساختمان آناهیتا" },
		{ name: "description", content: "سامانه مدیریت ساختمان آناهیتا" },
	];
}

const money = (value: number) =>
	Math.abs(value).toLocaleString("fa-IR");

function getStatus(unit: UnitFinancial): PaymentStatus {
	const hasCharge =
		unit.opening_balance !== 0 ||
		unit.charge_amount > 0 ||
		unit.current_debit > 0 ||
		unit.current_credit > 0 ||
		unit.approved_payments > 0;

	if (unit.pending_payments > 0) return "pending";
	if (unit.remaining_balance < 0) return "credit";
	if (unit.remaining_balance === 0 && hasCharge) return "paid";
	if (unit.remaining_balance > 0) return "unpaid";
	return "empty";
}

const statusInfo: Record<PaymentStatus, { label: string; className: string }> = {
	paid: {
		label: "✓ تسویه‌شده",
		className: "bg-emerald-50 text-emerald-700",
	},
	pending: {
		label: "◷ در انتظار تأیید",
		className: "bg-amber-50 text-amber-700",
	},
	unpaid: {
		label: "● پرداخت‌نشده",
		className: "bg-rose-50 text-rose-700",
	},
	empty: {
		label: "بدون شارژ",
		className: "bg-slate-100 text-slate-500",
	},
	credit: {
		label: "بستانکار",
		className: "bg-blue-50 text-blue-700",
	},
};

export default function Home() {
	const [periods, setPeriods] = useState<Period[]>([]);
	const [selectedPeriod, setSelectedPeriod] = useState("21");
	const [units, setUnits] = useState<UnitFinancial[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		fetch("/api/charge-periods")
			.then((response) => {
				if (!response.ok) throw new Error();
				return response.json();
			})
			.then((data) => {
				if (!data.success) throw new Error();
				setPeriods(data.periods);
				if (!data.periods.some((p: Period) => p.id === 21)) {
					setSelectedPeriod(String(data.periods[0]?.id ?? ""));
				}
			})
			.catch(() => setError("دریافت دوره‌های مالی ناموفق بود."));
	}, []);

	useEffect(() => {
		if (!selectedPeriod) return;

		setLoading(true);
		setError("");

		fetch(`/api/financial-status/${selectedPeriod}`)
			.then((response) => {
				if (!response.ok) throw new Error();
				return response.json();
			})
			.then((data) => {
				if (!data.success) throw new Error();
				setUnits(data.units);
			})
			.catch(() => setError("دریافت اطلاعات مالی واحدها ناموفق بود."))
			.finally(() => setLoading(false));
	}, [selectedPeriod]);

	const paidCount = units.filter(
		(unit) => getStatus(unit) === "paid"
	).length;

	const pendingCount = units.filter(
		(unit) => getStatus(unit) === "pending"
	).length;

	const debtCount = units.filter(
		(unit) => getStatus(unit) === "unpaid"
	).length;

	const totalRemaining = units.reduce(
		(sum, unit) => sum + unit.remaining_balance,
		0
	);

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
				<div className="absolute bottom-6 right-6 text-xs text-indigo-300">سامانه مدیریت ساختمان</div>
			</aside>

			<section className="p-5 sm:p-8 lg:mr-64">
				<header className="mb-8 flex flex-wrap items-center justify-between gap-4">
					<div>
						<p className="text-sm text-slate-500">سال ۱۴۰۵</p>
						<h1 className="mt-2 text-2xl font-black text-[#20264f]">سلام، خوش آمدید</h1>
						<p className="mt-1 text-sm text-slate-500">نمای کلی وضعیت ساختمان آناهیتا</p>
					</div>
					<div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm">
						<span className="text-slate-500">دوره انتخاب‌شده: </span>
						<span className="font-bold">
							{periods.find((p) => String(p.id) === selectedPeriod)?.title ?? "در حال دریافت"}
						</span>
					</div>
				</header>

				<div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
					<div className="rounded-2xl bg-gradient-to-br from-[#252c62] to-[#6651bd] p-5 text-white shadow-lg">
						<p className="text-sm text-indigo-100">مانده کل ساختمان</p>
						<p className="mt-3 text-2xl font-black">{money(totalRemaining)}</p>
						<p className="mt-2 text-xs text-indigo-100">ریال ـ بر اساس اطلاعات ثبت‌شده</p>
					</div>
					<div className="rounded-2xl bg-white p-5 shadow-sm">
						<p className="text-sm text-slate-500">واحدهای تسویه‌شده</p>
						<p className="mt-3 text-3xl font-black text-emerald-600">{paidCount} از ۱۰</p>
						<p className="mt-2 text-xs text-slate-400">پرداخت‌های تسویه‌شده</p>
					</div>
					<div className="rounded-2xl bg-white p-5 shadow-sm">
						<p className="text-sm text-slate-500">واحدهای بدهکار</p>
						<p className="mt-3 text-3xl font-black text-rose-500">{debtCount} واحد</p>
						<p className="mt-2 text-xs text-slate-400">دارای مانده بدهی</p>
					</div>
					<div className="rounded-2xl bg-white p-5 shadow-sm">
						<p className="text-sm text-slate-500">در انتظار تأیید</p>
						<p className="mt-3 text-3xl font-black text-amber-600">{pendingCount} واحد</p>
						<p className="mt-2 text-xs text-slate-400">پرداخت‌های بررسی‌نشده</p>
					</div>
				</div>

				<div className="mb-7 rounded-2xl bg-white p-5 shadow-sm">
					<div className="mb-5 flex flex-wrap items-center justify-between gap-3">
						<div>
							<h2 className="text-lg font-black text-[#20264f]">وضعیت شارژ و پرداخت واحدها</h2>
							<p className="mt-1 text-xs text-slate-500">اطلاعات مستقیم از پایگاه داده ساختمان</p>
						</div>
						<select
							className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
							value={selectedPeriod}
							onChange={(e) => setSelectedPeriod(e.target.value)}
						>
							{periods.map((period) => (
								<option key={period.id} value={period.id}>
									{period.title}
								</option>
							))}
						</select>
					</div>

					{error && (
						<div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
							{error}
						</div>
					)}

					{loading ? (
						<p className="py-8 text-center text-sm text-slate-500">در حال دریافت اطلاعات...</p>
					) : (
						<div className="overflow-x-auto">
							<table className="w-full min-w-[980px] text-right text-sm">
								<thead className="bg-slate-50 text-slate-500">
									<tr>
										<th className="rounded-r-lg p-3">واحد</th>
										<th className="p-3">شارژ دوره (ریال)</th>
										<th className="p-3">مانده قبلی (ریال)</th>
										<th className="p-3">بدهکاری دوره</th>
										<th className="p-3">بستانکاری دوره</th>
										<th className="p-3">پرداخت تأییدشده</th>
										<th className="p-3">مانده نهایی (ریال)</th>
										<th className="rounded-l-lg p-3">وضعیت</th>
									</tr>
								</thead>
								<tbody>
									{units.map((unit) => {
										const status = getStatus(unit);
										return (
											<tr key={unit.unit_id} className="border-b border-slate-100 last:border-0">
												<td className="p-3 font-bold">واحد {unit.unit_number}</td>
												<td className="p-3 tabular-nums">{money(unit.charge_amount)}</td>
												<td className={`p-3 tabular-nums font-bold ${unit.opening_balance < 0 ? "text-emerald-600" : unit.opening_balance > 0 ? "text-rose-600" : "text-slate-400"}`}>
													{unit.opening_balance === 0 ? "—" : `${unit.opening_balance > 0 ? "+" : "−"}${money(unit.opening_balance)}`}
												</td>
												<td className="p-3 tabular-nums">{money(unit.current_debit)}</td>
												<td className="p-3 tabular-nums">{money(unit.current_credit)}</td>
												<td className="p-3 tabular-nums text-emerald-700">{money(unit.approved_payments)}</td>
												<td className="p-3 font-black tabular-nums">
													{unit.remaining_balance < 0
														? `بستانکار ${money(unit.remaining_balance)}`
														: money(unit.remaining_balance)}
												</td>
												<td className="p-3">
													<span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${statusInfo[status].className}`}>
														{statusInfo[status].label}
													</span>
													{unit.pending_payments > 0 && (
														<p className="mt-1 text-xs text-amber-700">
															مبلغ در انتظار: {money(unit.pending_payments)} ریال
														</p>
													)}
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
							{units.length === 0 && (
								<p className="py-8 text-center text-sm text-slate-500">اطلاعاتی برای این دوره ثبت نشده است.</p>
							)}
						</div>
					)}
					<p className="mt-4 text-xs text-slate-400">
						پرداخت‌های ثبت‌شده تا زمان تأیید مدیر، تسویه‌شده محسوب نمی‌شوند.
					</p>
				</div>

				<div className="grid gap-5 xl:grid-cols-2">
					<div className="rounded-2xl bg-white p-5 shadow-sm">
						<h2 className="font-black text-[#20264f]">گزارش هزینه‌های ساختمان</h2>
						<p className="mt-1 text-xs text-slate-500">بخش گزارش هزینه‌ها در مرحله بعد متصل می‌شود.</p>
						<div className="mt-7 flex h-40 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-400">
							اطلاعات هزینه‌ای هنوز متصل نشده است.
						</div>
					</div>
					<div className="rounded-2xl bg-white p-5 shadow-sm">
						<h2 className="font-black text-[#20264f]">یادآوری‌های ساختمان</h2>
						<div className="mt-5 rounded-xl bg-indigo-50 p-4">
							<p className="font-bold text-indigo-800">مدیریت سرویس‌های دوره‌ای</p>
							<p className="mt-1 text-xs text-indigo-700">اطلاعات یادآوری‌ها در مرحله بعد نمایش داده می‌شود.</p>
						</div>
					</div>
				</div>

				<footer className="mt-8 text-center text-xs text-slate-400">
					سامانه مدیریت ساختمان آناهیتا
				</footer>
			</section>
		</main>
	);
}
