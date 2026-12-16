import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MobileAppProvider, useMobileApp } from './src/context/MobileAppContext';
import { RootNavigator } from './src/navigation/RootNavigator';

const AppShell: React.FC = () => {
  const { theme } = useMobileApp();
  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'light'} />
      <RootNavigator />
    </>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <MobileAppProvider>
        <AppShell />
      </MobileAppProvider>
    </SafeAreaProvider>
  );
}
