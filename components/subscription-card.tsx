import { memo } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { ThemedText } from './themed-text';

interface SubscriptionCardProps {
  id: number;
  name: string;
  price: number;
  billingCycle: 'weekly' | 'monthly' | 'yearly';
  onPress: (id: number) => void;
}

export const SubscriptionCard = memo(({ id, name, price, billingCycle, onPress }: SubscriptionCardProps) => {
  const handlePress = () => onPress(id);
  
  const cycleLabel = billingCycle === 'monthly' ? 'Mensual' : 
                     billingCycle === 'yearly' ? 'Anual' : 'Semanal';

  return (
    <Pressable style={styles.card} onPress={handlePress}>
      <ThemedText style={styles.name}>{name}</ThemedText>
      <ThemedText style={styles.price}>${price}</ThemedText>
      <ThemedText style={styles.period}>{cycleLabel}</ThemedText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    width: '47%',
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: 'black',
  },
  price: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 4,
  },
  period: {
    fontSize: 12,
    color: '#666',
  },
});
