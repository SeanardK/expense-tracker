import { render, screen, userEvent } from '@testing-library/react-native';
import { forgetSession } from '@/shared/api';
import { saveRefreshToken } from '@/shared/tokenStorage';
import App from '../../App';
import { mockApi, session, type Routes } from './server';

export const categories = [
  { id: 1, name: 'Food', color: '#E07A3F', isPredefined: true },
  { id: 2, name: 'Transport', color: '#3E8FB0', isPredefined: true },
];

export async function openApp(routes: Routes) {
  await forgetSession();
  await saveRefreshToken('refresh-0');
  const calls = mockApi({
    'POST /auth/refresh': () => ({ data: session() }),
    'GET /categories': () => ({ data: categories }),
    ...routes,
  });
  const user = userEvent.setup();
  await render(<App />);
  await screen.findByRole('header', { name: 'Overview' });
  return { calls, user };
}
