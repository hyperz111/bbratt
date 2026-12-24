import { join } from "node:path";
import { Canvas, GlobalFonts } from "@napi-rs/canvas";
/** @import { type SKRSContext2D } from '@napi-rs/canvas' */

const fontFamily = "arial_narrow";
GlobalFonts.registerFromPath(join(import.meta.dirname, "arial_narrow.woff"), fontFamily);

class Generator {
	/** @public */
	config = {
		width: 350,
		height: 350,
		box: {
			width: 350,
			height: 350,
			paddingX: 12,
			paddingY: 12,
		},
		font: {
			family: fontFamily,
			weight: 500,
			minSize: 8,
			maxSize: 170,
			lineHeight: 1,
		},
		background: "#ffffff",
		color: "#000000",
		blur: 2,
	};
	/**
	 * @type {Canvas}
	 * @private
	 */
	#canvas;
	/**
	 * @private
	 * @type {SKRSContext2D}
	 */
	#context;

	// Intentionally keep it, please change the `config`
	// property first and then call `init`
	constructor() {}

	init() {
		this.#canvas = new Canvas(this.config.width, this.config.height);
		this.#context = this.#canvas.getContext("2d");
	}

	/**
	 * @param {number} size
	 * @private
	 */
	#setFont(size) {
		const { weight, family } = this.config.font;
		this.#context.font = `${weight} ${size}px "${family}"`;
	}

	/**
	 * @param {string} text
	 * @returns {string}
	 * @private
	 */
	#normalizeText(text) {
		return String(text).replace(/\s+/g, " ").trim();
	}

	/**
	 * @param {string} text
	 * @param {number} maxWidth
	 * @returns {Array<string>}
	 * @private
	 */
	#wrapText(text, maxWidth) {
		const words = this.#normalizeText(text).split(" ").filter(Boolean);
		if (!words.length) {
			return [];
		}

		const lines = [];
		let line = "";

		for (const word of words) {
			const candidate = line ? `${line} ${word}` : word;

			if (line && this.#context.measureText(candidate).width > maxWidth) {
				lines.push(line);
				line = word;
			} else {
				line = candidate;
			}
		}

		if (line) {
			lines.push(line);
		}

		return lines;
	}

	/**
	 * @param {string} text
	 * @param {number} size
	 * @private
	 */
	#measure(text, size) {
		this.#setFont(size);

		const { box, font } = this.config;
		const width = box.width - box.paddingX * 2;
		const height = box.height - box.paddingY * 2;

		const lines = this.#wrapText(text, width);
		const lineHeight = size * font.lineHeight;
		const textHeight = lines.length * lineHeight;

		const longestWord = this.#normalizeText(text)
			.split(" ")
			.reduce((max, word) => Math.max(max, this.#context.measureText(word).width), 0);

		const fits = longestWord <= width && textHeight <= height;

		return {
			size,
			lines,
			width,
			height,
			lineHeight,
			textHeight,
			fits,
		};
	}

	/**
	 * @param {string} text
	 * @private
	 */
	#fitText(text) {
		let low = this.config.font.minSize;
		let high = this.config.font.maxSize;
		let best = this.#measure(text, low);

		while (low <= high) {
			const mid = Math.floor((low + high) / 2);
			const result = this.#measure(text, mid);

			if (result.fits) {
				best = result;
				low = mid + 1;
			} else {
				high = mid - 1;
			}
		}

		return best;
	}

	/**
	 * @param {string} lines
	 * @param {number} x
	 * @param {number} y
	 * @param {number} width
	 * @private
	 */
	#drawJustifiedLine(line, x, y, width) {
		const words = line.split(" ");

		if (words.length < 2) {
			this.#context.fillText(line, x, y);
			return;
		}

		const wordsWidth = words.reduce((sum, word) => sum + this.#context.measureText(word).width, 0);

		const gap = (width - wordsWidth) / (words.length - 1);
		let cursorX = x;

		for (const word of words) {
			this.#context.fillText(word, cursorX, y);
			cursorX += this.#context.measureText(word).width + gap;
		}
	}

	/**
	 * @private
	 */
	#drawText(layout) {
		const { box } = this.config;

		const left = (this.config.width - box.width) / 2 + box.paddingX;
		const top = (this.config.height - box.height) / 2 + box.paddingY;

		this.#setFont(layout.size);

		this.#context.fillStyle = this.config.color;
		this.#context.textBaseline = "alphabetic";
		this.#context.filter = `blur(${this.config.blur}px)`;

		const metrics = this.#context.measureText("Mg");
		const ascent = metrics.actualBoundingBoxAscent;
		const descent = metrics.actualBoundingBoxDescent;
		const glyphHeight = ascent + descent;

		const firstBaseline = top + (layout.lineHeight - glyphHeight) / 2 + ascent;

		layout.lines.forEach((line, index) => {
			const y = firstBaseline + index * layout.lineHeight;
			this.#drawJustifiedLine(line, left, y, layout.width);
		});

		this.#context.filter = "none";
	}

	/**
	 * @param {string} text
	 * @param {string} mime
	 * @returns {Uint8Array}
	 * @public
	 */
	generate(text, mime) {
		const normalized = this.#normalizeText(text);

		this.#context.fillStyle = this.config.background;
		this.#context.fillRect(0, 0, this.#canvas.width, this.#canvas.height);

		this.#drawText(this.#fitText(normalized));

		return Uint8Array.from(this.#canvas.toBuffer(mime));
	}
}

export { Generator };
