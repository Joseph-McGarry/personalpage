import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import RootLayout, { metadata } from './layout';

vi.mock('next/font/google', () => ({ Inter: () => ({ variable: 'font-inter-var' }) }));
vi.mock('@vercel/analytics/next', () => ({ Analytics: () => <i data-analytics /> }));
vi.mock('@vercel/speed-insights/next', () => ({ SpeedInsights: () => <i data-speed-insights /> }));
vi.mock('./globals.css', () => ({}));

describe('RootLayout', () => {
  const html = renderToStaticMarkup(
    <RootLayout>
      <p>page content</p>
    </RootLayout>,
  );

  it('renders an English, dark-themed document around the page', () => {
    expect(html).toMatch(/^<html lang="en" class="dark">/);
    expect(html).toContain('<p>page content</p>');
  });

  it('applies the font variable and theme tokens to the body', () => {
    expect(html).toMatch(/<body class="font-inter-var bg-background text-foreground antialiased">/);
  });

  it('wires up favicons and the theme color', () => {
    expect(html).toContain('href="/images/icon.ico"');
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain('<meta name="theme-color" content="#0a0a0a"/>');
  });

  it('includes Vercel analytics and speed insights', () => {
    expect(html).toContain('data-analytics');
    expect(html).toContain('data-speed-insights');
  });

  it('sets default metadata', () => {
    expect(metadata).toEqual({ title: 'Joseph McGarry', description: 'GraphQL API Engineer' });
  });
});
