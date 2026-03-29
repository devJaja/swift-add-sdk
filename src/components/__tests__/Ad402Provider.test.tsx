import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Ad402Provider, useAd402Context, useAd402Config, useAd402Api } from '../Ad402Provider';

const VALID_WALLET = '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6';

const ConsumerComponent = () => {
  const { config, apiBaseUrl } = useAd402Context();
  return (
    <div>
      <span data-testid="website-id">{config.websiteId}</span>
      <span data-testid="api-url">{apiBaseUrl}</span>
      <span data-testid="wallet">{config.walletAddress}</span>
      <span data-testid="network">{config.payment?.defaultNetwork}</span>
    </div>
  );
};

describe('Ad402Provider', () => {
  it('renders children when config is valid', () => {
    render(
      <Ad402Provider config={{ websiteId: 'site-1', walletAddress: VALID_WALLET }}>
        <div>child content</div>
      </Ad402Provider>
    );
    expect(screen.getByText('child content')).toBeInTheDocument();
  });

  it('provides config values via context', () => {
    render(
      <Ad402Provider config={{ websiteId: 'site-1', walletAddress: VALID_WALLET }}>
        <ConsumerComponent />
      </Ad402Provider>
    );
    expect(screen.getByTestId('website-id')).toHaveTextContent('site-1');
    expect(screen.getByTestId('wallet')).toHaveTextContent(VALID_WALLET);
  });

  it('defaults apiBaseUrl to https://ad402.io', () => {
    render(
      <Ad402Provider config={{ websiteId: 'site-1', walletAddress: VALID_WALLET }}>
        <ConsumerComponent />
      </Ad402Provider>
    );
    expect(screen.getByTestId('api-url')).toHaveTextContent('https://ad402.io');
  });

  it('uses provided apiBaseUrl', () => {
    render(
      <Ad402Provider config={{ websiteId: 'site-1', walletAddress: VALID_WALLET, apiBaseUrl: 'https://custom.api' }}>
        <ConsumerComponent />
      </Ad402Provider>
    );
    expect(screen.getByTestId('api-url')).toHaveTextContent('https://custom.api');
  });

  it('defaults payment network to polygon', () => {
    render(
      <Ad402Provider config={{ websiteId: 'site-1', walletAddress: VALID_WALLET }}>
        <ConsumerComponent />
      </Ad402Provider>
    );
    expect(screen.getByTestId('network')).toHaveTextContent('polygon');
  });

  it('shows config error when websiteId is missing', () => {
    render(
      <Ad402Provider config={{ websiteId: '', walletAddress: VALID_WALLET }}>
        <div>child</div>
      </Ad402Provider>
    );
    expect(screen.getByText(/websiteId is required/i)).toBeInTheDocument();
    expect(screen.queryByText('child')).not.toBeInTheDocument();
  });

  it('shows config error when walletAddress is missing', () => {
    render(
      <Ad402Provider config={{ websiteId: 'site-1', walletAddress: '' }}>
        <div>child</div>
      </Ad402Provider>
    );
    expect(screen.getByText(/walletAddress is required/i)).toBeInTheDocument();
  });

  it('shows config error when walletAddress is invalid', () => {
    render(
      <Ad402Provider config={{ websiteId: 'site-1', walletAddress: 'not-an-address' }}>
        <div>child</div>
      </Ad402Provider>
    );
    expect(screen.getByText(/valid Ethereum address/i)).toBeInTheDocument();
  });

  it('throws when useAd402Context is used outside provider', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<ConsumerComponent />)).toThrow(
      'useAd402Context must be used within an Ad402Provider'
    );
    spy.mockRestore();
  });
});

describe('useAd402Config', () => {
  it('returns the config object', () => {
    const ConfigConsumer = () => {
      const config = useAd402Config();
      return <span data-testid="id">{config.websiteId}</span>;
    };
    render(
      <Ad402Provider config={{ websiteId: 'cfg-site', walletAddress: VALID_WALLET }}>
        <ConfigConsumer />
      </Ad402Provider>
    );
    expect(screen.getByTestId('id')).toHaveTextContent('cfg-site');
  });
});

describe('useAd402Api', () => {
  it('returns the apiBaseUrl', () => {
    const ApiConsumer = () => {
      const url = useAd402Api();
      return <span data-testid="url">{url}</span>;
    };
    render(
      <Ad402Provider config={{ websiteId: 'site-1', walletAddress: VALID_WALLET, apiBaseUrl: 'https://my.api' }}>
        <ApiConsumer />
      </Ad402Provider>
    );
    expect(screen.getByTestId('url')).toHaveTextContent('https://my.api');
  });
});
