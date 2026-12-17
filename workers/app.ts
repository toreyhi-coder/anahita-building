
import { Hono } from "hono";
import { createRequestHandler } from "react-router";

type D1Result = {
	results: any[];
	meta?: {
		changes?: number;
	};
};

type Bindings = {
	DB: {
		prepare: (query: string) => {
			bind: (...values: any[]) => {
				all: <T = unknown>() => Promise<{
					results: T[];
				}>;
				first: <T = unknown>() => Promise<T | null>;
				run: () => Promise<D1Result>;
			};
		};
	};
	SESSION_SECRET: string;
	ADMIN_SETUP_SECRET: string;
};

type LoginAttempt = {
	failed_attempts: number;
	locked_until: string | null;
};

const app = new Hono<{ Bindings: Bindings }>();

const encoder = new TextEncoder();
const ITERATIONS = 310000;
const SESSION_DAYS = 7;
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MINUTES = 15;
const LOGIN_LOCK_MINUTES = 15;

function toBase64Url(bytes: Uint8Array): string {
	let binary = "";
	for (const byte of bytes) {
		binary += String.fromCharCode(byte);
	}
	return btoa(binary)
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array {
	const base64 = value
		.replace(/-/g, "+")
		.replace(/_/g, "/");
	const binary = atob(base64);
	return Uint8Array.from(binary, c => c.charCodeAt(0));
}

function safeEqual(a: string, b: string): boolean {
	const x = encoder.encode(a);
	const y = encoder.encode(b);
	let diff = x.length ^ y.length;
	const length = Math.max(x.length, y.length);

	for (let i = 0; i < length; i++) {
		diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
	}

	return diff === 0;
}

async function hashPassword(password: string): Promise<string> {
	const salt = crypto.getRandomValues(new Uint8Array(16));

	const key = await crypto.subtle.importKey(
		"raw",
		encoder.encode(password),
		"PBKDF2",
		false,
		["deriveBits"]
	);

	const bits = await crypto.subtle.deriveBits(
		{
			name: "PBKDF2",
			salt,
			iterations: ITERATIONS,
			hash: "SHA-256",
		},
		key,
		256
	);

	return [
		"pbkdf2",
		ITERATIONS,
		toBase64Url(salt),
		toBase64Url(new Uint8Array(bits)),
	].join("$");
}

async function verifyPassword(
	password: string,
	stored: string
): Promise<boolean> {
	try {
		const [algorithm, iterationsText, saltText, hashText] =
			stored.split("$");

		if (algorithm !== "pbkdf2") return false;

		const iterations = Number(iterationsText);
		if (
			!Number.isInteger(iterations) ||
			iterations < 100000 ||
			iterations > 1000000
		) return false;

		const key = await crypto.subtle.importKey(
			"raw",
			encoder.encode(password),
			"PBKDF2",
			false,
			["deriveBits"]
		);

		const bits = await crypto.subtle.deriveBits(
			{
				name: "PBKDF2",
				salt: fromBase64Url(saltText),
				iterations,
				hash: "SHA-256",
			},
			key,
			256
		);

		return safeEqual(
			toBase64Url(new Uint8Array(bits)),
			hashText
		);
	} catch {
		return false;
	}
}

async function hashSessionToken(
	token: string,
	secret: string
): Promise<string> {
	const key = await crypto.subtle.importKey(
		"raw",
		encoder.encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"]
	);

	const signature = await crypto.subtle.sign(
		"HMAC",
		key,
		encoder.encode(token)
	);

	return toBase64Url(new Uint8Array(signature));
}

// ساخت شناسه هش‌شده برای IP؛ خود IP ذخیره نمی‌شود
async function getLoginAttemptKey(
	ip: string,
	secret: string
): Promise<string> {
	return await hashSessionToken(
		`login-ip:${ip}`,
		secret
	);
}

// بررسی مسدود بودن IP
async function getLoginLock(
	c: any,
	attemptKey: string
): Promise<LoginAttempt | null> {
	return await c.env.DB.prepare(`
		SELECT failed_attempts, locked_until
		FROM auth_login_attempts
		WHERE attempt_key = ?
		LIMIT 1
	`).bind(attemptKey).first<LoginAttempt>();
}

// ثبت تلاش ناموفق و اعمال محدودیت
async function recordFailedLogin(
	c: any,
	attemptKey: string
): Promise<LoginAttempt> {
	const now = new Date();
	const nowIso = now.toISOString();

	const windowStart = new Date(
		now.getTime() - LOGIN_WINDOW_MINUTES * 60 * 1000
	).toISOString();

	const lockUntil = new Date(
		now.getTime() + LOGIN_LOCK_MINUTES * 60 * 1000
	).toISOString();

	await c.env.DB.prepare(`
		INSERT INTO auth_login_attempts (
			attempt_key,
			failed_attempts,
			window_started_at,
			locked_until,
			updated_at
		)
		VALUES (?, 1, ?, NULL, CURRENT_TIMESTAMP)
		ON CONFLICT(attempt_key) DO UPDATE SET
			failed_attempts = CASE
				WHEN auth_login_attempts.window_started_at <= ?
				THEN 1
				ELSE auth_login_attempts.failed_attempts + 1
			END,
			window_started_at = CASE
				WHEN auth_login_attempts.window_started_at <= ?
				THEN excluded.window_started_at
				ELSE auth_login_attempts.window_started_at
			END,
			locked_until = CASE
				WHEN (
					CASE
						WHEN auth_login_attempts.window_started_at <= ?
						THEN 1
						ELSE auth_login_attempts.failed_attempts + 1
					END
				) >= ?
				THEN ?
				ELSE NULL
			END,
			updated_at = CURRENT_TIMESTAMP
	`).bind(
		attemptKey,
		nowIso,
		windowStart,
		windowStart,
		windowStart,
		MAX_LOGIN_ATTEMPTS,
		lockUntil
	).run();

	const result = await getLoginLock(c, attemptKey);

	return result ?? {
		failed_attempts: 1,
		locked_until: null,
	};
}

function getRetryAfterSeconds(
	lockedUntil: string | null
): number {
	if (!lockedUntil) return 0;

	return Math.max(
		1,
		Math.ceil(
			(Date.parse(lockedUntil) - Date.now()) / 1000
		)
	);
}

function getCookie(c: any, name: string): string | null {
	const cookie = c.req.header("Cookie") ?? "";
	const match = cookie.match(
		new RegExp(`(?:^|;\\s*)${name}=([^;]*)`)
	);
	return match ? decodeURIComponent(match[1]) : null;
}

function setSessionCookie(c: any, token: string) {
	c.header(
		"Set-Cookie",
		`anahita_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DAYS * 86400}`
	);
}

function clearSessionCookie(c: any) {
	c.header(
		"Set-Cookie",
		"anahita_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
	);
}

// بررسی اعتبار نشست کاربر
async function getAuthenticatedUser(c: any) {
	const token = getCookie(c, "anahita_session");

	if (!token || !c.env.SESSION_SECRET) {
		return null;
	}

	const tokenHash = await hashSessionToken(
		token,
		c.env.SESSION_SECRET
	);

	return await c.env.DB.prepare(`
		SELECT
			u.id,
			u.username,
			u.full_name,
			u.role
		FROM user_sessions s
		JOIN users u ON u.id = s.user_id
		WHERE s.token_hash = ?
		  AND s.revoked_at IS NULL
		  AND s.expires_at > ?
		  AND u.status = 'active'
		LIMIT 1
	`).bind(
		tokenHash,
		new Date().toISOString()
	).first();
}

// راه‌اندازی نخستین حساب مدیر
app.post("/api/auth/setup", async (c) => {
	try {
		if (!c.env.SESSION_SECRET || !c.env.ADMIN_SETUP_SECRET) {
			return c.json({
				success: false,
				message: "تنظیمات امنیتی سرور کامل نیست",
			}, 500);
		}

		const setupSecret = c.req.header("X-Admin-Setup-Secret");

		if (!setupSecret) {
			return c.json({
				success: false,
				message: "درخواست نامعتبر است",
			}, 400);
		}

		if (!safeEqual(setupSecret, c.env.ADMIN_SETUP_SECRET)) {
			return c.json({
				success: false,
				message: "دسترسی غیرمجاز",
			}, 403);
		}

		const body = await c.req.json<{
			username: string;
			password: string;
			full_name: string;
		}>();

		const username = body.username?.trim().toLowerCase();
		const fullName = body.full_name?.trim();
		const password = body.password;

		if (
			!username ||
			!/^[a-z0-9._-]{3,32}$/.test(username) ||
			!fullName ||
			fullName.length > 100 ||
			typeof password !== "string" ||
			password.length < 12 ||
			password.length > 128
		) {
			return c.json({
				success: false,
				message: "اطلاعات واردشده معتبر نیست",
			}, 400);
		}

		const passwordHash = await hashPassword(password);

		const result = await c.env.DB.prepare(`
			INSERT INTO users (
				username,
				password_hash,
				full_name,
				role,
				status
			)
			SELECT ?, ?, ?, 'admin', 'active'
			WHERE NOT EXISTS (
				SELECT 1 FROM users
			)
		`).bind(
			username,
			passwordHash,
			fullName
		).run();

		if (result.meta?.changes !== 1) {
			return c.json({
				success: false,
				message: "راه‌اندازی قبلاً انجام شده است",
			}, 409);
		}

		return c.json({
			success: true,
			message: "حساب مدیر اصلی ایجاد شد",
		});
	} catch {
		return c.json({
			success: false,
			message: "خطا در راه‌اندازی حساب مدیر",
		}, 500);
	}
});

// ورود کاربران با محدودسازی تلاش‌های ناموفق
app.post("/api/auth/login", async (c) => {
	try {
		if (!c.env.SESSION_SECRET) {
			return c.json({
				success: false,
				message: "تنظیمات امنیتی سرور کامل نیست",
			}, 500);
		}

		const body = await c.req.json<{
			username?: string;
			password?: string;
		}>();

		const username = typeof body.username === "string"
			? body.username.trim().toLowerCase()
			: "";

		const password = typeof body.password === "string"
			? body.password
			: "";

		const clientIp =
			c.req.header("CF-Connecting-IP") ?? "unknown";

		const attemptKey = await getLoginAttemptKey(
			clientIp,
			c.env.SESSION_SECRET
		);

		// بررسی مسدود بودن IP پیش از پردازش رمز عبور
		const currentAttempt = await getLoginLock(
			c,
			attemptKey
		);

		if (
			currentAttempt?.locked_until &&
			Date.parse(currentAttempt.locked_until) > Date.now()
		) {
			return c.json({
				success: false,
				message: "تعداد تلاش‌های ناموفق بیش از حد مجاز است. بعداً دوباره تلاش کنید.",
				retry_after_seconds: getRetryAfterSeconds(
					currentAttempt.locked_until
				),
			}, 429);
		}

		let user: {
			id: number;
			username: string;
			full_name: string;
			password_hash: string | null;
			role: string;
			status: string;
		} | null = null;

		if (/^[a-z0-9._-]{3,32}$/.test(username)) {
			user = await c.env.DB.prepare(`
				SELECT id, username, full_name, password_hash, role, status
				FROM users
				WHERE username = ?
				LIMIT 1
			`).bind(username).first<{
				id: number;
				username: string;
				full_name: string;
				password_hash: string | null;
				role: string;
				status: string;
			}>();
		}

		const validLogin =
			!!user &&
			!!user.password_hash &&
			user.status === "active" &&
			password.length > 0 &&
			password.length <= 128 &&
			await verifyPassword(password, user.password_hash);

		if (!validLogin || !user) {
			const attempt = await recordFailedLogin(
				c,
				attemptKey
			);

			if (attempt.locked_until) {
				return c.json({
					success: false,
					message: "تعداد تلاش‌های ناموفق بیش از حد مجاز است. ورود موقتاً مسدود شد.",
					retry_after_seconds: getRetryAfterSeconds(
						attempt.locked_until
					),
				}, 429);
			}

			return c.json({
				success: false,
				message: "نام کاربری یا رمز عبور نادرست است",
			}, 401);
		}

		const token = toBase64Url(
			crypto.getRandomValues(new Uint8Array(32))
		);

		const tokenHash = await hashSessionToken(
			token,
			c.env.SESSION_SECRET
		);

		const expiresAt = new Date(
			Date.now() + SESSION_DAYS * 86400000
		).toISOString();

		await c.env.DB.prepare(`
			INSERT INTO user_sessions (
				user_id,
				token_hash,
				expires_at
			)
			VALUES (?, ?, ?)
		`).bind(
			user.id,
			tokenHash,
			expiresAt
		).run();

		// پاک‌سازی شمارنده پس از ورود موفق
		await c.env.DB.prepare(`
			DELETE FROM auth_login_attempts
			WHERE attempt_key = ?
		`).bind(attemptKey).run();

		setSessionCookie(c, token);

		return c.json({
			success: true,
			user: {
				id: user.id,
				username: user.username,
				full_name: user.full_name,
				role: user.role,
			},
		});
	} catch {
		return c.json({
			success: false,
			message: "خطا در ورود به سامانه",
		}, 500);
	}
});

// بررسی نشست ورود
app.get("/api/auth/me", async (c) => {
	try {
		const user = await getAuthenticatedUser(c);

		if (!user) {
			clearSessionCookie(c);
			return c.json({
				authenticated: false,
			}, 401);
		}

		return c.json({
			authenticated: true,
			user,
		});
	} catch {
		return c.json({
			authenticated: false,
			message: "خطا در بررسی نشست",
		}, 500);
	}
});

// خروج از حساب
app.post("/api/auth/logout", async (c) => {
	try {
		const token = getCookie(c, "anahita_session");

		if (token && c.env.SESSION_SECRET) {
			const tokenHash = await hashSessionToken(
				token,
				c.env.SESSION_SECRET
			);

			await c.env.DB.prepare(`
				UPDATE user_sessions
				SET revoked_at = CURRENT_TIMESTAMP
				WHERE token_hash = ?
				  AND revoked_at IS NULL
			`).bind(tokenHash).run();
		}

		clearSessionCookie(c);

		return c.json({
			success: true,
		});
	} catch {
		clearSessionCookie(c);
		return c.json({
			success: false,
			message: "خطا در خروج از حساب",
		}, 500);
	}
});

// دریافت دوره‌های مالی - فقط کاربران واردشده
app.get("/api/charge-periods", async (c) => {
	try {
		const user = await getAuthenticatedUser(c);

		if (!user) {
			return c.json({
				success: false,
				message: "برای دسترسی باید وارد سامانه شوید",
			}, 401);
		}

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

// دریافت وضعیت مالی واحدها - فقط کاربران واردشده
app.get("/api/financial-status/:periodId", async (c) => {
	try {
		const user = await getAuthenticatedUser(c);

		if (!user) {
			return c.json({
				success: false,
				message: "برای دسترسی باید وارد سامانه شوید",
			}, 401);
		}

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
