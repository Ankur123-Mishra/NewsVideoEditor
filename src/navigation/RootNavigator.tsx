import React from 'react';
import {NavigationContainer, DarkTheme} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {TemplatesScreen} from '../screens/Templates/TemplatesScreen';
import {VideoSelectionScreen} from '../screens/VideoSelection/VideoSelectionScreen';
import {EditorScreen} from '../screens/Editor/EditorScreen';
import {ProjectsScreen} from '../screens/Projects/ProjectsScreen';
import {ExportScreen} from '../screens/Export/ExportScreen';
import {FrameEditorScreen} from '../screens/FrameEditor/FrameEditorScreen';
import {NewsTextEditorScreen} from '../screens/NewsTextEditor/NewsTextEditorScreen';
// Preview & export screen is disabled; export now happens from the editor modal.
// import {FrameExportScreen} from '../screens/FrameExport/FrameExportScreen';
import {SettingsScreen} from '../screens/Settings/SettingsScreen';
import type {RootStackParamList} from '../types';
import {Colors} from '../constants/theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.background,
    card: Colors.backgroundElevated,
    text: Colors.textPrimary,
    border: Colors.border,
    primary: Colors.accent,
  },
};

export function RootNavigator() {
  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        initialRouteName="FrameEditor"
        screenOptions={{
          headerStyle: {backgroundColor: Colors.backgroundElevated},
          headerTintColor: Colors.textPrimary,
          headerTitleStyle: {fontWeight: '700'},
          contentStyle: {backgroundColor: Colors.background},
        }}>
        <Stack.Screen
          name="FrameEditor"
          component={FrameEditorScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="NewsTextEditor"
          component={NewsTextEditorScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="Templates"
          component={TemplatesScreen}
          options={{title: 'News Templates'}}
        />
        <Stack.Screen
          name="VideoSelection"
          component={VideoSelectionScreen}
          options={{title: 'Select Video'}}
        />
        <Stack.Screen
          name="Editor"
          component={EditorScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="Projects"
          component={ProjectsScreen}
          options={{title: 'My Projects'}}
        />
        <Stack.Screen
          name="Export"
          component={ExportScreen}
          options={{title: 'Export'}}
        />
        {/* Preview & Export screen commented out
        <Stack.Screen
          name="FrameExport"
          component={FrameExportScreen}
          options={{title: 'Preview & Export'}}
        />
        */}
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{title: 'Settings'}}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
