import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { usePremium } from '@/hooks/use-premium';
import { useSubscriptions } from '@/hooks/use-subscriptions';

// Servicios populares predefinidos
const POPULAR_SERVICES = [
  { name: 'Netflix', color: '#E50914', icon: 'tv' as const, iconFamily: 'Ionicons' as const },
  { name: 'Spotify', color: '#1DB954', icon: 'headset' as const, iconFamily: 'Ionicons' as const },
  { name: 'Disney+', color: '#113CCF', icon: 'film' as 
    const, iconFamily: 'Ionicons' as const },
  { name: 'YouTube Premium', color: '#FF0000', icon: 'play-circle' as const, iconFamily: 'Ionicons' as const },
  { name: 'Amazon Prime', color: '#00A8E1', icon: 'cube' as const, iconFamily: 'Ionicons' as const },
  { name: 'Apple Music', color: '#FA243C', icon: 'musical-notes' as const, iconFamily: 'Ionicons' as const },
  { name: 'HBO Max', color: '#7B35D9', icon: 'videocam' as const, iconFamily: 'Ionicons' as const },
  { name: 'Xbox Game Pass', color: '#0d790d', icon: 'game-controller' as const, iconFamily: 'Ionicons' as const },
  { name: 'Personalizado', color: '#6B7280', icon: 'add-circle' as const, iconFamily: 'Ionicons' as const },
];

const BILLING_CYCLES = [
  { label: 'Semanal', value: 'weekly' as const },
  { label: 'Mensual', value: 'monthly' as const },
  { label: 'Anual', value: 'yearly' as const },
];

const ModalScreen = memo(() => {
  const router = useRouter();
  const { isPremium } = usePremium();
  const { addSubscription, canAddSubscription } = useSubscriptions(isPremium);
  
  const [selectedService, setSelectedService] = useState<string>('');
  const [customName, setCustomName] = useState('');
  const [price, setPrice] = useState('');
  const [billingCycle, setBillingCycle] = useState<'weekly' | 'monthly' | 'yearly'>('monthly');
  const [saving, setSaving] = useState(false);

  const handleSave = useCallback(async () => {
    // Validaciones
    const serviceName = selectedService === 'Personalizado' ? customName : selectedService;
    
    if (!serviceName.trim()) {
      Alert.alert('Error', 'Por favor selecciona un servicio o ingresa un nombre personalizado');
      return;
    }
    
    if (!price || parseFloat(price) <= 0) {
      Alert.alert('Error', 'Por favor ingresa un precio válido');
      return;
    }

    // Verificar límite de plan gratuito
    const { canAdd, reason } = canAddSubscription();
    if (!canAdd) {
      Alert.alert(
        'Límite alcanzado',
        reason || 'No puedes agregar más suscripciones',
        [
          { text: 'Cancelar', style: 'cancel' },
          { 
            text: 'Ver Premium', 
            onPress: () => {
              router.back();
              router.push('/(tabs)/premium');
            }
          }
        ]
      );
      return;
    }

    try {
      setSaving(true);
      
      // Calcular la próxima fecha de cobro
      const nextBillingDate = new Date();
      if (billingCycle === 'weekly') {
        nextBillingDate.setDate(nextBillingDate.getDate() + 7);
      } else if (billingCycle === 'monthly') {
        nextBillingDate.setMonth(nextBillingDate.getMonth() + 1);
      } else {
        nextBillingDate.setFullYear(nextBillingDate.getFullYear() + 1);
      }

      await addSubscription({
        name: serviceName,
        price: parseFloat(price),
        billingCycle,
        nextBillingDate: nextBillingDate.toISOString(),
      });

      Alert.alert('Éxito', 'Suscripción agregada correctamente');
      router.back();
    } catch (error: any) {
      const errorMessage = error?.message || 'No se pudo guardar la suscripción';
      
      if (errorMessage.includes('límite')) {
        Alert.alert(
          'Límite alcanzado',
          errorMessage,
          [
            { text: 'Cancelar', style: 'cancel' },
            { 
              text: 'Ver Premium', 
              onPress: () => {
                router.back();
                router.push('/(tabs)/premium');
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', errorMessage);
      }
      console.error(error);
    } finally {
      setSaving(false);
    }
  }, [selectedService, customName, price, billingCycle, canAddSubscription, addSubscription, router]);

  const handleSelectService = useCallback((serviceName: string) => {
    setSelectedService(serviceName);
  }, []);

  const handleSelectCycle = useCallback((cycle: 'weekly' | 'monthly' | 'yearly') => {
    setBillingCycle(cycle);
  }, []);

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardView}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <ThemedView style={styles.container}>
          <ThemedText type="title" style={styles.title}>
            Agregar Suscripción
          </ThemedText>

        {/* Grid de servicios populares */}
        <ThemedView style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Servicios Populares</ThemedText>
          <ThemedView style={styles.grid}>
            {POPULAR_SERVICES.map((service) => (
              <Pressable
                key={service.name}
                style={[
                  styles.serviceCard,
                  { backgroundColor: service.color },
                  selectedService === service.name && styles.serviceCardSelected,
                ]}
                onPress={() => handleSelectService(service.name)}
              >
                <Ionicons name={service.icon as any} size={32} color="#FFFFFF" />
                <ThemedText style={styles.serviceText}>{service.name}</ThemedText>
                {selectedService === service.name && (
                  <ThemedText style={styles.checkmark}>✓</ThemedText>
                )}
              </Pressable>
            ))}
          </ThemedView>
        </ThemedView>

        {/* Campo de nombre personalizado */}
        {selectedService === 'Personalizado' && (
          <ThemedView style={styles.section}>
            <ThemedText style={styles.label}>Nombre del Servicio</ThemedText>
            <TextInput
              style={styles.input}
              placeholder="Ej: Mi suscripción"
              placeholderTextColor="#999"
              value={customName}
              onChangeText={setCustomName}
            />
          </ThemedView>
        )}

        {/* Campo de precio */}
        <ThemedView style={styles.section}>
          <ThemedText style={styles.label}>Precio</ThemedText>
          <TextInput
            style={styles.input}
            placeholder="0.00"
            placeholderTextColor="#999"
            keyboardType="decimal-pad"
            value={price}
            onChangeText={setPrice}
          />
        </ThemedView>

        {/* Selector de frecuencia */}
        <ThemedView style={styles.section}>
          <ThemedText style={styles.label}>Frecuencia de Pago</ThemedText>
          <ThemedView style={styles.frequencyContainer}>
            {BILLING_CYCLES.map((cycle) => (
              <Pressable
                key={cycle.value}
                style={[
                  styles.frequencyButton,
                  billingCycle === cycle.value && styles.frequencyButtonSelected,
                ]}
                onPress={() => handleSelectCycle(cycle.value)}
              >
                <ThemedText
                  style={[
                    styles.frequencyText,
                    billingCycle === cycle.value && styles.frequencyTextSelected,
                  ]}
                >
                  {cycle.label}
                </ThemedText>
              </Pressable>
            ))}
          </ThemedView>
        </ThemedView>

        {/* Botón de guardar */}
        <Pressable
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          <ThemedText style={styles.saveButtonText}>
            {saving ? 'Guardando...' : 'Agregar Suscripción'}
          </ThemedText>
        </Pressable>
      </ThemedView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
});

export default ModalScreen;

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    marginBottom: 24,
    fontSize: 28,
    fontWeight: 'bold',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  serviceCard: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    position: 'relative',
    gap: 4,
  },
  serviceCardSelected: {
    borderWidth: 3,
    borderColor: '#FFD700',
  },
  serviceText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  checkmark: {
    position: 'absolute',
    top: 4,
    right: 4,
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  frequencyContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  frequencyButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    alignItems: 'center',
  },
  frequencyButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  frequencyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  frequencyTextSelected: {
    color: '#FFFFFF',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 40,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});
