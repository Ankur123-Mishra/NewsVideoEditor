/**
 * News Editor – offline professional news video editor
 * @format
 */

import React, {useEffect} from 'react';
import {StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {Provider} from 'react-redux';
import {RootNavigator} from './src/navigation/RootNavigator';
import {store} from './src/store';
import {ensureAppFolders} from './src/services/storage/fileStorage';
import {Colors} from './src/constants/theme';

function App() {
  useEffect(() => {
    ensureAppFolders().catch(() => undefined);
  }, []);

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <RootNavigator />
      </SafeAreaProvider>
    </Provider>
  );
}

export default App;
