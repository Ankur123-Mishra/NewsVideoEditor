import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Colors, Radii, Spacing} from '../../constants/theme';

interface State {
  error: Error | null;
}

/**
 * Keeps a JS render error from taking down the whole app. Native OOM is
 * handled separately by releasing video players; this is the JS safety net.
 */
export class AppErrorBoundary extends React.Component<
  React.PropsWithChildren,
  State
> {
  state: State = {error: null};

  static getDerivedStateFromError(error: Error): State {
    return {error};
  }

  componentDidCatch(error: Error) {
    console.warn('AppErrorBoundary', error);
  }

  private reset = () => {
    this.setState({error: null});
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }
    return (
      <View style={styles.root}>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.body}>
          The editor hit an unexpected error. You can continue without
          restarting the app.
        </Text>
        <Pressable onPress={this.reset} style={styles.btn}>
          <Text style={styles.btnText}>Continue</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  body: {
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  btn: {
    backgroundColor: Colors.accent,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  btnText: {
    color: Colors.white,
    fontWeight: '700',
  },
});
