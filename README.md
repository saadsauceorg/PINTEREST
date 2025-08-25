# Pinterest Image Scraper

A simple, efficient tool to extract image URLs from Pinterest search results.

## Features

- Search Pinterest for images based on keywords

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Installation

1. Clone this repository:
```bash
git clone https://github.com/yourusername/pinterest-scraper.git
cd pinterest-scraper
```

2. Install dependencies:
```bash
npm install
# or
yarn install
```

3. Make sure TypeScript is installed:
```bash
npm install -g typescript ts-node
# or
yarn global add typescript ts-node
```

## Usage

Run the scraper with a search query using one of these methods:

### Method 1: Using ts-node directly

```bash
ts-node pinterest.ts "your search query" [number_of_pins]
```

### Method 2: Using npm scripts

```bash
# Basic usage with default parameters (searches for "nature inspiration" with 50 pins)
npm start

# Search with custom query
npm run search -- "your search query" [number_of_pins]
```

### Parameters:

- `"your search query"`: The search term to look for on Pinterest (required)
- `number_of_pins`: Maximum number of pins to collect (optional, defaults to 50)

### Examples:

```bash
# Search for "modern kitchen design" and collect up to 10 pins
ts-node pinterest.ts "modern kitchen design" 10
# or
npm run search -- "modern kitchen design" 10

# Search for "minimalist living room" with default number of pins (50)
ts-node pinterest.ts "minimalist living room"
# or
npm run search -- "minimalist living room"
```

## Output

The script generates two output files:

1. `pinterest_results.json` - Contains full pin data including titles, image URLs, and pin URLs
2. `pinterest_results_image_urls.txt` - Contains just the image URLs, one per line

The image URLs in both files point to the highest resolution versions available.

## Notes

- The script attempts to replace thumbnail URLs (`/236x/`) with original resolution URLs (`/originals/`)
- Running with `headless: false` in the code will show the browser UI during scraping
