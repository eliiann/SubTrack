import { useFocusEffect } from '@react-navigation/native';
import { memo, useCallback, useMemo, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useSubscriptions } from '@/hooks/use-subscriptions';

const screenWidth = Dimensions.get('window').width;

const TabTwoScreen = memo(() => {
  const { subscriptions } = useSubscriptions();
  const [totals, setTotals] = useState({ weekly: 0, monthly: 0, yearly: 0 });

  useFocusEffect(
    useCallback(() => {
      calculateTotals();
    }, [subscriptions])
  );

  const calculateTotals = useCallback(() => {
    let weeklyTotal = 0;
    let monthlyTotal = 0;
    let yearlyTotal = 0;

    subscriptions.forEach((sub) => {
      const price = sub.price;
      
      if (sub.billingCycle === 'weekly') {
        weeklyTotal += price;
        monthlyTotal += (price * 52) / 12;
        yearlyTotal += price * 52;
      } else if (sub.billingCycle === 'monthly') {
        weeklyTotal += price / 4.33;
        monthlyTotal += price;
        yearlyTotal += price * 12;
      } else if (sub.billingCycle === 'yearly') {
        weeklyTotal += price / 52;
        monthlyTotal += price / 12;
        yearlyTotal += price;
      }
    });

    setTotals({
      weekly: Math.round(weeklyTotal * 100) / 100,
      monthly: Math.round(monthlyTotal * 100) / 100,
      yearly: Math.round(yearlyTotal * 100) / 100,
    });
  }, [subscriptions]);

  const filteredSubscriptions = useMemo(() => ({
    weekly: subscriptions.filter(sub => sub.billingCycle === 'weekly'),
    monthly: subscriptions.filter(sub => sub.billingCycle === 'monthly'),
    yearly: subscriptions.filter(sub => sub.billingCycle === 'yearly')
  }), [subscriptions]);

  const getFilteredSubscriptions = useCallback((period: 'weekly' | 'monthly' | 'yearly') => {
    return filteredSubscriptions[period];
  }, [filteredSubscriptions]);

  const getPeriodTotal = useCallback((period: 'weekly' | 'monthly' | 'yearly') => {
    return getFilteredSubscriptions(period).reduce((total, sub) => total + sub.price, 0);
  }, [getFilteredSubscriptions]);

  const getAccumulatedCosts = useCallback((targetPeriod: 'weekly' | 'monthly' | 'yearly') => {
    const costs: { label: string; value: number }[] = [];
    
    if (targetPeriod === 'monthly') {
      // Mostrar gastos semanales acumulados en el mes
      const weeklyTotal = getPeriodTotal('weekly');
      if (weeklyTotal > 0) {
        costs.push({ label: 'Gastos semanales', value: (weeklyTotal * 52) / 12 });
      }
    } else if (targetPeriod === 'yearly') {
      // Mostrar gastos semanales y mensuales acumulados en el año
      const weeklyTotal = getPeriodTotal('weekly');
      const monthlyTotal = getPeriodTotal('monthly');
      if (weeklyTotal > 0) {
        costs.push({ label: 'Gastos semanales', value: weeklyTotal * 52 });
      }
      if (monthlyTotal > 0) {
        costs.push({ label: 'Gastos mensuales', value: monthlyTotal * 12 });
      }
    }
    
    return costs;
  }, [getPeriodTotal]);

  const calculateProjection = useCallback((months: number) => {
    let total = 0;
    
    subscriptions.forEach((sub) => {
      const price = sub.price;
      
      if (sub.billingCycle === 'weekly') {
        total += (price * 52 * months) / 12;
      } else if (sub.billingCycle === 'monthly') {
        total += price * months;
      } else if (sub.billingCycle === 'yearly') {
        total += (price * months) / 12;
      }
    });
    
    return Math.round(total * 100) / 100;
  }, [subscriptions]);

  const periods = useMemo(() => [
    { 
      label: 'Semanal', 
      value: getPeriodTotal('weekly'), 
      color: '#4CAF50', 
      key: 'weekly' as const 
    },
    { 
      label: 'Mensual', 
      value: getPeriodTotal('monthly'), 
      color: '#2196F3', 
      key: 'monthly' as const 
    },
    { 
      label: 'Anual', 
      value: getPeriodTotal('yearly'), 
      color: '#FF9800', 
      key: 'yearly' as const 
    },
    {
      label: 'Proyección',
      value: 0,
      color: '#9C27B0',
      key: 'projection' as const
    },
  ], [getPeriodTotal]);

  return (
    <View style={styles.container}>
      <ThemedText style={styles.title} type='title'>¿Cuánto estás gastando?</ThemedText>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
        snapToInterval={screenWidth - 60}
        decelerationRate="fast"
      >
        {periods.map((period, index) => (
          <View key={index} style={[styles.card, { backgroundColor: period.color }]}>
            <View style={styles.cardHeader}>
              <ThemedText style={styles.periodLabel}>{period.label}</ThemedText>
              {period.key === 'projection' && (
                <ThemedText style={styles.projectionNote}>
                  💡 Esto es lo que gastarás desde hoy con tus suscripciones actuales
                </ThemedText>
              )}
            </View>
            
            <ScrollView style={styles.subscriptionList} showsVerticalScrollIndicator={false}>
              {period.key === 'projection' ? (
                <>
                  <View style={styles.projectionItem}>
                    <ThemedText style={styles.projectionLabel}>En 1 mes</ThemedText>
                    <ThemedText style={styles.projectionValue}>
                      ${calculateProjection(1).toFixed(2)}
                    </ThemedText>
                  </View>
                  
                  <View style={styles.projectionItem}>
                    <ThemedText style={styles.projectionLabel}>En 3 meses</ThemedText>
                    <ThemedText style={styles.projectionValue}>
                      ${calculateProjection(3).toFixed(2)}
                    </ThemedText>
                  </View>
                  
                  <View style={styles.projectionItem}>
                    <ThemedText style={styles.projectionLabel}>En 6 meses</ThemedText>
                    <ThemedText style={styles.projectionValue}>
                      ${calculateProjection(6).toFixed(2)}
                    </ThemedText>
                  </View>
                  
                  <View style={styles.projectionItem}>
                    <ThemedText style={styles.projectionLabel}>En 1 año</ThemedText>
                    <ThemedText style={styles.projectionValue}>
                      ${calculateProjection(12).toFixed(2)}
                    </ThemedText>
                  </View>
                  
                  <View style={styles.separator} />
                  

                </>
              ) : getFilteredSubscriptions(period.key).length > 0 ? (
                <>
                  {getFilteredSubscriptions(period.key).map((sub) => (
                    <View key={sub.id} style={styles.subscriptionItem}>
                      <ThemedText style={styles.subscriptionName} numberOfLines={1}>
                        {sub.name}
                      </ThemedText>
                      <ThemedText style={styles.subscriptionCost}>
                        ${sub.price.toFixed(2)}
                      </ThemedText>
                    </View>
                  ))}
                  
                  {getAccumulatedCosts(period.key).length > 0 && (
                    <View style={styles.separator} />
                  )}
                  
                  {getAccumulatedCosts(period.key).map((cost, idx) => (
                    <View key={idx} style={styles.accumulatedItem}>
                      <ThemedText style={styles.accumulatedLabel}>
                        + {cost.label}
                      </ThemedText>
                      <ThemedText style={styles.accumulatedCost}>
                        ${cost.value.toFixed(2)}
                      </ThemedText>
                    </View>
                  ))}
                </>
              ) : (
                <ThemedText style={styles.emptyText}>
                  No tienes suscripciones {period.label.toLowerCase()}
                </ThemedText>
              )}
            </ScrollView>
          </View>
        ))}
      </ScrollView>
      <View style={styles.dotsContainer}>
        {periods.map((_, index) => (
          <View key={index} style={styles.dot} />
        ))}
      </View>
    </View>
  );
});

export default TabTwoScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 30,
   marginTop: 90,
  },
  scrollContainer: {
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  card: {
    width: screenWidth - 60,
    height: 500,
    marginHorizontal: 10,
    borderRadius: 20,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  cardHeader: {
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 20,
    paddingTop: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(255, 255, 255, 0.3)',
  },
  periodLabel: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 15,
    lineHeight: 38,
  },
  amount: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#ffffff',
    lineHeight: 56,
  },
  subscriptionList: {
    flex: 1,
  },
  subscriptionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    marginBottom: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
  },
  subscriptionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    flex: 1,
    marginRight: 10,
  },
  subscriptionCost: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  separator: {
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginVertical: 15,
    marginHorizontal: 10,
  },
  accumulatedItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    marginBottom: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  accumulatedLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    flex: 1,
    marginRight: 10,
    fontStyle: 'italic',
  },
  accumulatedCost: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    opacity: 0.9,
  },
  emptyText: {
    textAlign: 'center',
    color: '#ffffff',
    fontSize: 16,
    opacity: 0.7,
    marginTop: 40,
  },
  projectionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
  },
  projectionLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  projectionValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  projectionNote: {
    textAlign: 'center',
    color: '#ffffff',
    fontSize: 14,
    opacity: 0.8,
    marginTop: 10,
    marginHorizontal: 10,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ffffff',
    marginHorizontal: 4,
    opacity: 0.5,
  },
});
