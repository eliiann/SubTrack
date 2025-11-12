import { NewSubscription, Subscription } from '@/types/subscription';
import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'subtrack.db';

// Singleton para la conexión de base de datos
let dbInstance: SQLite.SQLiteDatabase | null = null;

// Abre la base de datos (patrón singleton)
export const openDatabase = async () => {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync(DATABASE_NAME);
  }
  return dbInstance;
};

// Inicializa la base de datos y crea las tablas
export const initDatabase = async () => {
  try {
    const db = await openDatabase();
    
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        billingCycle TEXT NOT NULL,
        nextBillingDate TEXT NOT NULL
      );
    `);
    
    console.log('Base de datos inicializada correctamente');
    return db;
  } catch (error) {
    console.error('Error al inicializar la base de datos:', error);
    throw error;
  }
};

// Obtener todas las suscripciones
export const getAllSubscriptions = async (): Promise<Subscription[]> => {
  try {
    const db = await openDatabase();
    const result = await db.getAllAsync<Subscription>(
      'SELECT * FROM subscriptions ORDER BY id DESC'
    );
    return result;
  } catch (error) {
    console.error('Error al obtener suscripciones:', error);
    return [];
  }
};

// Agregar una nueva suscripción
export const addSubscription = async (subscription: NewSubscription): Promise<number> => {
  try {
    const db = await openDatabase();
    const result = await db.runAsync(
      `INSERT INTO subscriptions (name, price, billingCycle, nextBillingDate)
       VALUES (?, ?, ?, ?)`,
      [
        subscription.name,
        subscription.price,
        subscription.billingCycle,
        subscription.nextBillingDate,
      ]
    );
    console.log('Suscripción agregada con ID:', result.lastInsertRowId);
    return result.lastInsertRowId;
  } catch (error) {
    console.error('Error al agregar suscripción:', error);
    throw error;
  }
};

// Actualizar una suscripción
export const updateSubscription = async (
  id: number,
  subscription: Partial<NewSubscription>
): Promise<void> => {
  try {
    const db = await openDatabase();
    const fields = [];
    const values = [];

    if (subscription.name !== undefined) {
      fields.push('name = ?');
      values.push(subscription.name);
    }
    if (subscription.price !== undefined) {
      fields.push('price = ?');
      values.push(subscription.price);
    }
    if (subscription.billingCycle !== undefined) {
      fields.push('billingCycle = ?');
      values.push(subscription.billingCycle);
    }
    if (subscription.nextBillingDate !== undefined) {
      fields.push('nextBillingDate = ?');
      values.push(subscription.nextBillingDate);
    }

    values.push(id);

    await db.runAsync(
      `UPDATE subscriptions SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
    console.log('Suscripción actualizada:', id);
  } catch (error) {
    console.error('Error al actualizar suscripción:', error);
    throw error;
  }
};

// Eliminar una suscripción
export const deleteSubscription = async (id: number): Promise<void> => {
  try {
    const db = await openDatabase();
    await db.runAsync('DELETE FROM subscriptions WHERE id = ?', [id]);
    console.log('Suscripción eliminada:', id);
  } catch (error) {
    console.error('Error al eliminar suscripción:', error);
    throw error;
  }
};

// Obtener el total de gastos mensuales (optimizado con una sola query)
export const getMonthlyTotal = async (): Promise<number> => {
  try {
    const db = await openDatabase();
    const result = await db.getAllAsync<{ price: number; billingCycle: string }>(
      'SELECT price, billingCycle FROM subscriptions'
    );
    
    let total = 0;
    for (const sub of result) {
      if (sub.billingCycle === 'monthly') {
        total += sub.price;
      } else if (sub.billingCycle === 'yearly') {
        total += sub.price / 12;
      } else if (sub.billingCycle === 'weekly') {
        total += (sub.price * 52) / 12;
      }
    }

    return Math.round(total * 100) / 100;
  } catch (error) {
    console.error('Error al calcular el total mensual:', error);
    return 0;
  }
};
