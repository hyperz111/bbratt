import { handle } from "@hono/netlify";
import app from "../index.js";
/** @import { type Config } from "@netlify/functions" */

export default handle(app);

/** @type {Config} */
export const config = {
	path: "/*",
};
