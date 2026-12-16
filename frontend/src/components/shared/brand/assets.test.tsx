/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import manifest from '../../../../../docs/ASSET_MANIFEST.json';
import { icons, type IconName } from './icons';
import { illustrations, logos } from './artwork';
import { BrandLogo, type LogoVariant } from './BrandLogo';
import { Icon } from './Icon';
import { Illustration, type IllustrationName } from './Illustration';
import Foundations from '../../../pages/design-system/Foundations';

it('maps the 88 manifest entries exactly once', () => {
  const paths = Object.entries({ icons, logos, illustrations }).flatMap(([category, items]) =>
    Object.keys(items).map((name) => 'frontend/src/assets/' + category + '/' + name + '.svg'),
  );
  expect(paths).toHaveLength(88);
  expect(paths.sort()).toEqual(manifest.assets.map((a) => a.proposedPath).sort());
  expect(new Set(manifest.assets.map((a) => a.nodeId)).size).toBe(88);
});

it('preserves export hashes, dimensions and static SVG content', () => {
  for (const a of manifest.assets) {
    const bytes = readFileSync('../' + a.proposedPath);
    expect(createHash('sha256').update(bytes).digest('hex'), a.proposedPath).toBe(a.sha256);
    const source = bytes.toString();
    const root = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    expect(root.localName).toBe('svg');
    expect(['width', 'height', 'viewBox'].map((key) => root.getAttribute(key))).toEqual([
      a.exportWidth,
      a.exportHeight,
      a.viewBox,
    ]);
    expect(source).not.toMatch(/<!|<\?|\son\w+=|href=|javascript:|url\((?!#)/i);
    expect(root.querySelector(':not(path,g,mask,clipPath,defs,rect)')).toBeNull();
  }
});

it('renders each lockup and the symbol with an accessible name or as decoration', () => {
  for (const variant of Object.keys(logos) as LogoVariant[]) {
    const { unmount } = render(<BrandLogo variant={variant} />);
    expect(screen.getByRole('img', { name: /ScamShield/ })).toHaveAttribute('src', logos[variant]);
    unmount();
  }
  render(<BrandLogo variant="symbol" decorative />);
  expect(screen.queryByRole('img')).toBeNull();
});

it('keeps 12 illustrations at 240 by 180 with caller-provided alternatives', () => {
  for (const name of Object.keys(illustrations) as IllustrationName[]) {
    const { unmount } = render(<Illustration name={name} alt="Example description" />);
    const image = screen.getByRole('img', { name: 'Example description' });
    expect(image).toHaveAttribute('src', illustrations[name]);
    expect(image).toHaveAttribute('width', '240');
    expect(image).toHaveAttribute('height', '180');
    unmount();
  }
  render(<Illustration name="Education" alt="" />);
  expect(screen.queryByRole('img')).toBeNull();
});

it('keeps both icon implementations accessible and preserves fallback paths', () => {
  const names = Object.keys(icons) as IconName[];
  expect(names.filter((n) => typeof icons[n] !== 'string')).toHaveLength(11);
  for (const name of names) {
    const { unmount } = render(<Icon name={name} label={name} />);
    const svg = screen.getByRole('img', { name });
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg).toHaveAttribute('width', '20');
    const source = icons[name];
    if (typeof source === 'string') {
      const original = new DOMParser().parseFromString(source, 'image/svg+xml');
      expect(original.querySelector('svg > :not(path)')).toBeNull();
      const data = (node: ParentNode) =>
        Array.from(node.querySelectorAll('path'), (p) => p.getAttribute('d'));
      expect(data(svg).length).toBeGreaterThan(0);
      expect(data(svg)).toEqual(data(original));
    }
    unmount();
  }
});

it('opens the collection and changes all decorative icons by keyboard', async () => {
  const user = userEvent.setup();
  const { container } = render(<Foundations />);
  screen.getByRole('button', { name: /Assets/ }).focus();
  await user.keyboard('{Enter}');
  expect(container.querySelectorAll('[data-asset]')).toHaveLength(88);
  for (const size of [16, 20, 24, 32]) {
    await user.tab();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: size + ' px' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      container.querySelectorAll(
        '.icon-grid svg[aria-hidden="true"][width="' + size + '"][height="' + size + '"]',
      ),
    ).toHaveLength(68);
  }
});
