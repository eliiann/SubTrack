export interface Subscription {
  id: number;
  name: string;
  price: number;
  billingCycle: 'monthly' | 'yearly' | 'weekly';
  nextBillingDate: string;
}

export type NewSubscription = Omit<Subscription, 'id'>;
