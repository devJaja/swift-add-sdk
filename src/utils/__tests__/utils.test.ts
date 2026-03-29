import {
  formatPrice,
  formatTimeRemaining,
  generateCheckoutUrl,
  generateUploadUrl,
  validateConfig,
  isValidUrl,
  isValidColor,
  isValidWalletAddress,
  createDefaultConfig,
  generateSlotId,
  fetchAdData,
  fetchQueueInfo,
} from '../index';

const VALID_WALLET = '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6';

// ─── formatPrice ────────────────────────────────────────────────────────────

describe('formatPrice', () => {
  it('formats price with default USDC currency', () => {
    expect(formatPrice('0.25')).toBe('0.25 USDC');
  });

  it('formats price with custom currency', () => {
    expect(formatPrice('1.5', 'ETH')).toBe('1.50 ETH');
  });

  it('returns raw price for sub-cent values', () => {
    expect(formatPrice('0.001')).toBe('0.001 USDC');
  });

  it('returns raw price string without currency for non-numeric input', () => {
    expect(formatPrice('abc')).toBe('abc');
  });
});

// ─── formatTimeRemaining ─────────────────────────────────────────────────────

describe('formatTimeRemaining', () => {
  it('returns "Expired" for past timestamps', () => {
    expect(formatTimeRemaining(Date.now() - 1000)).toBe('Expired');
  });

  it('formats minutes correctly', () => {
    const result = formatTimeRemaining(Date.now() + 10 * 60 * 1000);
    expect(result).toBe('10m');
  });

  it('formats hours and minutes correctly', () => {
    const result = formatTimeRemaining(Date.now() + (2 * 60 + 30) * 60 * 1000);
    expect(result).toBe('2h 30m');
  });

  it('formats days and hours correctly', () => {
    const result = formatTimeRemaining(Date.now() + (3 * 24 + 5) * 60 * 60 * 1000);
    expect(result).toBe('3d 5h');
  });
});

// ─── generateCheckoutUrl ─────────────────────────────────────────────────────

describe('generateCheckoutUrl', () => {
  it('generates a URL with all required params', () => {
    const url = generateCheckoutUrl('slot-1', '0.25', 'banner', 'site-1', VALID_WALLET);
    expect(url).toContain('https://ad402.io/checkout');
    expect(url).toContain('slotId=slot-1');
    expect(url).toContain('price=0.25');
    expect(url).toContain('size=banner');
    expect(url).toContain('websiteId=site-1');
  });

  it('uses custom apiBaseUrl', () => {
    const url = generateCheckoutUrl('slot-1', '0.25', 'banner', 'site-1', VALID_WALLET, 'https://custom.api');
    expect(url).toContain('https://custom.api/checkout');
  });

  it('includes additional params', () => {
    const url = generateCheckoutUrl('slot-1', '0.25', 'banner', 'site-1', VALID_WALLET, 'https://ad402.io', { ref: 'test' });
    expect(url).toContain('ref=test');
  });
});

// ─── generateUploadUrl ───────────────────────────────────────────────────────

describe('generateUploadUrl', () => {
  it('generates an upload URL', () => {
    const url = generateUploadUrl('slot-1', '0.25', 'banner', 'site-1', VALID_WALLET);
    expect(url).toContain('https://ad402.io/upload');
    expect(url).toContain('slotId=slot-1');
  });
});

// ─── isValidUrl ──────────────────────────────────────────────────────────────

describe('isValidUrl', () => {
  it('returns true for valid URLs', () => {
    expect(isValidUrl('https://ad402.io')).toBe(true);
    expect(isValidUrl('http://localhost:3000')).toBe(true);
  });

  it('returns false for invalid URLs', () => {
    expect(isValidUrl('not-a-url')).toBe(false);
    expect(isValidUrl('')).toBe(false);
  });
});

// ─── isValidColor ────────────────────────────────────────────────────────────

describe('isValidColor', () => {
  it('returns true for valid hex colors', () => {
    expect(isValidColor('#000000')).toBe(true);
    expect(isValidColor('#fff')).toBe(true);
    expect(isValidColor('#1A2B3C')).toBe(true);
  });

  it('returns false for invalid colors', () => {
    expect(isValidColor('red')).toBe(false);
    expect(isValidColor('#gggggg')).toBe(false);
    expect(isValidColor('')).toBe(false);
  });
});

// ─── isValidWalletAddress ────────────────────────────────────────────────────

describe('isValidWalletAddress', () => {
  it('returns true for valid Ethereum addresses', () => {
    expect(isValidWalletAddress(VALID_WALLET)).toBe(true);
    expect(isValidWalletAddress('0x' + 'a'.repeat(40))).toBe(true);
  });

  it('returns false for invalid addresses', () => {
    expect(isValidWalletAddress('0x123')).toBe(false);
    expect(isValidWalletAddress('not-an-address')).toBe(false);
    expect(isValidWalletAddress('')).toBe(false);
  });
});

// ─── createDefaultConfig ─────────────────────────────────────────────────────

describe('createDefaultConfig', () => {
  it('creates config with required fields', () => {
    const config = createDefaultConfig('site-1', VALID_WALLET);
    expect(config.websiteId).toBe('site-1');
    expect(config.walletAddress).toBe(VALID_WALLET);
    expect(config.apiBaseUrl).toBe('https://ad402.io');
  });

  it('applies overrides', () => {
    const config = createDefaultConfig('site-1', VALID_WALLET, { apiBaseUrl: 'https://custom.api' });
    expect(config.apiBaseUrl).toBe('https://custom.api');
  });

  it('sets recipientAddress to walletAddress', () => {
    const config = createDefaultConfig('site-1', VALID_WALLET);
    expect(config.payment?.recipientAddress).toBe(VALID_WALLET);
  });

  it('includes default theme', () => {
    const config = createDefaultConfig('site-1', VALID_WALLET);
    expect(config.theme?.primaryColor).toBe('#000000');
    expect(config.theme?.borderRadius).toBe(0);
  });
});

// ─── validateConfig ──────────────────────────────────────────────────────────

describe('validateConfig', () => {
  it('returns no errors for valid config', () => {
    const errors = validateConfig({ websiteId: 'site-1', walletAddress: VALID_WALLET });
    expect(errors).toHaveLength(0);
  });

  it('returns error for missing websiteId', () => {
    const errors = validateConfig({ websiteId: '', walletAddress: VALID_WALLET });
    expect(errors.some(e => e.code === 'MISSING_WEBSITE_ID')).toBe(true);
  });

  it('returns error for missing walletAddress', () => {
    const errors = validateConfig({ websiteId: 'site-1', walletAddress: '' });
    expect(errors.some(e => e.code === 'MISSING_WALLET_ADDRESS')).toBe(true);
  });

  it('returns error for invalid walletAddress', () => {
    const errors = validateConfig({ websiteId: 'site-1', walletAddress: 'bad-address' });
    expect(errors.some(e => e.code === 'INVALID_WALLET_ADDRESS')).toBe(true);
  });

  it('returns error for invalid apiBaseUrl', () => {
    const errors = validateConfig({ websiteId: 'site-1', walletAddress: VALID_WALLET, apiBaseUrl: 'not-a-url' });
    expect(errors.some(e => e.code === 'INVALID_API_URL')).toBe(true);
  });

  it('returns error for invalid primaryColor', () => {
    const errors = validateConfig({ websiteId: 'site-1', walletAddress: VALID_WALLET, theme: { primaryColor: 'red' } });
    expect(errors.some(e => e.code === 'INVALID_PRIMARY_COLOR')).toBe(true);
  });
});

// ─── generateSlotId ──────────────────────────────────────────────────────────

describe('generateSlotId', () => {
  it('generates a unique ID with default prefix', () => {
    const id = generateSlotId();
    expect(id).toMatch(/^slot-\d+-[a-z0-9]+$/);
  });

  it('uses custom prefix', () => {
    const id = generateSlotId('header');
    expect(id).toMatch(/^header-/);
  });

  it('generates unique IDs on each call', () => {
    const ids = new Set(Array.from({ length: 10 }, () => generateSlotId()));
    expect(ids.size).toBe(10);
  });
});

// ─── fetchAdData ─────────────────────────────────────────────────────────────

describe('fetchAdData', () => {
  afterEach(() => jest.restoreAllMocks());

  it('returns parsed ad data on success', async () => {
    const mockData = { hasAd: true, contentUrl: 'https://example.com/ad.png' };
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    } as any);

    const result = await fetchAdData('slot-1');
    expect(result).toEqual(mockData);
    expect(fetch).toHaveBeenCalledWith('https://ad402.io/api/ads/slot-1');
  });

  it('throws on non-ok response', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 404 } as any);
    await expect(fetchAdData('slot-1')).rejects.toThrow('Failed to fetch ad data: 404');
  });

  it('uses custom apiBaseUrl', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ hasAd: false }),
    } as any);

    await fetchAdData('slot-1', 'https://custom.api');
    expect(fetch).toHaveBeenCalledWith('https://custom.api/api/ads/slot-1');
  });
});

// ─── fetchQueueInfo ──────────────────────────────────────────────────────────

describe('fetchQueueInfo', () => {
  afterEach(() => jest.restoreAllMocks());

  it('returns parsed queue info on success', async () => {
    const mockData = { slotId: 'slot-1', position: 1, totalInQueue: 3, isAvailable: false };
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    } as any);

    const result = await fetchQueueInfo('slot-1');
    expect(result).toEqual(mockData);
    expect(fetch).toHaveBeenCalledWith('https://ad402.io/api/queue-info/slot-1');
  });

  it('throws on non-ok response', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 } as any);
    await expect(fetchQueueInfo('slot-1')).rejects.toThrow('Failed to fetch queue info: 500');
  });
});
