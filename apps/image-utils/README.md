# Image Utils

## Overview

Read EXIF metadata, crop social media cards, render SVG files, compare image sizes and quality, and redact photos. The browser processes images locally.

## Usage

Open `/image-utils/` and select a tab.
The old `/exiftools/` URL redirects to EXIF Tools.

- **EXIF Tools** shows EXIF tags and GPS coordinates in decimal degrees when they are available.
- **Social Media Cropper** crops a photo to a social card size. Set the background and export JPEG, WebP, or AVIF.
- **SVG Render** accepts pasted SVG code or an SVG file. Set the width, padding, and background. Download JPEG, PNG, or WebP, or copy the base64 image tag.
- **Resize & Compare** crops, expands, and resizes an image. Compare file sizes and previews for different formats and quality settings.
- **Photo Scrubber** finds faces and lets you draw extra redaction regions. Review and export a JPEG or PNG with verified metadata removal. Manual redaction works when the face detector is unavailable.

Some features fetch pinned libraries or models. EXIF Tools and Social Media Cropper load dependencies from cdnjs. WebP and AVIF fallbacks load jSquash from jsDelivr. Photo Scrubber loads MediaPipe from jsDelivr and the BlazeFace model from Google.

## Tags

Images, SVG, Photo Editing

## Local development

Run `make validate APP=image-utils` from the repository root. Serve the HTML app over HTTP for browser checks.

```sh
python3 -m http.server 8081 --directory apps
```

Open `http://localhost:8081/image-utils/`.

## Credits

Simon Willison wrote the original tools. See [CREDITS.md](CREDITS.md) for the source links and [LICENSE](LICENSE) for the Apache 2.0 license.
