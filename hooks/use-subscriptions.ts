import {
  addSubscription,
  deleteSubscription,
  getAllSubscriptions,
  getMonthlyTotal,
  initDatabase,
  updateSubscription,
} from '@/database/database';
import { NewSubscription, Subscription } from '@/types/subscription';
import { useCallback, useEffect, useState } from 'react';

const FREE_PLAN_LIMIT = 5;

export const useSubscriptions = (isPremium: boolean = false) => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthlyTotal, setMonthlyTotal] = useState(0);

  // Inicializar la base de datos
  useEffect(() => {
    let mounted = true;
    
    const init = async () => {
      try {
        await initDatabase();
        if (!mounted) return;
        
        const subs = await getAllSubscriptions();
        if (!mounted) return;
        
        setSubscriptions(subs);
        const total = await getMonthlyTotal();
        if (!mounted) return;
        
        setMonthlyTotal(total);
      } catch (error) {
        console.error('Error al inicializar:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    init();
    
    return () => {
      mounted = false;
    };
  }, []);

  // Cargar todas las suscripciones
  const loadSubscriptions = useCallback(async () => {
    try {
      const subs = await getAllSubscriptions();
      setSubscriptions(subs);
      const total = await getMonthlyTotal();
      setMonthlyTotal(total);
    } catch (error) {
      console.error('Error al cargar suscripciones:', error);
    }
  }, []);

  // Verificar si se puede agregar una nueva suscripción
  const canAddSubscription = useCallback(() => {
    if (isPremium) {
      return { canAdd: true, reason: null };
    }
    
    if (subscriptions.length >= FREE_PLAN_LIMIT) {
      return { 
        canAdd: false, 
        reason: `Has alcanzado el límite de ${FREE_PLAN_LIMIT} suscripciones del plan gratuito. Actualiza a Premium para agregar suscripciones ilimitadas.` 
      };
    }
    
    return { canAdd: true, reason: null };
  }, [isPremium, subscriptions.length]);

  // Agregar una nueva suscripción
  const add = useCallback(async (subscription: NewSubscription) => {
    try {
      const { canAdd, reason } = canAddSubscription();
      
      if (!canAdd) {
        throw new Error(reason || 'No se puede agregar la suscripción');
      }
      
      await addSubscription(subscription);
      await loadSubscriptions();
    } catch (error) {
      console.error('Error al agregar suscripción:', error);
      throw error;
    }
  }, [loadSubscriptions, canAddSubscription]);

  // Actualizar una suscripción existente
  const update = useCallback(async (id: number, subscription: Partial<NewSubscription>) => {
    try {
      await updateSubscription(id, subscription);
      await loadSubscriptions();
    } catch (error) {
      console.error('Error al actualizar suscripción:', error);
      throw error;
    }
  }, [loadSubscriptions]);

  // Eliminar una suscripción
  const remove = useCallback(async (id: number) => {
    try {
      await deleteSubscription(id);
      await loadSubscriptions();
    } catch (error) {
      console.error('Error al eliminar suscripción:', error);
      throw error;
    }
  }, [loadSubscriptions]);

  return {
    subscriptions,
    loading,
    monthlyTotal,
    addSubscription: add,
    updateSubscription: update,
    deleteSubscription: remove,
    refreshSubscriptions: loadSubscriptions,
    canAddSubscription,
    subscriptionLimit: isPremium ? null : FREE_PLAN_LIMIT,
    isPremium,
  };
};
