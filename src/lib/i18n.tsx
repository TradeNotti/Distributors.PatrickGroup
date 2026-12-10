import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

export type Lang = 'en' | 'sw';

type Dict = Record<string, string>;

// Flat dot-namespaced keys rather than nested objects — simpler lookup,
// easier to scan for missing translations between the two dictionaries.
const en: Dict = {
  'header.cart': 'Cart',

  'ranking.notFoundPage': "This page doesn't exist.",
  'ranking.invalidLink':
    "This link isn't valid. Make sure you copied the full URL, or ask Nzei to send you your link again.",
  'ranking.loadError': 'Something went wrong while loading your stats. Please try again later.',
  'ranking.subtitle': 'Distributor Ranking',
  'ranking.deliveriesRecorded': 'deliveries recorded',
  'ranking.of': 'of',
  'ranking.rank1': "You're currently ranked #1 — no one is ahead of you.",
  'ranking.tied': "You're tied with the distributor right above you.",
  'ranking.behindOne': "You're behind by 1 delivery from the distributor above you.",
  'ranking.behindMany': "You're behind by {{count}} deliveries from the distributor above you.",

  'home.hero.title': 'Pure sunflower oil, better cooking. Everyday.',
  'home.hero.sub':
    "Great meals start with great oil. Order online and we'll deliver it free, the very next day, anywhere in Dar es Salaam. Pay cash on delivery or by bank transfer, whichever suits you.",
  'home.hero.shopNow': 'Shop Now',
  'home.products.title': 'Our Products',
  'home.products.loadError': "We couldn't load our products just now. Please try again in a moment.",
  'home.products.loading': 'Loading our oils…',
  'home.card.jerryCan': '{{size}}L jerry can',
  'home.card.perPiece': '/ piece',
  'home.card.cartonLabel': 'Carton of {{count}}: {{price}}',
  'home.card.addToCart': 'Add to Cart',
  'home.placeholder.comingSoon': 'Photo coming soon',
  'home.about.title': 'Asili ya Ladha — the Origin of Flavor',
  'home.about.body':
    "Nzei is pressed from quality Tanzanian sunflower seeds for cooking that comes out better — meal after meal. No middlemen, no guesswork — just order online, and we bring it straight to your kitchen.",
  'footer.brandLine': 'Pure sunflower oil, made for better everyday cooking.',
  'footer.getInTouch': 'Get in Touch',
  'footer.callUs': 'Call us:',
  'footer.viewCart': 'View your cart',
  'footer.delivery': 'Delivery',
  'footer.deliveryFree': 'Free, next-day delivery.',
  'footer.deliveryArea': 'Anywhere in Dar es Salaam.',
  'footer.payment': 'Payment',
  'footer.paymentMethods': 'Cash on Delivery or Bank Transfer.',
  'footer.paymentChoice': 'Pick whichever suits you at checkout.',
  'footer.rights': 'All rights reserved.',

  'pdp.loadError': 'Could not load this product right now. Please try again later.',
  'pdp.notFound': "We couldn't find that product.",
  'pdp.backToShop': 'Back to shop',
  'pdp.addToCart': 'Add to Cart',
  'pdp.addedToCart': 'Added to Cart',
  'pdp.stockingUp': 'Stocking up? A carton of {{count}} comes to {{price}}',
  'pdp.description': 'Description',
  'pdp.descriptionBody':
    "Made for better everyday cooking — clean and reliable for frying, sautéing, and every meal in between. Nzei Sunflower Oil is pressed from quality Tanzanian sunflower seeds. Order by the piece or stock up by the carton, and we'll deliver it free, next-day, anywhere in Dar es Salaam.",
  'pdp.technicalDetails': 'Technical Details',
  'pdp.size': 'Size',
  'pdp.piecesPerCarton': 'Pieces per Carton',
  'pdp.pricePerPiece': 'Price per Piece',
  'pdp.pricePerCarton': 'Price per Carton',
  'pdp.minimumOrder': 'Minimum Order',
  'pdp.minimumOrderOne': '1 piece',
  'pdp.minimumOrderMany': '{{count}} pieces',

  'sheet.byPiece': 'By Piece',
  'sheet.byCarton': 'By Carton ({{count}} pcs)',
  'sheet.minOrderOne': 'Smallest order: 1 piece — one full carton.',
  'sheet.minOrderMany': 'Smallest order: {{count}} pieces — one full carton.',
  'sheet.total': 'Total',
  'sheet.addToCart': 'Add to Cart',

  'cart.continueShopping': 'Continue shopping',
  'cart.title': 'Your Cart',
  'cart.empty': "Your cart is empty — browse our oils and add something you'll enjoy.",
  'cart.carton': 'Carton of {{count}}',
  'cart.piece': 'Piece',
  'cart.each': 'each',
  'cart.remove': 'Remove',
  'cart.total': 'Total',
  'cart.deliveryNotice': 'Free, next-day delivery anywhere in Dar es Salaam — pay cash on delivery or by bank transfer.',
  'cart.proceedToCheckout': 'Proceed to Checkout',

  'checkout.locationUnsupported': 'Location is not supported on this device.',
  'checkout.locationError':
    "No problem — we couldn't get your location, but the address above is enough to deliver your order.",
  'checkout.genericError': 'Something went wrong while placing your order.',
  'checkout.cartEmpty': 'Your cart is empty.',
  'checkout.shopNow': 'Shop Now',
  'checkout.backToCart': 'Back to cart',
  'checkout.title': 'Checkout',
  'checkout.intro':
    "Almost there — just a few details and we'll get your order on its way. Free, next-day delivery, Dar es Salaam only.",
  'checkout.fullName': 'Full name',
  'checkout.fullNamePlaceholder': 'Your name',
  'checkout.phone': 'Phone number',
  'checkout.phonePlaceholder': 'e.g. 0712 345 678',
  'checkout.address': 'Delivery address (Dar es Salaam)',
  'checkout.addressPlaceholder': 'Street, ward/area',
  'checkout.notes': 'Additional notes (optional)',
  'checkout.notesPlaceholder': 'Landmark, preferred time, etc.',
  'checkout.deliveryLocation': 'Delivery location',
  'checkout.updateLocation': 'Update',
  'checkout.locating': 'Locating…',
  'checkout.confirmLocation': 'Confirm My Location',
  'checkout.paymentMethod': 'Payment method',
  'checkout.cashHint': 'Simple — just have the total ready for our rider when your order arrives.',
  'checkout.accountName': 'Account name',
  'checkout.bank': 'Bank',
  'checkout.accountNumber': 'Account number',
  'checkout.bankHint': 'Transfer the total below, then keep your receipt handy for our rider at delivery.',
  'checkout.total': 'Total',
  'checkout.placingOrder': 'Placing order…',
  'checkout.placeOrder': 'Place Order',

  'payment.cash': 'Cash on Delivery',
  'payment.bank_transfer': 'Bank Transfer',

  'order.cancelled': 'This order was cancelled.',
  'order.status.placed': 'Placed',
  'order.status.confirmed': 'Confirmed',
  'order.status.loaded': 'Loaded',
  'order.status.out_for_delivery': 'Out for Delivery',
  'order.status.delivered': 'Delivered',
  'order.notFound': "We couldn't find that order.",
  'order.backToShop': 'Back to shop',
  'order.loadError': 'Something went wrong while loading your order. Please try again later.',
  'order.thankYou': 'Thank you for choosing Nzei!',
  'order.confirmed': "Your order is in. We'll have it at your door free of charge, next-day, anywhere in Dar es Salaam.",
  'order.orderStatus': 'Order Status',
  'order.deliverTo': 'Deliver To',
  'order.notes': 'Notes',
  'order.payment': 'Payment',
  'order.paymentPending': 'Payment status: Pending confirmation',
  'order.paymentPaid': 'Payment status: Paid',
  'order.orderSummary': 'Order Summary',
  'order.carton': 'Carton',
  'order.piece': 'Piece',
  'order.total': 'Total',
  'order.cancelling': 'Cancelling…',
  'order.cancelOrder': 'Cancel Order',
  'order.backToShopBtn': 'Back to Shop',
  'order.confirmCancel': 'Cancel this order?',
  'order.cancelError': 'Could not cancel this order.',
};

const sw: Dict = {
  'header.cart': 'Kikapu',

  'ranking.notFoundPage': 'Ukurasa huu haupo.',
  'ranking.invalidLink':
    'Kiungo hiki si sahihi. Hakikisha umenakili URL nzima, au muulize Nzei akupe kiungo chako tena.',
  'ranking.loadError': 'Hitilafu imetokea wakati wa kupakia takwimu zako. Tafadhali jaribu tena baadaye.',
  'ranking.subtitle': 'Nafasi ya Msambazaji',
  'ranking.deliveriesRecorded': 'usafirishaji uliorekodiwa',
  'ranking.of': 'kati ya',
  'ranking.rank1': 'Kwa sasa upo nafasi ya #1 — hakuna aliye juu yako.',
  'ranking.tied': 'Uko sawa na msambazaji aliye juu yako moja kwa moja.',
  'ranking.behindOne': 'Uko nyuma kwa usafirishaji 1 wa msambazaji aliye juu yako.',
  'ranking.behindMany': 'Uko nyuma kwa usafirishaji {{count}} wa msambazaji aliye juu yako.',

  'home.hero.title': 'Mafuta safi ya alizeti, upishi bora. Kila siku.',
  'home.hero.sub':
    'Chakula kizuri huanzia na mafuta mazuri. Agiza mtandaoni na tutakufikishia bure, siku inayofuata, popote ndani ya Dar es Salaam. Lipa ukipokea au kwa kuhamisha benki, chaguo ni lako.',
  'home.hero.shopNow': 'Nunua Sasa',
  'home.products.title': 'Bidhaa Zetu',
  'home.products.loadError': 'Imeshindwa kupakia bidhaa zetu kwa sasa. Tafadhali jaribu tena baada ya muda.',
  'home.products.loading': 'Inapakia mafuta yetu…',
  'home.card.jerryCan': 'Chupa ya lita {{size}}',
  'home.card.perPiece': '/ kipande',
  'home.card.cartonLabel': 'Katoni ya {{count}}: {{price}}',
  'home.card.addToCart': 'Ongeza kwenye Kikapu',
  'home.placeholder.comingSoon': 'Picha inakuja hivi karibuni',
  'home.about.title': 'Asili ya Ladha — Chanzo cha Ladha',
  'home.about.body':
    'Nzei hutengenezwa kutoka mbegu bora za alizeti za Tanzania kwa upishi unaozidi kuwa bora — mlo baada ya mlo. Hakuna madalali, hakuna mashaka — agiza tu mtandaoni, na tutakuletea moja kwa moja jikoni kwako.',
  'footer.brandLine': 'Mafuta safi ya alizeti, kwa upishi bora wa kila siku.',
  'footer.getInTouch': 'Wasiliana Nasi',
  'footer.callUs': 'Piga simu:',
  'footer.viewCart': 'Angalia kikapu chako',
  'footer.delivery': 'Usafirishaji',
  'footer.deliveryFree': 'Bure, siku inayofuata.',
  'footer.deliveryArea': 'Popote ndani ya Dar es Salaam.',
  'footer.payment': 'Malipo',
  'footer.paymentMethods': 'Lipa Ukipokea au Kuhamisha Benki.',
  'footer.paymentChoice': 'Chagua utakavyopenda wakati wa malipo.',
  'footer.rights': 'Haki zote zimehifadhiwa.',

  'pdp.loadError': 'Imeshindwa kupakia bidhaa hii kwa sasa. Tafadhali jaribu tena baadaye.',
  'pdp.notFound': 'Hatukuweza kupata bidhaa hiyo.',
  'pdp.backToShop': 'Rudi dukani',
  'pdp.addToCart': 'Ongeza kwenye Kikapu',
  'pdp.addedToCart': 'Imeongezwa kwenye Kikapu',
  'pdp.stockingUp': 'Unataka kuhifadhi zaidi? Katoni ya {{count}} ni {{price}}',
  'pdp.description': 'Maelezo',
  'pdp.descriptionBody':
    'Imeundwa kwa upishi bora wa kila siku — safi na ya kutegemewa kwa kukaanga, kupika na kila mlo. Mafuta ya Alizeti ya Nzei hutengenezwa kutoka mbegu bora za alizeti za Tanzania. Agiza kwa kipande au hifadhi kwa katoni, na tutakufikishia bure, siku inayofuata, popote ndani ya Dar es Salaam.',
  'pdp.technicalDetails': 'Maelezo ya Kiufundi',
  'pdp.size': 'Ujazo',
  'pdp.piecesPerCarton': 'Vipande kwa Katoni',
  'pdp.pricePerPiece': 'Bei kwa Kipande',
  'pdp.pricePerCarton': 'Bei kwa Katoni',
  'pdp.minimumOrder': 'Agizo la Chini',
  'pdp.minimumOrderOne': 'kipande 1',
  'pdp.minimumOrderMany': 'vipande {{count}}',

  'sheet.byPiece': 'Kwa Kipande',
  'sheet.byCarton': 'Kwa Katoni (vipande {{count}})',
  'sheet.minOrderOne': 'Agizo dogo zaidi: kipande 1 — katoni moja kamili.',
  'sheet.minOrderMany': 'Agizo dogo zaidi: vipande {{count}} — katoni moja kamili.',
  'sheet.total': 'Jumla',
  'sheet.addToCart': 'Ongeza kwenye Kikapu',

  'cart.continueShopping': 'Endelea kununua',
  'cart.title': 'Kikapu Chako',
  'cart.empty': 'Kikapu chako ni tupu — angalia mafuta yetu na ongeza kitu utakachopenda.',
  'cart.carton': 'Katoni ya {{count}}',
  'cart.piece': 'Kipande',
  'cart.each': 'kila moja',
  'cart.remove': 'Ondoa',
  'cart.total': 'Jumla',
  'cart.deliveryNotice': 'Usafirishaji bure, siku inayofuata, popote Dar es Salaam — lipa ukipokea au kwa kuhamisha benki.',
  'cart.proceedToCheckout': 'Endelea na Malipo',

  'checkout.locationUnsupported': 'Kifaa hiki hakiwezeshi kutambua eneo.',
  'checkout.locationError':
    'Hakuna shida — tumeshindwa kupata eneo lako, lakini anwani hapo juu inatosha kukufikishia agizo lako.',
  'checkout.genericError': 'Hitilafu imetokea wakati wa kuweka agizo lako.',
  'checkout.cartEmpty': 'Kikapu chako ni tupu.',
  'checkout.shopNow': 'Nunua Sasa',
  'checkout.backToCart': 'Rudi kwenye kikapu',
  'checkout.title': 'Malipo',
  'checkout.intro':
    'Karibu kumaliza — maelezo machache tu na tutaanza kusafirisha agizo lako. Usafirishaji bure, siku inayofuata, Dar es Salaam pekee.',
  'checkout.fullName': 'Jina kamili',
  'checkout.fullNamePlaceholder': 'Jina lako',
  'checkout.phone': 'Namba ya simu',
  'checkout.phonePlaceholder': 'mfano: 0712 345 678',
  'checkout.address': 'Anwani ya utoaji (Dar es Salaam)',
  'checkout.addressPlaceholder': 'Mtaa, kata/eneo',
  'checkout.notes': 'Maelezo ya ziada (hiari)',
  'checkout.notesPlaceholder': 'Alama, muda unaopendelea, n.k.',
  'checkout.deliveryLocation': 'Eneo la utoaji',
  'checkout.updateLocation': 'Badilisha',
  'checkout.locating': 'Inatafuta eneo…',
  'checkout.confirmLocation': 'Thibitisha Eneo Langu',
  'checkout.paymentMethod': 'Njia ya malipo',
  'checkout.cashHint': 'Rahisi — andaa kiasi kinachohitajika kwa ajili ya rider wakati agizo lako linapofika.',
  'checkout.accountName': 'Jina la akaunti',
  'checkout.bank': 'Benki',
  'checkout.accountNumber': 'Namba ya akaunti',
  'checkout.bankHint': 'Hamisha kiasi kilicho hapa chini, kisha hifadhi risiti yako kwa ajili ya rider wakati wa kufikisha.',
  'checkout.total': 'Jumla',
  'checkout.placingOrder': 'Inaweka agizo…',
  'checkout.placeOrder': 'Weka Agizo',

  'payment.cash': 'Lipa Ukipokea',
  'payment.bank_transfer': 'Kuhamisha Benki',

  'order.cancelled': 'Agizo hili limefutwa.',
  'order.status.placed': 'Limewekwa',
  'order.status.confirmed': 'Limethibitishwa',
  'order.status.loaded': 'Limepakiwa',
  'order.status.out_for_delivery': 'Linasafirishwa',
  'order.status.delivered': 'Limefikishwa',
  'order.notFound': 'Hatukuweza kupata agizo hilo.',
  'order.backToShop': 'Rudi dukani',
  'order.loadError': 'Hitilafu imetokea wakati wa kupakia agizo lako. Tafadhali jaribu tena baadaye.',
  'order.thankYou': 'Asante kwa kuchagua Nzei!',
  'order.confirmed': 'Agizo lako limepokelewa. Tutakufikishia bure, siku inayofuata, popote ndani ya Dar es Salaam.',
  'order.orderStatus': 'Hali ya Agizo',
  'order.deliverTo': 'Inasafirishwa Kwenda',
  'order.notes': 'Maelezo',
  'order.payment': 'Malipo',
  'order.paymentPending': 'Hali ya malipo: Inasubiri uthibitisho',
  'order.paymentPaid': 'Hali ya malipo: Imelipwa',
  'order.orderSummary': 'Muhtasari wa Agizo',
  'order.carton': 'Katoni',
  'order.piece': 'Kipande',
  'order.total': 'Jumla',
  'order.cancelling': 'Inafuta…',
  'order.cancelOrder': 'Futa Agizo',
  'order.backToShopBtn': 'Rudi Dukani',
  'order.confirmCancel': 'Una uhakika unataka kufuta agizo hili?',
  'order.cancelError': 'Imeshindwa kufuta agizo hili.',
};

const DICTS: Record<Lang, Dict> = { en, sw };

type LanguageContextValue = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = 'nzei-lang';

function loadStoredLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'sw' ? 'sw' : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => loadStoredLang());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Private browsing / storage disabled — language choice just won't persist across reloads.
    }
  }, [lang]);

  function t(key: string, vars?: Record<string, string | number>): string {
    let str = DICTS[lang][key] ?? en[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll(`{{${k}}}`, String(v));
      }
    }
    return str;
  }

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}
