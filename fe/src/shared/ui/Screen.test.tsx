import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Screen } from './Screen';

const metrics = { frame: { x: 0, y: 0, width: 360, height: 760 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

describe('Screen', () => {
  it('shows its title as a header with the content below', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <Screen title="Budgets" right={<Text>September</Text>}>
          <Text>content</Text>
        </Screen>
      </SafeAreaProvider>,
    );

    expect(screen.getByRole('header', { name: 'Budgets' })).toBeTruthy();
    expect(screen.getByText('September')).toBeTruthy();
    expect(screen.getByText('content')).toBeTruthy();
  });
});
