import { FeatureItem } from '@/components/feature-item';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { usePremium } from '@/hooks/use-premium';
import { useSubscriptions } from '@/hooks/use-subscriptions';
import { memo, useCallback, useMemo } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet } from 'react-native';
import RevenueCatUI, { PAYWALL_RESULT } from 'react-native-purchases-ui';

const PremiumScreen = memo(() => {
  const { isPremium, loading, checkPremiumStatus, restorePurchases, offerings, purchasePackage } = usePremium();
  const { subscriptions } = useSubscriptions(isPremium);

  const subscriptionCount = useMemo(() => subscriptions.length, [subscriptions.length]);

  // Comprar un paquete directamente
  const handlePurchase = useCallback(async (pkg: any) => {
    try {
      console.log('Attempting purchase:', pkg.identifier);
      const result = await purchasePackage(pkg);
      
      if (result.success && result.isPremium) {
        Alert.alert(
          '¡Felicidades! 🎉',
          'Ahora eres miembro Premium de SubTrack',
          [{ text: 'Perfecto' }]
        );
      } else if (result.cancelled) {
        console.log('User cancelled purchase');
      } else {
        Alert.alert(
          'Error',
          'Hubo un problema al procesar tu compra. Intenta de nuevo.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error purchasing:', error);
      Alert.alert(
        'Error',
        'No se pudo completar la compra. Verifica tu conexión.',
        [{ text: 'OK' }]
      );
    }
  }, [purchasePackage]);

  // Mostrar el Paywall nativo de RevenueCat (fallback a UI personalizada si no está disponible)
  const showPaywall = useCallback(async () => {
    try {
      const paywallResult = await RevenueCatUI.presentPaywall();
      
      console.log('Paywall result:', paywallResult);
      
      // Si el paywall no se presentó (modo Preview API o sin configuración)
      if (paywallResult === PAYWALL_RESULT.NOT_PRESENTED) {
        // En vez de mostrar error, usar UI personalizada con los paquetes disponibles
        if (offerings && offerings.availablePackages.length > 0) {
          console.log('Using custom UI with available packages');
          // El botón principal ya usa la UI personalizada, no hacemos nada
          return;
        }
        
        Alert.alert(
          '⚙️ Configuración Pendiente',
          'El producto de RevenueCat aún no está configurado.\n\n' +
          'Para configurar:\n' +
          '1. Ve a https://app.revenuecat.com/\n' +
          '2. Crea el producto: lifetime\n' +
          '3. Crea el entitlement: "SubTrack Pro"\n' +
          '4. Crea un offering "default" y márcalo como Current\n\n' +
          'Consulta REVENUECAT_SETUP.md para instrucciones detalladas.',
          [
            { text: 'Entendido' }
          ]
        );
        return;
      }
      
      // Verificar el resultado
      switch (paywallResult) {
        case PAYWALL_RESULT.PURCHASED:
        case PAYWALL_RESULT.RESTORED:
          // El usuario compró o restauró exitosamente
          await checkPremiumStatus();
          Alert.alert(
            '¡Felicidades! 🎉',
            'Ahora eres miembro Premium de SubTrack',
            [{ text: 'Perfecto' }]
          );
          break;
        case PAYWALL_RESULT.CANCELLED:
          // El usuario canceló
          console.log('User cancelled paywall');
          break;
        case PAYWALL_RESULT.ERROR:
          Alert.alert(
            'Error',
            'Hubo un problema al procesar tu compra. Intenta de nuevo.',
            [{ text: 'OK' }]
          );
          break;
      }
    } catch (error) {
      console.error('Error showing paywall:', error);
      Alert.alert(
        'Error',
        'No se pudo mostrar la pantalla de compra. Verifica tu conexión.',
        [{ text: 'OK' }]
      );
    }
  }, [offerings, checkPremiumStatus]);

  // Mostrar Customer Center
  const showCustomerCenter = useCallback(async () => {
    try {
      await RevenueCatUI.presentCustomerCenter();
    } catch (error) {
      console.error('Error showing customer center:', error);
      Alert.alert(
        'Error',
        'No se pudo abrir el centro de atención al cliente.',
        [{ text: 'OK' }]
      );
    }
  }, []);

  const handleRestore = useCallback(async () => {
    try {
      const result = await restorePurchases();
      
      if (result.success && result.isPremium) {
        Alert.alert(
          '✅ Restaurado',
          'Tus compras han sido restauradas exitosamente',
          [{ text: 'OK' }]
        );
      } else if (result.success && !result.isPremium) {
        Alert.alert(
          'Sin compras',
          'No se encontraron compras anteriores',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'Error',
          'No se pudieron restaurar las compras',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error restoring:', error);
    }
  }, [restorePurchases]);

  const progressWidth = useMemo(() => `${(subscriptionCount / 5) * 100}%` as any, [subscriptionCount]);

  if (loading) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#007AFF" />
      </ThemedView>
    );
  }

  if (isPremium) {
    return (
      <ThemedView style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <ThemedView style={styles.header}>
            <ThemedText style={styles.premiumBadge}>✨ PREMIUM ✨</ThemedText>
            <ThemedText style={styles.title}>¡Eres miembro Premium!</ThemedText>
            <ThemedText style={styles.subtitle}>
              Gracias por apoyar SubTrack
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.featuresContainer}>
            <ThemedText style={styles.sectionTitle}>Tus beneficios activos:</ThemedText>
            
            <FeatureItem 
              icon="♾️"
              name="Suscripciones ilimitadas"
              description={`Actualmente tienes ${subscriptionCount} suscripciones`}
            />
            <FeatureItem 
              icon="🔔"
              name="Notificaciones inteligentes"
              description="Recibe alertas antes de cada cobro"
            />
            <FeatureItem 
              icon="📊"
              name="Estadísticas avanzadas"
              description="Análisis detallado de tus gastos"
            />
            <FeatureItem 
              icon="🎨"
              name="Temas personalizados"
              description="Personaliza la apariencia de la app"
            />
          </ThemedView>

          {/* Botón para gestionar la suscripción */}
          <Pressable style={styles.manageButton} onPress={showCustomerCenter}>
            <ThemedText style={styles.manageButtonText}>
              Gestionar Suscripción
            </ThemedText>
            <ThemedText style={styles.manageButtonSubtext}>
              Ver detalles, cambiar plan o cancelar
            </ThemedText>
          </Pressable>
        </ScrollView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <ThemedView style={styles.header}>
          <ThemedText style={styles.title}>Actualiza a Premium</ThemedText>
          <ThemedText style={styles.subtitle}>
            Desbloquea todas las funcionalidades
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.currentPlanCard}>
          <ThemedText style={styles.currentPlanTitle}>Plan Gratuito</ThemedText>
          <ThemedText style={styles.currentPlanText}>
            Estás usando {subscriptionCount} de 5 suscripciones
          </ThemedText>
          <ThemedView style={styles.progressBar}>
            <ThemedView 
              style={[
                styles.progressFill, 
                { width: progressWidth }
              ]} 
            />
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.featuresContainer}>
          <ThemedText style={styles.sectionTitle}>Con Premium obtienes:</ThemedText>
          
          <FeatureItem 
            icon="♾️"
            name="Suscripciones ilimitadas"
            description="Agrega tantas suscripciones como necesites"
          />
          <FeatureItem 
            icon="🔔"
            name="Notificaciones inteligentes"
            description="Recibe alertas antes de cada cobro"
          />
          <FeatureItem 
            icon="📊"
            name="Estadísticas avanzadas"
            description="Análisis detallado de tus gastos mensuales y anuales"
          />
          <FeatureItem 
            icon="🎨"
            name="Temas personalizados"
            description="Personaliza colores y apariencia"
          />
          <FeatureItem 
            icon="☁️"
            name="Sincronización en la nube"
            description="Accede a tus datos desde cualquier dispositivo"
          />
        </ThemedView>

        {/* Botones de compra - Muestra los paquetes disponibles */}
        {offerings && offerings.availablePackages.length > 0 ? (
          <ThemedView>
            <ThemedText style={styles.pricingTitle}>Planes disponibles:</ThemedText>
            {offerings.availablePackages.map((pkg) => (
              <Pressable 
                key={pkg.identifier} 
                style={styles.packageButton} 
                onPress={() => handlePurchase(pkg)}
              >
                <ThemedView style={styles.packageContent}>
                  <ThemedView>
                    <ThemedText style={styles.packageTitle}>
                      {pkg.product.title}
                    </ThemedText>
                    <ThemedText style={styles.packageDescription}>
                      {pkg.product.description || 'Acceso completo de por vida'}
                    </ThemedText>
                  </ThemedView>
                  <ThemedText style={styles.packagePrice}>
                    {pkg.product.priceString}
                  </ThemedText>
                </ThemedView>
              </Pressable>
            ))}
          </ThemedView>
        ) : (
          <Pressable style={styles.upgradeButton} onPress={showPaywall}>
            <ThemedText style={styles.upgradeButtonText}>
              Desbloquear Premium
            </ThemedText>
            <ThemedText style={styles.upgradeButtonSubtext}>
              Pago único • Acceso de por vida
            </ThemedText>
          </Pressable>
        )}

        <Pressable style={styles.restoreButton} onPress={handleRestore}>
          <ThemedText style={styles.restoreButtonText}>
            Restaurar compras
          </ThemedText>
        </Pressable>

        <ThemedView style={styles.footer}>
          <ThemedText style={styles.footerText}>
            Al suscribirte, aceptas nuestros términos y condiciones.{'\n'}
            Cancela en cualquier momento desde la configuración de tu cuenta.
          </ThemedText>
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
});

export default PremiumScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    marginTop: 60,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  premiumBadge: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    textAlign: 'center',
  },
  currentPlanCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  currentPlanTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#000',
  },
  currentPlanText: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 12,
    color: '#000',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  featuresContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  upgradeButton: {
    backgroundColor: '#007AFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  upgradeButtonSubtext: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.9,
  },
  manageButton: {
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 8,
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  manageButtonText: {
    color: '#007AFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  manageButtonSubtext: {
    color: '#666',
    fontSize: 14,
  },
  restoreButton: {
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  restoreButtonText: {
    fontSize: 16,
    opacity: 0.7,
  },
  footer: {
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  footerText: {
    fontSize: 12,
    opacity: 0.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  pricingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  packageButton: {
    backgroundColor: '#007AFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  packageContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  packageTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  packageDescription: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.9,
  },
  packagePrice: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
});
