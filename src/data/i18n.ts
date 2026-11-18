import type { Lang } from './markets';

/**
 * Expected UI texts per language — only the strings the tests assert on.
 */
export interface Texts {
  nav: { home: string; forms: string; tables: string; shop: string };
  cookieAccept: string;
  login: { invalid: string; locked: string; required: string };
  forms: { success: string; required: string; postalError: (market: string) => string };
  shop: { addToCart: string; outOfStock: string };
  cart: { title: string; empty: string; free: string };
  checkout: { success: string };
}

export const TEXTS: Record<Lang, Texts> = {
  en: {
    nav: { home: 'Home', forms: 'Forms', tables: 'Tables', shop: 'Shop' },
    cookieAccept: 'Accept all',
    login: {
      invalid: 'Invalid username or password',
      locked: 'This user has been locked out',
      required: 'Username and password are required',
    },
    forms: {
      success: 'Registration successful!',
      required: 'This field is required',
      postalError: (m) => `Invalid postal code for ${m}`,
    },
    shop: { addToCart: 'Add to cart', outOfStock: 'Out of stock' },
    cart: { title: 'Shopping cart', empty: 'Your cart is empty', free: 'Free' },
    checkout: { success: 'Thank you for your order!' },
  },
  de: {
    nav: { home: 'Start', forms: 'Formulare', tables: 'Tabellen', shop: 'Shop' },
    cookieAccept: 'Alle akzeptieren',
    login: {
      invalid: 'Ungültiger Benutzername oder Passwort',
      locked: 'Dieser Benutzer wurde gesperrt',
      required: 'Benutzername und Passwort sind erforderlich',
    },
    forms: {
      success: 'Registrierung erfolgreich!',
      required: 'Dieses Feld ist erforderlich',
      postalError: (m) => `Ungültige Postleitzahl für ${m}`,
    },
    shop: { addToCart: 'In den Warenkorb', outOfStock: 'Ausverkauft' },
    cart: { title: 'Warenkorb', empty: 'Ihr Warenkorb ist leer', free: 'Kostenlos' },
    checkout: { success: 'Vielen Dank für Ihre Bestellung!' },
  },
  fr: {
    nav: { home: 'Accueil', forms: 'Formulaires', tables: 'Tableaux', shop: 'Boutique' },
    cookieAccept: 'Tout accepter',
    login: {
      invalid: "Nom d'utilisateur ou mot de passe invalide",
      locked: 'Cet utilisateur a été bloqué',
      required: "Le nom d'utilisateur et le mot de passe sont obligatoires",
    },
    forms: {
      success: 'Inscription réussie !',
      required: 'Ce champ est obligatoire',
      postalError: (m) => `Code postal invalide pour ${m}`,
    },
    shop: { addToCart: 'Ajouter au panier', outOfStock: 'En rupture de stock' },
    cart: { title: 'Panier', empty: 'Votre panier est vide', free: 'Gratuite' },
    checkout: { success: 'Merci pour votre commande !' },
  },
  it: {
    nav: { home: 'Home', forms: 'Moduli', tables: 'Tabelle', shop: 'Negozio' },
    cookieAccept: 'Accetta tutti',
    login: {
      invalid: 'Nome utente o password non validi',
      locked: 'Questo utente è stato bloccato',
      required: 'Nome utente e password sono obbligatori',
    },
    forms: {
      success: 'Registrazione completata!',
      required: 'Questo campo è obbligatorio',
      postalError: (m) => `NPA non valido per ${m}`,
    },
    shop: { addToCart: 'Aggiungi al carrello', outOfStock: 'Esaurito' },
    cart: { title: 'Carrello', empty: 'Il tuo carrello è vuoto', free: 'Gratuita' },
    checkout: { success: 'Grazie per il tuo ordine!' },
  },
};
