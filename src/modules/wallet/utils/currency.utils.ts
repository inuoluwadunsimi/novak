/**
 * Utility functions for currency conversion
 * All balances are stored in cents (smallest unit) to avoid floating-point precision issues
 */

/**
 * Convert dollars to cents
 * @param dollars - Amount in dollars (e.g., 10.50)
 * @returns Amount in cents (e.g., 1050)
 */
export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}

/**
 * Convert cents to dollars
 * @param cents - Amount in cents (e.g., 1050)
 * @returns Amount in dollars (e.g., 10.50)
 */
export function centsToDollars(cents: number): number {
  return cents / 100;
}

/**
 * Format cents as a dollar string
 * @param cents - Amount in cents
 * @returns Formatted dollar string (e.g., "$10.50")
 */
export function formatCentsAsDollars(cents: number): string {
  return `$${centsToDollars(cents).toFixed(2)}`;
}
