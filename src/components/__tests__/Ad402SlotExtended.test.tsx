import React from 'react';
import { render, screen, act, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Ad402Slot } from '../Ad402Slot';
import { Ad402Provider } from '../Ad402Provider';
import * as utils from '../../utils';

jest.mock('../../utils', () => ({
  ...jest.requireActual('../../utils'),
  retryAsync: jest.fn(),
}));

const VALID_WALLET = '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6';

const mockConfig = {
  websiteId: 'test-site',
  walletAddress: VALID_WALLET,
  apiBaseUrl: 'https://test.ad402.io',
  theme: {
    primaryColor: '#000000',
    backgroundColor: '#ffffff',
    textColor: '#000000',
    borderColor: '#e5e5e5',
  },
};

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <Ad402Provider config={mockConfig}>{children}</Ad402Provider>
);

const mockFetchSuccess = (adData: object, queueData = { totalInQueue: 0, isAvailable: true }) => {
  (utils.retryAsync as jest.Mock).mockResolvedValue({
    json: () => Promise.resolve(adData),
  });
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(queueData),
  } as any);
};

beforeEach(() => jest.clearAllMocks());

// ─── Loading state ────────────────────────────────────────────────────────────

describe('Ad402Slot – loading state', () => {
  it('renders loading component initially', () => {
    (utils.retryAsync as jest.Mock).mockImplementation(() => new Promise(() => {}));
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) } as any);

    render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" /></Wrapper>);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders custom loading component', () => {
    (utils.retryAsync as jest.Mock).mockImplementation(() => new Promise(() => {}));
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) } as any);

    render(
      <Wrapper>
        <Ad402Slot slotId="s1" size="banner" price="0.10" loadingComponent={<div>Custom Loading</div>} />
      </Wrapper>
    );
    expect(screen.getByText('Custom Loading')).toBeInTheDocument();
  });
});

// ─── Empty slot ───────────────────────────────────────────────────────────────

describe('Ad402Slot – empty slot', () => {
  it('renders empty slot UI when no ad is active', async () => {
    mockFetchSuccess({ hasAd: false });

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.25" /></Wrapper>);
    });

    expect(screen.getByText(/Ad Slot: s1/)).toBeInTheDocument();
    expect(screen.getByText(/0.25 USDC/)).toBeInTheDocument();
  });

  it('renders custom empty slot component', async () => {
    mockFetchSuccess({ hasAd: false });

    await act(async () => {
      render(
        <Wrapper>
          <Ad402Slot slotId="s1" size="banner" price="0.10" emptySlotComponent={<div>Buy This Space</div>} />
        </Wrapper>
      );
    });

    expect(screen.getByText('Buy This Space')).toBeInTheDocument();
  });

  it('shows queue count when slot is occupied', async () => {
    mockFetchSuccess({ hasAd: false }, { totalInQueue: 3, isAvailable: false });

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" /></Wrapper>);
    });

    expect(screen.getByText('3 in queue')).toBeInTheDocument();
  });

  it('calls onSlotClick when empty slot is clicked', async () => {
    mockFetchSuccess({ hasAd: false });
    const onSlotClick = jest.fn();

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" onSlotClick={onSlotClick} /></Wrapper>);
    });

    fireEvent.click(screen.getByText(/Ad Slot: s1/).closest('div')!);
    expect(onSlotClick).toHaveBeenCalledWith('s1');
  });

  it('does not call onSlotClick when clickable is false', async () => {
    mockFetchSuccess({ hasAd: false });
    const onSlotClick = jest.fn();

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" clickable={false} onSlotClick={onSlotClick} /></Wrapper>);
    });

    fireEvent.click(screen.getByText(/Ad Slot: s1/).closest('div')!);
    expect(onSlotClick).not.toHaveBeenCalled();
  });
});

// ─── Ad display ───────────────────────────────────────────────────────────────

describe('Ad402Slot – ad display', () => {
  it('renders ad image when ad is active', async () => {
    mockFetchSuccess({ hasAd: true, contentUrl: 'https://example.com/ad.png' });

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" /></Wrapper>);
    });

    const img = screen.getByRole('img', { name: /advertisement/i });
    expect(img).toHaveAttribute('src', 'https://example.com/ad.png');
  });

  it('calls onAdLoad when ad data is loaded', async () => {
    const adData = { hasAd: true, contentUrl: 'https://example.com/ad.png' };
    mockFetchSuccess(adData);
    const onAdLoad = jest.fn();

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" onAdLoad={onAdLoad} /></Wrapper>);
    });

    expect(onAdLoad).toHaveBeenCalledWith(expect.objectContaining({ hasAd: true }));
  });

  it('shows book-next-slot button when ad is active and clickable', async () => {
    mockFetchSuccess({ hasAd: true, contentUrl: 'https://example.com/ad.png' });

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" /></Wrapper>);
    });

    const btn = screen.getByRole('button', { name: '+' });
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveAttribute('title', 'Book next slot');
  });

  it('shows queue count on book button when queue exists', async () => {
    mockFetchSuccess(
      { hasAd: true, contentUrl: 'https://example.com/ad.png' },
      { totalInQueue: 5, isAvailable: false }
    );

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" /></Wrapper>);
    });

    const btn = screen.getByRole('button', { name: '5' });
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveAttribute('title', 'Book next slot (5 in queue)');
  });

  it('falls back to empty slot when image fails to load', async () => {
    mockFetchSuccess({ hasAd: true, contentUrl: 'https://example.com/ad.png' });

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" /></Wrapper>);
    });

    const img = screen.getByRole('img');
    await act(async () => {
      fireEvent.error(img);
    });

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

// ─── Error state ──────────────────────────────────────────────────────────────

describe('Ad402Slot – error state', () => {
  it('renders custom error component', async () => {
    (utils.retryAsync as jest.Mock).mockRejectedValue(new Error('fail'));
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) } as any);

    await act(async () => {
      render(
        <Wrapper>
          <Ad402Slot slotId="s1" size="banner" price="0.10" errorComponent={<div>Custom Error</div>} />
        </Wrapper>
      );
    });

    expect(screen.getByText('Custom Error')).toBeInTheDocument();
  });

  it('calls onAdError callback on failure', async () => {
    (utils.retryAsync as jest.Mock).mockRejectedValue(new Error('network fail'));
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) } as any);
    const onAdError = jest.fn();

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" onAdError={onAdError} /></Wrapper>);
    });

    expect(onAdError).toHaveBeenCalledWith(expect.any(Error));
  });

  it('calls onError callback with Ad402Error on failure', async () => {
    (utils.retryAsync as jest.Mock).mockRejectedValue(new Error('api fail'));
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) } as any);
    const onError = jest.fn();

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.10" onError={onError} /></Wrapper>);
    });

    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ type: expect.any(String), message: expect.any(String) })
    );
  });
});

// ─── Data attributes ──────────────────────────────────────────────────────────

describe('Ad402Slot – data attributes', () => {
  it('sets data attributes on the slot element', async () => {
    mockFetchSuccess({ hasAd: false });

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" size="banner" price="0.25" category="tech" /></Wrapper>);
    });

    const slot = document.querySelector('[data-slot-id="s1"]');
    expect(slot).toBeInTheDocument();
    expect(slot).toHaveAttribute('data-size', 'banner');
    expect(slot).toHaveAttribute('data-price', '0.25');
    expect(slot).toHaveAttribute('data-category', 'tech');
    expect(slot).toHaveAttribute('data-website-id', 'test-site');
  });
});

// ─── Custom dimensions ────────────────────────────────────────────────────────

describe('Ad402Slot – custom dimensions', () => {
  it('applies custom width and height', async () => {
    mockFetchSuccess({ hasAd: false });

    await act(async () => {
      render(
        <Wrapper>
          <Ad402Slot slotId="s1" size="banner" price="0.10" dimensions={{ width: 600, height: 100 }} />
        </Wrapper>
      );
    });

    const slot = document.querySelector('.ad402-slot') as HTMLElement;
    expect(slot?.style.width).toBe('600px');
    expect(slot?.style.height).toBe('100px');
  });
});

// ─── Default slot click (window.open) ────────────────────────────────────────

describe('Ad402Slot – default slot click', () => {
  it('opens checkout URL when no onSlotClick is provided', async () => {
    mockFetchSuccess({ hasAd: false });
    const openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);

    await act(async () => {
      render(<Wrapper><Ad402Slot slotId="s1" price="0.25" size="banner" /></Wrapper>);
    });

    fireEvent.click(screen.getByText(/Ad Slot: s1/).closest('div')!);
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining('/checkout'),
      '_blank'
    );
    openSpy.mockRestore();
  });
});
