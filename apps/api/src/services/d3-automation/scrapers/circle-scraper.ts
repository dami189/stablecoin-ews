import { BaseScraper, ScrapedAttestation } from './base-scraper';
import https from 'https';
import http from 'http';

export class CircleScraper extends BaseScraper {
  constructor() {
    super('USDC', 'https://www.circle.com/en/transparency');
  }

  private downloadPdf(url: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const client = url.startsWith('https') ? https : http;
      client.get(url, (response) => {
        if (response.statusCode === 301 || response.statusCode === 302) {
          const redirectUrl = response.headers.location;
          if (redirectUrl) {
            this.downloadPdf(redirectUrl).then(resolve).catch(reject);
            return;
          }
        }
        const chunks: Buffer[] = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => resolve(Buffer.concat(chunks)));
        response.on('error', reject);
      }).on('error', reject);
    });
  }

  async scrape(): Promise<ScrapedAttestation | null> {
    const page = await this.createPage();

    try {
      console.log(`[CircleScraper] Navigating to ${this.transparencyUrl}`);
      await page.goto(this.transparencyUrl, { waitUntil: 'networkidle', timeout: 30000 });

      const pdfLinks = await page.$$eval(
        'a[href*=".pdf"]',
        (links) =>
          links
            .filter((a) => {
              const href = a.getAttribute('href') || '';
              const text = a.textContent?.toLowerCase() || '';
              return (
                href.toLowerCase().includes('attestation') ||
                href.toLowerCase().includes('examination') ||
                text.includes('attestation') ||
                text.includes('reserve')
              );
            })
            .map((a) => ({
              href: a.getAttribute('href') || '',
              text: a.textContent?.trim() || '',
            }))
      );

      if (pdfLinks.length === 0) {
        console.log(`[CircleScraper] No attestation PDFs found`);
        return null;
      }

      console.log(`[CircleScraper] Found ${pdfLinks.length} PDF links`);

      const latestPdf = pdfLinks[0];
      const fullUrl = latestPdf.href.startsWith('http')
        ? latestPdf.href
        : `https://www.circle.com${latestPdf.href}`;

      console.log(`[CircleScraper] Downloading: ${fullUrl}`);

      const buffer = await this.downloadPdf(fullUrl);
      const hash = this.computeHash(buffer);

      console.log(`[CircleScraper] Downloaded ${buffer.length} bytes`);

      return {
        url: fullUrl,
        filename: fullUrl.split('/').pop() || 'attestation.pdf',
        hash,
        scrapedAt: new Date(),
        pdfBuffer: buffer,
      };
    } catch (error) {
      console.error(`[CircleScraper] Error:`, error);
      return null;
    } finally {
      await page.close();
    }
  }
}
