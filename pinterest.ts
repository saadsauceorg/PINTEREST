// Add type declarations for modules without type definitions
// @ts-ignore
import { chromium } from 'playwright-extra';
// @ts-ignore
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import fs from 'fs';

// Add the stealth plugin to playwright
// @ts-ignore
chromium.use(StealthPlugin());

interface Pin {
  title: string;
  imageUrl: string | null;
  pinUrl: string | null;
}

async function searchPinterestPins(searchQuery: string, outputPath: string, maxPins: number = 100) {
  console.log(`Starting Pinterest search for: "${searchQuery}"...`);
  
  let browser;
  let page;
  
  try {
    browser = await chromium.launch({
      headless: true,
    });
    
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
      hasTouch: false,
      isMobile: false,
      javaScriptEnabled: true,
    });
    
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', {
        get: () => false,
      });
      
      if (!window.WebGLRenderingContext) {
        // @ts-ignore
        window.WebGLRenderingContext = {};
      }
      
      Object.defineProperty(navigator, 'languages', {
        get: () => ['en-US', 'en'],
      });
      
      Object.defineProperty(navigator, 'plugins', {
        get: () => {
          return [
            {
              name: 'Chrome PDF Plugin',
              filename: 'internal-pdf-viewer',
              description: 'Portable Document Format',
            },
            {
              name: 'Chrome PDF Viewer',
              filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai',
              description: 'Portable Document Format',
            },
            {
              name: 'Native Client',
              filename: 'internal-nacl-plugin',
              description: '',
            }
          ];
        },
      });
    });
    
    page = await context.newPage();
    
    console.log('Browser connected successfully');
    
    const encodedQuery = encodeURIComponent(searchQuery);
    const searchUrl = `https://www.pinterest.com/search/pins/?q=${encodedQuery}&rs=typed`;
    
    console.log(`[Playwright] Navigating to: ${searchUrl} ...`);
    await page.goto(searchUrl, { waitUntil: 'networkidle' });

    try {
      console.log('Waiting for pins to load...');
      await Promise.race([
        page.waitForSelector('[data-test-id="pinGrid"]', { timeout: 15000 }),
        page.waitForSelector('[data-test-id="pin"]', { timeout: 15000 }),
        page.waitForSelector('img.hCL', { timeout: 15000 })
      ]);
    } catch (error) {
      console.log('Could not find specific pin selectors, but continuing...');
    }
    
    await page.waitForTimeout(2000);
    
    console.log('Pinterest search results loaded. Starting to extract pins...');
    
    const pins: Pin[] = [];
    let previousPinCount = 0;
    let scrollAttempts = 0;
    
    while (pins.length < maxPins && scrollAttempts < 20) {
      const newPins = await page.evaluate(() => {
        const pinElements = Array.from(document.querySelectorAll('[data-test-id="pin"]'));
        
        return pinElements.map(pin => {
          const titleElement = pin.querySelector('[data-test-id="related-pins-title"] div.X8m');
          let imageUrl = null;
          const mainImage = pin.querySelector('img.hCL') as HTMLImageElement;
          if (mainImage && mainImage.src) {
            imageUrl = mainImage.src;
            
            if (imageUrl.includes('/236x/')) {
              imageUrl = imageUrl.replace('/236x/', '/originals/');
            }
          }
          
          if (!imageUrl) {
            const anyImage = pin.querySelector('img') as HTMLImageElement;
            if (anyImage && anyImage.src) {
              imageUrl = anyImage.src;
              if (imageUrl.includes('/236x/')) {
                imageUrl = imageUrl.replace('/236x/', '/originals/');
              }
            }
          }
          
          // Extract pin URL
          const linkElement = pin.querySelector('a[href^="/pin/"]');
          
          return {
            title: titleElement && titleElement.textContent ? titleElement.textContent.trim() : 'No title',
            imageUrl: imageUrl,
            pinUrl: linkElement ? `https://www.pinterest.com${linkElement.getAttribute('href')}` : null
          };
        });
      });
      
      // Print all image URLs as we discover them
      for (let i = 0; i < newPins.length; i++) {
        const pin = newPins[i];
        if (pin.imageUrl) {
          console.log(pin.imageUrl);
        }
      }
      
      // Add only new pins to our collection
      for (const pin of newPins) {
        if (!pins.some(p => p.pinUrl === pin.pinUrl) && pin.pinUrl) {
          pins.push(pin);
          
          if (pins.length >= maxPins) break;
        }
      }
      
      if (pins.length === previousPinCount) {
        scrollAttempts++;
        console.log(`No new pins found. Attempt ${scrollAttempts}/20`);
      } else {
        scrollAttempts = 0;
        previousPinCount = pins.length;
        console.log(`Found ${pins.length}/${maxPins} pins so far...`);
      }
      
      await page.evaluate(() => {
        window.scrollBy({
          top: 1000,
          behavior: 'smooth'
        });
      });
      
      await page.waitForTimeout(2000);
    }
    
    console.log(`[Playwright] Total pins collected: ${pins.length}`);

    // Print a summary of all image URLs
    console.log('\n--- All Image URLs ---');
    pins.forEach(pin => {
      if (pin.imageUrl) {
        console.log(pin.imageUrl);
      }
    });

    // Write results to a JSON file
    fs.writeFileSync(outputPath, JSON.stringify(pins, null, 2));
    console.log(`[Playwright] Results saved to: ${outputPath}`);
    
    // Save just the image URLs to a separate text file
    const imageUrlsPath = outputPath.replace('.json', '_image_urls.txt');
    const imageUrls = pins.map(pin => pin.imageUrl).filter(url => url !== null).join('\n');
    fs.writeFileSync(imageUrlsPath, imageUrls);
    console.log(`[Playwright] Image URLs saved to: ${imageUrlsPath}`);
    
    return pins;
  } catch (err) {
    console.error('Detailed error:', err);
    throw err;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Main execution
(async () => {
  try {
    // Get search query from command line arguments or use default
    const searchQuery = process.argv[2] || 'nature inspiration';
    const outputPath = 'pinterest_results.json';
    const maxPins = parseInt(process.argv[3]) || 50;
    
    console.log('Starting Pinterest search process...');
    await searchPinterestPins(searchQuery, outputPath, maxPins);
    console.log('Process completed');
  } catch (error) {
    console.error('Failed to run script:', error);
    process.exit(1);
  }
})();
