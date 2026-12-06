import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';

import { authFormStyles as styles } from '@/components/auth/auth-form.styles';
import { taskColors } from '@/constants/task-theme';
import { useAuth } from '@/lib/auth-context';
import { createAccount, signIn, type AuthSession } from '@/lib/auth';

type AuthFormProps = {
  onAuthenticated: (session: AuthSession) => void;
};

export function AuthForm({ onAuthenticated }: AuthFormProps) {
  const { isDemoLoginLoading, demoLoginError } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    setIsSubmitting(true);

    try {
      const session = isRegistering
        ? await createAccount({ name: name.trim(), email: email.trim(), password })
        : await signIn({ email: email.trim(), password });
      onAuthenticated(session);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = () => {
    setIsRegistering((current) => !current);
    setError(null);
  };

  if (isDemoLoginLoading) {
    return (
      <View style={styles.screen}>
        <View style={styles.card}>
          <ActivityIndicator size="large" color={taskColors.accent} />
          <Text style={styles.subtitle}>Opening your local demo account…</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>TASK MANAGER</Text>
        <Text style={styles.title}>
          {isRegistering ? 'Create your account' : 'Welcome back'}
        </Text>
        <Text style={styles.subtitle}>
          {isRegistering
            ? 'Create an account to keep your tasks private.'
            : 'Sign in to see and manage your tasks.'}
        </Text>

        {demoLoginError ? (
          <Text style={styles.notice}>
            Demo mode is unavailable: {demoLoginError}
          </Text>
        ) : null}

        {isRegistering ? (
          <View>
            <Text style={styles.label}>Name</Text>
            <TextInput
              accessibilityLabel="Name"
              autoCapitalize="words"
              maxLength={100}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={taskColors.placeholder}
              style={styles.input}
              value={name}
            />
          </View>
        ) : null}

        <View>
          <Text style={styles.label}>Email</Text>
          <TextInput
            accessibilityLabel="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            maxLength={255}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={taskColors.placeholder}
            style={styles.input}
            value={email}
          />
        </View>

        <View>
          <Text style={styles.label}>Password</Text>
          <TextInput
            accessibilityLabel="Password"
            autoCapitalize="none"
            autoComplete={isRegistering ? 'new-password' : 'current-password'}
            onChangeText={setPassword}
            placeholder={isRegistering ? 'At least 8 characters' : 'Your password'}
            placeholderTextColor={taskColors.placeholder}
            secureTextEntry
            style={styles.input}
            value={password}
          />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          accessibilityRole="button"
          disabled={isSubmitting}
          onPress={() => void handleSubmit()}
          style={({ pressed }) => [
            styles.submitButton,
            (pressed || isSubmitting) && styles.pressed,
          ]}>
          <Text style={styles.submitButtonText}>
            {isSubmitting
              ? 'Please wait…'
              : isRegistering
                ? 'Create account'
                : 'Sign in'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={isSubmitting}
          onPress={switchMode}
          style={styles.switchButton}>
          <Text style={styles.switchText}>
            {isRegistering
              ? 'Already have an account? Sign in'
              : 'New here? Create an account'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
