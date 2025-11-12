import { useCallback, useEffect, useState } from 'react';
import Purchases, {
    CustomerInfo,
    PurchasesOffering,
    PurchasesPackage,
} from 'react-native-purchases';

// Constantes de RevenueCat - Tu entitlement configurado en el dashboard
const ENTITLEMENT_ID = 'SubTrack Pro'; // El entitlement de tu configuración

export const usePremium = () => {
  const [isPremium, setIsPremium] = useState(false);
  const [offerings, setOfferings] = useState<PurchasesOffering | null>(null);
  const [loading, setLoading] = useState(true);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);

  // Verificar el estado de la suscripción
  const checkPremiumStatus = useCallback(async () => {
    try {
      const info = await Purchases.getCustomerInfo();
      setCustomerInfo(info);
      
      // Verificar si el usuario tiene el entitlement "SubTrack Pro"
      const hasPremium = info.entitlements.active[ENTITLEMENT_ID] !== undefined;
      setIsPremium(hasPremium);
      
      // Log para desarrollo - ver qué entitlements tiene el usuario
      console.log('Active Entitlements:', Object.keys(info.entitlements.active));
      console.log('Has SubTrack Pro:', hasPremium);
      
      return hasPremium;
    } catch (error) {
      console.error('Error al verificar estado premium:', error);
      return false;
    }
  }, []);

  // Cargar las ofertas disponibles
  const loadOfferings = useCallback(async () => {
    try {
      const offerings = await Purchases.getOfferings();
      
      // Log para desarrollo - ver las ofertas disponibles
      console.log('Offerings loaded:', offerings.all);
      console.log('Current offering:', offerings.current?.identifier);
      
      if (offerings.current !== null) {
        setOfferings(offerings.current);
        console.log('Available packages:', offerings.current.availablePackages.map(p => ({
          identifier: p.identifier,
          type: p.packageType,
          price: p.product.priceString,
        })));
      } else {
        console.warn('No current offering found. Configure offerings in RevenueCat dashboard.');
      }
    } catch (error) {
      console.error('Error al cargar ofertas:', error);
    }
  }, []);

  // Inicializar al montar el componente
  useEffect(() => {
    let mounted = true;
    
    const init = async () => {
      try {
        if (!mounted) return;
        
        // Cargar en paralelo para mayor velocidad
        await Promise.all([
          checkPremiumStatus(),
          loadOfferings()
        ]);
      } catch (error) {
        console.error('Error al inicializar premium:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    // Pequeño delay solo para asegurar que RevenueCat esté configurado
    const timer = setTimeout(init, 50);
    
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, []);

  // Comprar un paquete (método moderno)
  const purchasePackage = useCallback(async (packageToPurchase: PurchasesPackage) => {
    try {
      const { customerInfo } = await Purchases.purchasePackage(packageToPurchase);
      setCustomerInfo(customerInfo);
      
      // Verificar si ahora tiene SubTrack Pro
      const hasPremium = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
      setIsPremium(hasPremium);
      
      console.log('Purchase successful!', {
        hasPremium,
        activeEntitlements: Object.keys(customerInfo.entitlements.active),
      });
      
      return { success: true, isPremium: hasPremium, customerInfo };
    } catch (error: any) {
      if (error.userCancelled) {
        console.log('User cancelled purchase');
        return { success: false, cancelled: true };
      }
      console.error('Error al comprar:', error);
      return { success: false, error };
    }
  }, []);

  // Restaurar compras
  const restorePurchases = useCallback(async () => {
    try {
      const info = await Purchases.restorePurchases();
      setCustomerInfo(info);
      
      const hasPremium = info.entitlements.active[ENTITLEMENT_ID] !== undefined;
      setIsPremium(hasPremium);
      
      return { success: true, isPremium: hasPremium };
    } catch (error) {
      console.error('Error al restaurar compras:', error);
      return { success: false, error };
    }
  }, []);

  return {
    isPremium,
    loading,
    offerings,
    customerInfo,
    purchasePackage,
    restorePurchases,
    checkPremiumStatus,
  };
};
