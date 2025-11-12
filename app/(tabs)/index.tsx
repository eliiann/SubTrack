import { useFocusEffect } from '@react-navigation/native';
import { memo, useCallback, useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet } from 'react-native';

import { SubscriptionCard } from '@/components/subscription-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { usePremium } from '@/hooks/use-premium';
import { useSubscriptions } from '@/hooks/use-subscriptions';
import { useRouter } from 'expo-router';

const HomeScreen = memo(() => {
  const router = useRouter();
  const { isPremium } = usePremium();
  const { subscriptions, loading, refreshSubscriptions } = useSubscriptions(isPremium);
  
  const hasSubscriptions = useMemo(() => subscriptions.length > 0, [subscriptions.length]);

  // Recargar suscripciones cuando la pantalla recibe foco
  const handleAddSubscription = useCallback(() => {
    router.push('/modal');
  }, [router]);

  const handleSubscriptionDetail = useCallback((id: number) => {
    router.push({
      pathname: '/subscription-detail',
      params: { id }
    });
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      refreshSubscriptions();
    }, [refreshSubscriptions])
  );

  if (loading) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#007AFF" />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title">¡Bienvenido!</ThemedText>
      </ThemedView>
      
      {!hasSubscriptions ? (
        <ThemedView style={styles.emptyState}>
          <Pressable 
            style={styles.button}
            onPress={handleAddSubscription}
          >
            <ThemedText style={styles.buttonText}>
              Agrega tu primera suscripción
            </ThemedText>
          </Pressable>
        </ThemedView>
      ) : (
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <ThemedView style={styles.subscriptionsHeader}>
            <ThemedText style={styles.subscriptionsTitle}>
              Tus suscripciones ({subscriptions.length})
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.grid}>
            {subscriptions.map((sub) => (
              <SubscriptionCard
                key={sub.id}
                id={sub.id}
                name={sub.name}
                price={sub.price}
                billingCycle={sub.billingCycle}
                onPress={handleSubscriptionDetail}
              />
            ))}
          </ThemedView>

          <Pressable 
            style={styles.addButton}
            onPress={handleAddSubscription}
          >
            <ThemedText style={styles.addButtonText}>+ Agregar otra</ThemedText>
          </Pressable>
        </ScrollView>
      )}
    </ThemedView>
  );
});

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    marginTop: 60,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 10,
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 40,
    paddingVertical: 20,
    borderRadius: 12,
    minWidth: 280,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  subscriptionsHeader: {
    marginTop: 20,
    marginBottom: 16,
  },
  subscriptionsTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  addButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 20,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
