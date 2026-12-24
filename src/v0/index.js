import { Hono } from "hono";
import { Generator } from "./generate.js";

const app = new Hono();

const formats = {
	png: "image/png",
	jpeg: "image/jpeg",
	webp: "image/webp",
	avif: "image/avif",
	gif: "image/gif",
};

const validHexRegex = /^#[\da-f]{6}$/i;

app.get("/", (c) => {
	const i = new Generator();

	/** Start Validation */
	const text = c.req.query("text")?.trim();
	if (!text) {
		return c.text("Invalid value for `text` query, it must be a string", 400);
	}

	const color = c.req.query("fg");
	if (color) {
		if (!validHexRegex.test(color)) {
			return c.text("Invalid value for `color` query, it must be started with `#` and have 6 hex characters", 400);
		}
		i.config.color = color;
	}

	const background = c.req.query("bg");
	if (background) {
		if (!validHexRegex.test(background)) {
			return c.text("Invalid value for `background` query, it must be started with `#` and have 6 hex characters", 400);
		}
		i.config.background = background;
	}

	const type = c.req.query("type");
	if (type !== undefined && !Object.hasOwn(formats, type)) {
		return c.text(`Invalid value for \`type\` query, it must be on these options: ${Object.keys(formats).join(", ")}`, 400);
	}
	const mime = formats[type ?? "png"];
	/** End Validation */

	i.init();

	const buffer = i.generate(text, mime);
	return c.body(buffer, 200, {
		"Content-Type": mime,
		// "Cache-Control": "public, max-age=3600",
	});
});

export default app;
