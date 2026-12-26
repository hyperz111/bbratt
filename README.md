# bbratt

The API endpoint for generate a brat-style text image.

## Why?

I like this style when i want to say the words in some conditions.
But opening the generator site, copy, and send the result to the chat is kinda messy.
So i think if it is better to generate it directly on the chat instead.

Now it is possible, just use this endpoint and you will get it.

```
https://bbratt.netlify.app/v0?text=hello+world
```

Read the [API](#api) section below for more information.

## API

### Version 0

We use the query-based options for generation.

```
https://bbratt.netlify.app/v0?text=hello+world&type=webp
	-> text=hello+world&type=webp
		-> text = "hello world"
		-> type = "webp"
```

These are the available options:

- `text` (required): text content
- `bg` (default: `ffffff`): background HEX color, MUST in `rrggbb` (6 characters only) format.
- `fg` (default: `000000`): foreground HEX color, MUST in `rrggbb` (6 characters only) format.
- `type` (default: `png`): response type to return, available:
  - `png` (image) (default)
  - `jpeg` (image)
  - `webp` (image)
  - `avif` (image)
  - `gif` (image)
  - `html` (special) (for OpenGraph embedding)

> [!NOTE]
> Some values needs to be **encoded**, see [URL Percent-encoding](https://developer.mozilla.org/en-US/docs/Glossary/Percent-encoding) for more information.

## License

MIT
