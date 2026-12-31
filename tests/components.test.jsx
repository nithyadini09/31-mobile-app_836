import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  SectionHeader,
  LoadingIndicator,
} from '../src/components';
import { Text } from 'react-native';

describe('Foundation Components', () => {
  it('renders AppButton and handles press', () => {
    const onPress = jest.fn();
    const { getByText } = render(<AppButton title="Start Audit" onPress={onPress} />);
    fireEvent.press(getByText('Start Audit'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders AppCard with children', () => {
    const { getByText } = render(
      <AppCard>
        <Text>Card Content</Text>
      </AppCard>
    );
    expect(getByText('Card Content')).toBeTruthy();
  });

  it('renders AppHeader with title and subtitle', () => {
    const { getByText } = render(
      <AppHeader title="HomeSafe Checklist" subtitle="Safety Hub" />
    );
    expect(getByText('HomeSafe Checklist')).toBeTruthy();
    expect(getByText('Safety Hub')).toBeTruthy();
  });

  it('renders SectionHeader', () => {
    const { getByText } = render(<SectionHeader title="Overview" />);
    expect(getByText('Overview')).toBeTruthy();
  });

  it('renders LoadingIndicator with message', () => {
    const { getByText } = render(<LoadingIndicator message="Checking..." />);
    expect(getByText('Checking...')).toBeTruthy();
  });
});
