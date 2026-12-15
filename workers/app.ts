
import { Hono } from "hono";
import { createRequestHandler } from "react-router";

type Bindings = {
	DB: {
		prepare: (query: string) => {
			first: <T = unknown>() => Promise<T | null>;
		};
	};
};

const app = new Hono<{ Bindings: Bindings }>();

// Temporary D1 connection test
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
