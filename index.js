/**
 * @format
 */

import { AppRegistry, LogBox } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

LogBox.ignoreLogs([
  'Non-serializable values were found in the navigation state',
]);

const defaultHandler = ErrorUtils.getGlobalHandler?.();
ErrorUtils.setGlobalHandler((error, isFatal) => {
  console.warn(isFatal ? 'Fatal JS error' : 'JS error', error);
  if (typeof defaultHandler === 'function') {
    defaultHandler(error, isFatal);
  }
});

AppRegistry.registerComponent(appName, () => App);
