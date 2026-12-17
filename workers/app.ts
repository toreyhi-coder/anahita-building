
import { Hono } from "hono";
import { createRequestHandler } from "react-router";

type Bindings = {
	DB: {
		prepare: (query: string) => {
			bind: (...values: (string | number)[]) => {
				all: <T = unknown>() => Promise<{
					results: T[];
				}>;
			};
			first: <T = unknown>() => Promise<T | null>;
		};
	};
};

const app = new Hono<{ Bindings: Bindings }>();

// دریافت وضعیت اتصال پایگاه داده
app.get("/api/db-test", async (c) => {
	try {
		const result = await c.env.DB
			.prepare("SELECT 1 AS connection_test")
			.first<{ connection_test: number }>();

		return c.json({
			success: result?.connection_test === 1,
			database: "anahita-building-db",
			result,
		});
	} catch {
		return c.json({
			success: false,
			message: "D1 connection failed",
		}, 500);
	}
});

// دریافت دوره‌های مالی
app.get("/api/charge-periods", async (c) => {
	try {
		const result = await c.env.DB
			.prepare(`
				SELECT id, jalali_year, jalali_month, title
				FROM charge_periods
				ORDER BY jalali_year DESC, jalali_month DESC
			`)
			.bind()
			.all();

		return c.json({
			success: true,
			periods: result.results,
		});
	} catch {
		return c.json({
			success: false,
			message: "خطا در دریافت دوره‌های مالی",
		}, 500);
	}
});

// دریافت وضعیت مالی واحدها در یک دوره
app.get("/api/financial-status/:periodId", async (c) => {
	try {
		const periodId = Number(c.req.param("periodId"));

		if (!Number.isInteger(periodId) || periodId <= 0) {
			return c.json({
				success: false,
				message: "شناسه دوره نامعتبر است",
			}, 400);
		}

		const result = await c.env.DB
			.prepare(`
				SELECT
					v.*,
					COALESCE((
						SELECT SUM(p.amount)
						FROM unit_payments p
						WHERE p.unit_id = v.unit_id
						  AND p.period_id = v.period_id
						  AND p.status = 'pending'
					), 0) AS pending_payments
				FROM vw_unit_financial_status v
				WHERE v.period_id = ?
				ORDER BY v.unit_number
			`)
			.bind(periodId)
			.all();

		return c.json({
			success: true,
			period_id: periodId,
			units: result.results,
		});
	} catch {
		return c.json({
			success: false,
			message: "خطا در دریافت وضعیت مالی واحدها",
		}, 500);
	}
});
// React Router handler
app.get("*", (c) => {
	const requestHandler = createRequestHandler(
		() => import("virtual:react-router/server-build"),
		import.meta.env.MODE,
	);

	return requestHandler(c.req.raw, {
		cloudflare: { env: c.env, ctx: c.executionCtx },
	});
});

export default app;
