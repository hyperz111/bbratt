/** @import { Generator } from "./generate.js" */

const escapesMap = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

/**
 * @param {string} value
 * @returns {string}
 */
const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => escapesMap[char]);

/**
 * @param {URL} url
 * @param {Generator["config"]} config
 * @returns {string}
 */
const createHtml = (url, config) => {
	const title = escapeHtml(url.searchParams.get("text"));

	url.searchParams.set("type", "html");
	const pageUrl = escapeHtml(url.toString());

	url.searchParams.set("type", "png");
	const imageUrl = escapeHtml(url.toString());

	return [
		`<!doctype html>`,
		`<html lang="en">`,
		`<head>`,
		`  <meta charset="UTF-8">`,
		`  <meta name="viewport" content="width=device-width, initial-scale=1">`,
		`  <title>${title}</title>`,
		`  <meta name="description" content="${title}">`,
		``,
		`  <!-- Open Graph -->`,
		`  <meta property="og:type" content="website">`,
		`  <meta property="og:title" content="${title}">`,
		`  <meta property="og:description" content="${title}">`,
		`  <meta property="og:url" content="${pageUrl}">`,
		`  <meta property="og:image" content="${imageUrl}">`,
		`  <meta property="og:image:secure_url" content="${imageUrl}">`,
		`  <meta property="og:image:type" content="image/png">`,
		`  <meta property="og:image:width" content="${config.width}">`,
		`  <meta property="og:image:height" content="${config.height}">`,
		``,
		`  <!-- Twitter / X Card -->`,
		`  <meta name="twitter:card" content="summary_large_image">`,
		`  <meta name="twitter:title" content="${title}">`,
		`  <meta name="twitter:description" content="${title}">`,
		`  <meta name="twitter:image" content="${imageUrl}">`,
		`</head>`,
		`<body>`,
		`  <a href="${imageUrl}">`,
		`    <img href="${imageUrl}" alt="${title}">`,
		`  </a>`,
		`</body>`,
		`</html>`,
	].join("\n");
};

export { createHtml };
