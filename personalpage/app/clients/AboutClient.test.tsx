import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import AboutClient from './AboutClient';

describe('<AboutClient />', () => {
  it('loads the About section on the client', async () => {
    render(<AboutClient />);
    expect(await screen.findByText('Woofie')).toBeInTheDocument();
  });
});
