/**
 * XLM/INR price feed service.
 * Uses CoinGecko API with in-memory cache (30s TTL).
 */

let cachedPrice: number | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 30_000; // 30 seconds

const COINGECKO_URL = process.env.COINGECKO_API_URL || 'https://api.coingecko.com/api/v3';

export class PriceService {
  /**
   * Get the current XLM price in INR.
   * Cached for 30 seconds.
   */
  static async getXlmPriceINR(): Promise<number> {
    const now = Date.now();

    if (cachedPrice && now - cacheTimestamp < CACHE_TTL) {
      return cachedPrice;
    }

    try {
      const response = await fetch(
        `${COINGECKO_URL}/simple/price?ids=stellar&vs_currencies=inr`
      );
      const data = await response.json() as { stellar: { inr: number } };
      cachedPrice = data.stellar.inr;
      cacheTimestamp = now;
      return cachedPrice;
    } catch (error) {
      console.error('[PriceService] CoinGecko fetch failed:', error);
      // Fallback to last known price or default
      return cachedPrice || 21.0;
    }
  }

  /**
   * Convert INR to XLM using current price.
   */
  static async inrToXlm(amountINR: number): Promise<{ xlm: number; price: number }> {
    const price = await this.getXlmPriceINR();
    return {
      xlm: Number((amountINR / price).toFixed(7)),
      price,
    };
  }

  /**
   * Convert XLM to INR using current price.
   */
  static async xlmToInr(amountXLM: number): Promise<{ inr: number; price: number }> {
    const price = await this.getXlmPriceINR();
    return {
      inr: Number((amountXLM * price).toFixed(2)),
      price,
    };
  }
}
