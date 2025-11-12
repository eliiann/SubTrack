import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { memo, useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useSubscriptions } from '@/hooks/use-subscriptions';
import { Subscription } from '@/types/subscription';

const BILLING_CYCLES = [
  { label: 'Semanal', value: 'weekly' as const },
  { label: 'Mensual', value: 'monthly' as const },
  { label: 'Anual', value: 'yearly' as const },
];

const SubscriptionDetailScreen = memo(() => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { subscriptions, updateSubscription, deleteSubscription } = useSubscriptions();
  
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [billingCycle, setBillingCycle] = useState<'weekly' | 'monthly' | 'yearly'>('monthly');
  const [nextBillingDate, setNextBillingDate] = useState('');
  const [saving, setSaving] = useState(false);

  const formatDate = useCallback((dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  }, []);

  const formatDateForInput = useCallback((dateString: string) => {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const parseDateInput = useCallback((dateStr: string) => {
    // Formato: YYYY-MM-DD
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day).toISOString();
  }, []);

  useEffect(() => {
    const id = parseInt(params.id as string);
    const sub = subscriptions.find(s => s.id === id);
    if (sub) {
      setSubscription(sub);
      setName(sub.name);
      setPrice(sub.price.toString());
      setBillingCycle(sub.billingCycle);
      setNextBillingDate(formatDateForInput(sub.nextBillingDate));
    }
  }, [params.id, subscriptions, formatDateForInput]);

  const handleSave = useCallback(async () => {
    if (!subscription) return;

    if (!name.trim()) {
      Alert.alert('Error', 'Por favor ingresa un nombre');
      return;
    }
    
    if (!price || parseFloat(price) <= 0) {
      Alert.alert('Error', 'Por favor ingresa un precio válido');
      return;
    }

    if (!nextBillingDate) {
      Alert.alert('Error', 'Por favor ingresa una fecha válida');
      return;
    }

    try {
      setSaving(true);
      
      await updateSubscription(subscription.id, {
        name,
        price: parseFloat(price),
        billingCycle,
        nextBillingDate: parseDateInput(nextBillingDate),
      });

      Alert.alert('Éxito', 'Suscripción actualizada correctamente');
      setIsEditing(false);
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar la suscripción');
      console.error(error);
    } finally {
      setSaving(false);
    }
  }, [subscription, name, price, billingCycle, nextBillingDate, updateSubscription, parseDateInput]);

  const handleDelete = useCallback(() => {
    if (!subscription) return;

    Alert.alert(
      'Eliminar suscripción',
      `¿Estás seguro de que quieres eliminar "${subscription.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteSubscription(subscription.id);
              Alert.alert('Éxito', 'Suscripción eliminada');
              router.back();
            } catch (error) {
              Alert.alert('Error', 'No se pudo eliminar la suscripción');
              console.error(error);
            }
          },
        },
      ]
    );
  }, [subscription, deleteSubscription, router]);

  const handleCancel = useCallback(() => {
    if (subscription) {
      setName(subscription.name);
      setPrice(subscription.price.toString());
      setBillingCycle(subscription.billingCycle);
      setNextBillingDate(formatDateForInput(subscription.nextBillingDate));
    }
    setIsEditing(false);
  }, [subscription, formatDateForInput]);

  const handleSelectCycle = useCallback((cycle: 'weekly' | 'monthly' | 'yearly') => {
    setBillingCycle(cycle);
  }, []);

  const toggleEditing = useCallback(() => {
    setIsEditing(true);
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  if (!subscription) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <ThemedText>Suscripción no encontrada</ThemedText>
      </ThemedView>
    );
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardView}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView style={styles.scrollView}>
          <ThemedView style={styles.container}>
            <View style={styles.header}>
              <Pressable onPress={handleBack} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="#007AFF" />
              </Pressable>
              {!isEditing && (
                <Pressable onPress={toggleEditing} style={styles.editButton}>
                  <Ionicons name="create-outline" size={24} color="#007AFF" />
                </Pressable>
              )}
            </View>

        {isEditing ? (
          // Modo edición
          <ThemedView>
            <ThemedText type="title" style={styles.title}>
              Editar Suscripción
            </ThemedText>

            <ThemedView style={styles.section}>
              <ThemedText style={styles.label}>Nombre</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Nombre del servicio"
                placeholderTextColor="#999"
                value={name}
                onChangeText={setName}
              />
            </ThemedView>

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

            <ThemedView style={styles.section}>
              <ThemedText style={styles.label}>Próximo Cobro</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#999"
                value={nextBillingDate}
                onChangeText={setNextBillingDate}
              />
              <ThemedText style={styles.hint}>Formato: Año-Mes-Día (ej: 2025-12-31)</ThemedText>
            </ThemedView>

            <View style={styles.buttonRow}>
              <Pressable
                style={[styles.button, styles.cancelButton]}
                onPress={handleCancel}
              >
                <ThemedText style={styles.cancelButtonText}>Cancelar</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.button, styles.saveButton, saving && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={saving}
              >
                <ThemedText style={styles.saveButtonText}>
                  {saving ? 'Guardando...' : 'Guardar'}
                </ThemedText>
              </Pressable>
            </View>
          </ThemedView>
        ) : (
          // Modo vista
          <ThemedView>
            <ThemedText type="title" style={styles.title}>
              {subscription.name}
            </ThemedText>

            <ThemedView style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Ionicons name="cash-outline" size={24} color="#007AFF" />
                <View style={styles.infoContent}>
                  <ThemedText style={styles.infoLabel}>Precio</ThemedText>
                  <ThemedText style={styles.infoValue}>${subscription.price}</ThemedText>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={24} color="#007AFF" />
                <View style={styles.infoContent}>
                  <ThemedText style={styles.infoLabel}>Frecuencia</ThemedText>
                  <ThemedText style={styles.infoValue}>
                    {subscription.billingCycle === 'monthly' ? 'Mensual' : 
                     subscription.billingCycle === 'yearly' ? 'Anual' : 'Semanal'}
                  </ThemedText>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={24} color="#007AFF" />
                <View style={styles.infoContent}>
                  <ThemedText style={styles.infoLabel}>Próximo cobro</ThemedText>
                  <ThemedText style={styles.infoValue}>
                    {formatDate(subscription.nextBillingDate)}
                  </ThemedText>
                </View>
              </View>
            </ThemedView>

            <Pressable
              style={styles.deleteButton}
              onPress={handleDelete}
            >
              <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
              <ThemedText style={styles.deleteButtonText}>
                Eliminar Suscripción
              </ThemedText>
            </Pressable>
          </ThemedView>
        )}
        </ThemedView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
});

export default SubscriptionDetailScreen;

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  editButton: {
    padding: 8,
  },
  title: {
    marginBottom: 24,
    fontSize: 28,
    fontWeight: 'bold',
  },
  infoCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 16,
  },
  section: {
    marginBottom: 24,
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
    color: '#000',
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
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
});
