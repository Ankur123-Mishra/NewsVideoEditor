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
import {MediaLibraryPickerHost} from './src/components/gallery/MediaLibraryPicker';

function App() {
  useEffect(() => {
    ensureAppFolders().catch(() => undefined);
  }, []);

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <RootNavigator />
        <MediaLibraryPickerHost />
      </SafeAreaProvider>
    </Provider>
  );
}

export default App;
