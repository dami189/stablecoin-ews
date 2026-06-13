import { chromium, Browser, Page } from 'playwright';
import crypto from 'crypto';

export interface ScrapedAttestation {
  url: string;
  filename: string;
  hash: string;
  scrapedAt: Date;
  pdfBuffer?: Buffer;
}

export abstract class BaseScraper {
  protected browser: Browser | null = null;
  protected symbol: string;
  protected transparencyUrl: string;

  constructor(symbol: string, transparencyUrl: string) {
    this.symbol = symbol;
    this.transparencyUrl = transparencyUrl;
  }

  async init(): Promise<void> {
    this.browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  protected async createPage(): Promise<Page> {
    if (!this.browser) throw new Error('Browser not initialized');
    const context = await this.browser.newContext({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
    });
    return context.newPage();
  }

  protected computeHash(buffer: Buffer): string {
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }

  abstract scrape(): Promise<ScrapedAttestation | null>;
}
