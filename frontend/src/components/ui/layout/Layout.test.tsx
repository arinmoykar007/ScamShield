import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import {
  AuthPanels,
  CardGroup,
  ContentArea,
  Grid,
  PageHeader,
  Row,
  Section,
  Stack,
} from './Layout';
import { LayoutGallery } from '../../../pages/design-system/LayoutGallery';

it('preserves nested regions, heading language and keyboard source order', async () => {
  const user = userEvent.setup();
  render(
    <ContentArea label="Workspace">
      <PageHeader title="পর্যালোচনা" lang="bn" actions={<button>First</button>} />
      <Section title="Records">
        <Grid>
          <CardGroup>
            <Stack>
              <Row>
                <button>Second</button>
              </Row>
            </Stack>
          </CardGroup>
        </Grid>
      </Section>
    </ContentArea>,
  );
  await user.tab();
  expect(screen.getByRole('region', { name: 'Workspace' })).toHaveFocus();
  expect(screen.getByRole('heading', { level: 2 }).closest('[lang]')).toHaveAttribute('lang', 'bn');
  await user.tab();
  expect(screen.getByText('First')).toHaveFocus();
  await user.tab();
  expect(within(screen.getByRole('region', { name: 'Records' })).getByText('Second')).toHaveFocus();
});
it('keeps the brand outside the authentication form constraint', () => {
  render(
    <AuthPanels brand="Sample">
      <form aria-label="Demo" />
    </AuthPanels>,
  );
  const panel = screen.getByRole('form').closest('[data-container=auth]');
  expect(panel).toBeTruthy();
  expect(panel).not.toContainElement(screen.getByText('Sample'));
});
it('connects table actions to confirmation, focus return and dismissible simulated feedback', async () => {
  const user = userEvent.setup();
  render(<LayoutGallery />);
  const trigger = screen.getAllByRole('button', { name: /View details SS-/ })[0];
  await user.click(trigger);
  const dialog = screen.getByRole('dialog');
  await user.click(within(dialog).getByText('Acknowledge'));
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.click(screen.getByRole('button', { name: /Dismiss View details/ }));
  expect(screen.queryByText(/No data was changed/)).toBeNull();
});
it('retains collapsed navigation through error recovery and restores the chart and table', async () => {
  const user = userEvent.setup();
  render(<LayoutGallery />);
  await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
  await user.click(screen.getByRole('combobox', { name: 'Content state' }));
  await user.click(screen.getByRole('option', { name: 'Error' }));
  expect(screen.queryByRole('table')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  expect(screen.getByRole('group', { name: 'Dashboard example' })).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
  expect(screen.getByRole('table')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Daily scan counts' })).toBeInTheDocument();
});
