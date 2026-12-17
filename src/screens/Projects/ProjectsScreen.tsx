import React, {useCallback} from 'react';
import {Alert, FlatList, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ProjectListItem} from '../../components/home/ProjectListItem';
import {EmptyState} from '../../components/common/EmptyState';
import {useAppDispatch, useAppSelector} from '../../hooks/redux';
import {
  deleteProject,
  duplicateProject,
  loadProjects,
  setActiveProject,
} from '../../store/slices/projectsSlice';
import type {RootStackParamList} from '../../types';
import {Colors, Spacing} from '../../constants/theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Projects'>;

export function ProjectsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const dispatch = useAppDispatch();
  const projects = useAppSelector(s => s.projects.items);

  useFocusEffect(
    useCallback(() => {
      dispatch(loadProjects());
    }, [dispatch]),
  );

  return (
    <View style={[styles.root, {paddingBottom: insets.bottom}]}>
      <FlatList
        data={projects}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            title="No saved projects"
            subtitle="Create a project from the home screen templates."
          />
        }
        renderItem={({item}) => (
          <ProjectListItem
            project={item}
            onPress={() => {
              dispatch(setActiveProject(item.id));
              navigation.navigate('FrameEditor', {projectId: item.id});
            }}
            onLongPress={() => {
              Alert.alert(item.name, 'Choose an action', [
                {
                  text: 'Duplicate',
                  onPress: () => dispatch(duplicateProject(item.id)),
                },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => dispatch(deleteProject(item.id)),
                },
                {text: 'Cancel', style: 'cancel'},
              ]);
            }}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  list: {
    padding: Spacing.lg,
  },
});
