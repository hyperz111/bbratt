import { Canvas, GlobalFonts } from "@napi-rs/canvas";
import createEmojiRegex from "emoji-regex-xs";
import arial_narrow from "./arial_narrow.woff.js";
import noto_color_emoji from "./NotoColorEmoji.ttf.js";
/** @import { type SKRSContext2D } from "@napi-rs/canvas" */

const fontFamily = "arial_narrow";

GlobalFonts.register(arial_narrow, fontFamily);
GlobalFonts.register(noto_color_emoji, "noto-emoji");

const emojiRegex = createEmojiRegex();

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
		background: "ffffff",
		color: "000000",
		blur: 2,
	};
	/**
	 * @type {Canvas}
	 * @private
	 */
	#canvas;
	/**
	 * @type {SKRSContext2D}
	 * @private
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
	 * @param {boolean} [isEmoji]
	 * @private
	 */
	#setFont(size, isEmoji = false) {
		const { weight, family } = this.config.font;
		this.#context.font = isEmoji ? `${size}px "noto-emoji"` : `${weight} ${size}px "${family}"`;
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
	 * @returns {Array<{ text: string, isEmoji: boolean }>}
	 * @private
	 */
	#segmentText(text) {
		const segments = [];
		let lastIndex = 0;

		for (const match of text.matchAll(emojiRegex)) {
			const index = match.index;

			if (index > lastIndex) {
				segments.push({
					text: text.slice(lastIndex, index),
					isEmoji: false,
				});
			}

			segments.push({
				text: match[0],
				isEmoji: true,
			});

			lastIndex = index + match[0].length;
		}

		if (lastIndex < text.length) {
			segments.push({
				text: text.slice(lastIndex),
				isEmoji: false,
			});
		}

		return segments;
	}

	/**
	 * @param {string} text
	 * @param {number} size
	 * @returns {number}
	 * @private
	 */
	#measureText(text, size) {
		let width = 0;

		for (const segment of this.#segmentText(text)) {
			this.#setFont(size, segment.isEmoji);
			width += this.#context.measureText(segment.text).width;
		}

		return width;
	}

	/**
	 * @param {string} text
	 * @param {number} maxWidth
	 * @param {number} size
	 * @returns {Array<string>}
	 * @private
	 */
	#wrapText(text, maxWidth, size) {
		const words = this.#normalizeText(text).split(" ").filter(Boolean);

		if (!words.length) {
			return [];
		}

		const lines = [];
		let line = "";

		for (const word of words) {
			const candidate = line ? `${line} ${word}` : word;

			if (line && this.#measureText(candidate, size) > maxWidth) {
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
		const { box, font } = this.config;

		const width = box.width - box.paddingX * 2;
		const height = box.height - box.paddingY * 2;

		const lines = this.#wrapText(text, width, size);
		const lineHeight = size * font.lineHeight;
		const textHeight = lines.length * lineHeight;

		const longestWord = this.#normalizeText(text)
			.split(" ")
			.reduce((max, word) => Math.max(max, this.#measureText(word, size)), 0);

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
	 * @param {string} line
	 * @param {number} x
	 * @param {number} y
	 * @param {number} width
	 * @param {number} size
	 * @private
	 */
	#drawJustifiedLine(line, x, y, width, size) {
		const words = line.split(" ");

		const wordsWidth = words.reduce((sum, word) => sum + this.#measureText(word, size), 0);
		const gap = words.length > 1 ? (width - wordsWidth) / (words.length - 1) : 0;
		let cursorX = x;

		for (let index = 0; index < words.length; index++) {
			const segments = this.#segmentText(words[index]);

			for (const segment of segments) {
				this.#setFont(size, segment.isEmoji);
				this.#context.fillText(segment.text, cursorX, y);
				cursorX += this.#context.measureText(segment.text).width;
			}

			if (index < words.length - 1) {
				cursorX += gap;
			}
		}
	}

	/**
	 * @private
	 */
	#drawText(layout) {
		const { box } = this.config;

		const left = (this.config.width - box.width) / 2 + box.paddingX;

		const top = (this.config.height - box.height) / 2 + box.paddingY;

		this.#context.fillStyle = `#${this.config.color}`;
		this.#context.textBaseline = "alphabetic";
		this.#context.filter = `blur(${this.config.blur}px)`;

		this.#setFont(layout.size);

		const metrics = this.#context.measureText("Mg");
		const ascent = metrics.actualBoundingBoxAscent;
		const descent = metrics.actualBoundingBoxDescent;
		const glyphHeight = ascent + descent;

		const firstBaseline = top + (layout.lineHeight - glyphHeight) / 2 + ascent;

		layout.lines.forEach((line, index) => {
			const y = firstBaseline + index * layout.lineHeight;
			this.#drawJustifiedLine(line, left, y, layout.width, layout.size);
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

		this.#context.fillStyle = `#${this.config.background}`;
		this.#context.fillRect(0, 0, this.#canvas.width, this.#canvas.height);

		this.#drawText(this.#fitText(normalized));

		return Uint8Array.from(this.#canvas.toBuffer(mime));
	}
}

export { Generator };
