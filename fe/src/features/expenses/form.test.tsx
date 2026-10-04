import { screen } from '@testing-library/react-native';
import { toIsoDate } from '@/shared/format';
import { openApp } from '@/test/render';

const saved = { id: 9, categoryId: 1, amount: '45000.00', date: '2026-09-01', note: null };

describe('adding an expense', () => {
  const openForm = async (routes: Parameters<typeof openApp>[0]) => {
    const context = await openApp(routes);
    await context.user.press(screen.getByRole('button', { name: 'Add expense' }));
    await screen.findByRole('header', { name: 'New expense' });
    await screen.findByRole('button', { name: 'Food' });
    return context;
  };

  const save = () => screen.getByRole('button', { name: 'Save expense' });

  it('stays disabled until there is an amount and a category', async () => {
    const { user } = await openForm({});
    expect(save()).toBeDisabled();
    await user.type(screen.getByLabelText('Amount in rupiah'), '45000');
    expect(save()).toBeDisabled();
    await user.press(screen.getByRole('button', { name: 'Food' }));
    expect(save()).toBeEnabled();
  });

  it('groups digits while typing, sends a plain amount and closes', async () => {
    const { calls, user } = await openForm({ 'POST /expenses': () => ({ status: 201, data: saved }) });

    await user.type(screen.getByLabelText('Amount in rupiah'), '45000');
    expect(screen.getByLabelText('Amount in rupiah').props.value).toBe('45.000');
    await user.press(screen.getByRole('button', { name: 'Food' }));
    await user.press(save());

    expect(await screen.findByRole('header', { name: 'Overview' })).toBeTruthy();
    expect(calls['POST /expenses']?.[0]?.body).toEqual({
      categoryId: 1,
      amount: '45000',
      date: toIsoDate(new Date()),
      note: null,
    });
  });

  it('keeps the form and shows server errors', async () => {
    const { user } = await openForm({
      'POST /expenses': () => ({
        status: 422,
        code: 'ERR_VALIDATION',
        fields: { amount: 'Enter an amount above zero.' },
      }),
    });
    await user.type(screen.getByLabelText('Amount in rupiah'), '5');
    await user.press(screen.getByRole('button', { name: 'Food' }));
    await user.press(save());

    expect(await screen.findByText('Enter an amount above zero.')).toBeTruthy();
    expect(screen.getByLabelText('Amount in rupiah').props.value).toBe('5');
  });

  it('creates a category and selects it', async () => {
    const pets = { id: 7, name: 'Pets', color: '#3E8FB0', isPredefined: false };
    let created = false;
    const { calls, user } = await openForm({
      'POST /categories': () => {
        created = true;
        return { status: 201, data: pets };
      },
      'GET /categories': () => ({ data: created ? [pets] : [{ ...pets, id: 1, name: 'Food' }] }),
    });

    await user.press(screen.getByRole('button', { name: 'New category' }));
    await user.type(screen.getByLabelText('Category name'), 'Pets');
    await user.press(screen.getByRole('button', { name: 'Blue colour' }));
    await user.press(screen.getByRole('button', { name: 'Add category' }));

    const chip = await screen.findByRole('button', { name: 'Pets' });
    expect(chip).toBeSelected();
    expect(calls['POST /categories']?.[0]?.body).toEqual({ name: 'Pets', color: '#3E8FB0' });
  });
});
