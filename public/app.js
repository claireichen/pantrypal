'use strict';

const state = {
  items: [], location: 'all', category: 'all', sort: 'expiration', lowStockOnly: false, search: '', deleteId: null,
  availableOnly: false,
  recipeFilters: { diet: 'any', allergies: [], customAllergies: [] },
  customRecipes: readLocal('pantrypal-recipes', []),
  shopping: readLocal('pantrypal-shopping', []),
  apiRecipes: [],
  recipeApiStatus: 'idle',
  recipeFetchToken: 0,
  selectedRecipeId: null,
  shoppingTransferId: null,
  tutorialCompleted: false,
  tutorialStep: 0,
  notificationSettings: readObjectLocal('pantrypal-notifications', { days: 3, inApp: true, browser: false }),
  authEnabled: false,
  authMode: 'signin',
  household: null,
  receiptFile: null,
  receiptPreviewUrl: '',
  receiptItems: [],
  groceryFile: null,
  groceryPreviewUrl: '',
  groceryItems: [],
  activeTab: ['inventory', 'insights', 'recipes', 'shopping'].includes(localStorage.getItem('pantrypal-active-tab'))
    ? localStorage.getItem('pantrypal-active-tab')
    : 'inventory',
  session: readSession()
};

const elements = {
  list: document.querySelector('#item-list'),
  empty: document.querySelector('#empty-state'),
  message: document.querySelector('#message'),
  search: document.querySelector('#search'),
  dialog: document.querySelector('#item-dialog'),
  deleteDialog: document.querySelector('#delete-dialog'),
  form: document.querySelector('#item-form'),
  title: document.querySelector('#form-title'),
  kicker: document.querySelector('#form-kicker'),
  id: document.querySelector('#item-id'),
  name: document.querySelector('#name'),
  duplicateWarning: document.querySelector('#duplicate-warning'),
  duplicateWarningCopy: document.querySelector('#duplicate-warning-copy'),
  location: document.querySelector('#location'),
  category: document.querySelector('#category'),
  categoryFilter: document.querySelector('#category-filter'),
  inventorySort: document.querySelector('#inventory-sort'),
  lowStockOnly: document.querySelector('#low-stock-only'),
  quantity: document.querySelector('#quantity'),
  unit: document.querySelector('#unit'),
  expirationDate: document.querySelector('#expirationDate'),
  expirationSuggestion: document.querySelector('#expiration-suggestion'),
  expirationSuggestionCopy: document.querySelector('#expiration-suggestion-copy'),
  useExpirationSuggestion: document.querySelector('#use-expiration-suggestion'),
  notes: document.querySelector('#notes'),
  save: document.querySelector('.save-button'),
  receiptDialog: document.querySelector('#receipt-dialog'),
  receiptUploadStep: document.querySelector('#receipt-upload-step'),
  receiptReviewStep: document.querySelector('#receipt-review-step'),
  receiptImage: document.querySelector('#receipt-image'),
  receiptPreview: document.querySelector('#receipt-preview'),
  receiptPreviewImage: document.querySelector('#receipt-preview-image'),
  receiptFileName: document.querySelector('#receipt-file-name'),
  receiptProgress: document.querySelector('#receipt-progress'),
  receiptProgressLabel: document.querySelector('#receipt-progress-label'),
  receiptProgressValue: document.querySelector('#receipt-progress-value'),
  receiptProgressBar: document.querySelector('#receipt-progress-bar'),
  receiptError: document.querySelector('#receipt-error'),
  scanReceipt: document.querySelector('#scan-receipt'),
  receiptItems: document.querySelector('#receipt-items'),
  receiptReviewEmpty: document.querySelector('#receipt-review-empty'),
  addReceiptItems: document.querySelector('#add-receipt-items'),
  groceryDialog: document.querySelector('#grocery-dialog'),
  groceryUploadStep: document.querySelector('#grocery-upload-step'),
  groceryReviewStep: document.querySelector('#grocery-review-step'),
  groceryImage: document.querySelector('#grocery-image'),
  groceryPreview: document.querySelector('#grocery-preview'),
  groceryPreviewImage: document.querySelector('#grocery-preview-image'),
  groceryFileName: document.querySelector('#grocery-file-name'),
  groceryProgress: document.querySelector('#grocery-progress'),
  groceryProgressLabel: document.querySelector('#grocery-progress-label'),
  groceryProgressValue: document.querySelector('#grocery-progress-value'),
  groceryProgressBar: document.querySelector('#grocery-progress-bar'),
  groceryError: document.querySelector('#grocery-error'),
  detectGroceries: document.querySelector('#detect-groceries'),
  groceryItems: document.querySelector('#grocery-items'),
  groceryReviewEmpty: document.querySelector('#grocery-review-empty'),
  addGroceryItems: document.querySelector('#add-grocery-items'),
  deleteName: document.querySelector('#delete-name'),
  recipeDialog: document.querySelector('#recipe-dialog'),
  recipeForm: document.querySelector('#recipe-form'),
  recipeList: document.querySelector('#recipe-list'),
  recipeSummary: document.querySelector('#recipe-summary'),
  recipeProvider: document.querySelector('#recipe-provider'),
  recipeImage: document.querySelector('#recipe-image'),
  recipeImagePreview: document.querySelector('#recipe-image-preview'),
  recipeImagePreviewImg: document.querySelector('#recipe-image-preview-img'),
  saveRecipe: document.querySelector('#save-recipe'),
  availableOnly: document.querySelector('#available-only'),
  recipeDietFilter: document.querySelector('#recipe-diet-filter'),
  allergyFilter: document.querySelector('#allergy-filter'),
  allergyFilterCount: document.querySelector('#allergy-filter-count'),
  allergyOptions: [...document.querySelectorAll('.allergy-options input')],
  customAllergyInput: document.querySelector('#custom-allergy-input'),
  addCustomAllergy: document.querySelector('#add-custom-allergy'),
  customAllergyList: document.querySelector('#custom-allergy-list'),
  clearRecipeFilters: document.querySelector('#clear-recipe-filters'),
  recipeDetailDialog: document.querySelector('#recipe-detail-dialog'),
  recipeDetailForm: document.querySelector('#recipe-detail-form'),
  detailImage: document.querySelector('#detail-image'),
  detailProvider: document.querySelector('#detail-provider'),
  detailTitle: document.querySelector('#detail-title'),
  detailMeta: document.querySelector('#detail-meta'),
  detailIngredients: document.querySelector('#detail-ingredients'),
  detailDirections: document.querySelector('#detail-directions'),
  detailSource: document.querySelector('#detail-source'),
  consumptionList: document.querySelector('#consumption-list'),
  cookRecipe: document.querySelector('#cook-recipe'),
  shoppingList: document.querySelector('#shopping-list'),
  shoppingEmpty: document.querySelector('#shopping-empty'),
  shoppingCount: document.querySelector('#shopping-count'),
  shoppingTabCount: document.querySelector('#shopping-tab-count'),
  appTabs: [...document.querySelectorAll('[data-app-tab]')],
  appPanels: [...document.querySelectorAll('.app-tab-panel')],
  notificationDialog: document.querySelector('#notification-dialog'),
  notificationForm: document.querySelector('#notification-form'),
  notificationDays: document.querySelector('#notification-days'),
  inAppNotifications: document.querySelector('#in-app-notifications'),
  browserNotifications: document.querySelector('#browser-notifications'),
  browserNotificationStatus: document.querySelector('#browser-notification-status'),
  enableBrowserNotifications: document.querySelector('#enable-browser-notifications'),
  notificationBadge: document.querySelector('#notification-badge'),
  expirationAlert: document.querySelector('#expiration-alert'),
  expirationAlertCopy: document.querySelector('#expiration-alert-copy'),
  accountButton: document.querySelector('#account-button'),
  accountEmail: document.querySelector('#account-email'),
  householdButton: document.querySelector('#household-button'),
  householdButtonName: document.querySelector('#household-button-name'),
  householdMemberCount: document.querySelector('#household-member-count'),
  householdTitle: document.querySelector('#household-title'),
  householdRole: document.querySelector('#household-role'),
  householdNameForm: document.querySelector('#household-name-form'),
  householdName: document.querySelector('#household-name'),
  householdInviteCode: document.querySelector('#household-invite-code'),
  householdMembersCount: document.querySelector('#household-members-count'),
  householdMembersList: document.querySelector('#household-members-list'),
  joinHouseholdForm: document.querySelector('#join-household-form'),
  joinHouseholdCode: document.querySelector('#join-household-code'),
  householdMessage: document.querySelector('#household-message'),
  authDialog: document.querySelector('#auth-dialog'),
  authForm: document.querySelector('#auth-form'),
  authEmail: document.querySelector('#auth-email'),
  authPassword: document.querySelector('#auth-password'),
  authPasswordConfirm: document.querySelector('#auth-password-confirm'),
  authMessage: document.querySelector('#auth-message'),
  authSubmit: document.querySelector('#auth-submit'),
  googleAuthButton: document.querySelector('#google-auth-button'),
  signedOutPanel: document.querySelector('#signed-out-panel'),
  signedInPanel: document.querySelector('#signed-in-panel'),
  signedInEmail: document.querySelector('#signed-in-email'),
  closeAuth: document.querySelector('#close-auth'),
  tutorialDialog: document.querySelector('#tutorial-dialog'),
  tutorialCard: document.querySelector('#tutorial-card'),
  tutorialProgress: document.querySelector('#tutorial-progress'),
  tutorialVisual: document.querySelector('#tutorial-visual'),
  tutorialTitle: document.querySelector('#tutorial-title'),
  tutorialDescription: document.querySelector('#tutorial-description'),
  tutorialDots: document.querySelector('#tutorial-dots'),
  tutorialBack: document.querySelector('#tutorial-back'),
  tutorialNext: document.querySelector('#tutorial-next')
};

const locationDetails = {
  refrigerator: { label: 'Refrigerator', icon: '❄' },
  freezer: { label: 'Freezer', icon: '◆' },
  pantry: { label: 'Pantry', icon: '◫' }
};

const categoryDetails = {
  vegetables: { label: 'Vegetables', icon: '◉' },
  fruit: { label: 'Fruit', icon: '●' },
  meat: { label: 'Meat', icon: '◆' },
  seafood: { label: 'Seafood', icon: '≈' },
  dairy: { label: 'Dairy & eggs', icon: '○' },
  grains: { label: 'Grains & bread', icon: '▧' },
  'pantry-staples': { label: 'Pantry staples', icon: '◇' },
  snacks: { label: 'Snacks', icon: '✦' },
  beverages: { label: 'Beverages', icon: '◒' },
  other: { label: 'Other', icon: '·' }
};

const categoryKeywords = {
  vegetables: ['spinach', 'lettuce', 'kale', 'carrot', 'onion', 'garlic', 'broccoli', 'pepper', 'tomato', 'potato', 'mushroom', 'celery', 'cucumber', 'zucchini', 'cabbage', 'corn', 'pea', 'bean sprout'],
  fruit: ['apple', 'banana', 'orange', 'lemon', 'lime', 'berry', 'berries', 'grape', 'mango', 'avocado', 'peach', 'pear', 'melon', 'pineapple'],
  meat: ['chicken', 'beef', 'pork', 'turkey', 'lamb', 'bacon', 'sausage', 'ham', 'steak'],
  seafood: ['fish', 'salmon', 'tuna', 'shrimp', 'prawn', 'crab', 'lobster', 'cod', 'tilapia'],
  dairy: ['milk', 'cheese', 'yogurt', 'butter', 'cream', 'egg'],
  grains: ['bread', 'rice', 'pasta', 'noodle', 'oat', 'flour', 'tortilla', 'cereal', 'quinoa'],
  'pantry-staples': ['oil', 'vinegar', 'salt', 'sugar', 'spice', 'sauce', 'broth', 'stock', 'bean', 'lentil', 'chickpea', 'tapioca'],
  snacks: ['chip', 'cracker', 'cookie', 'popcorn', 'chocolate', 'candy', 'nut'],
  beverages: ['juice', 'soda', 'coffee', 'tea', 'water', 'drink']
};

const shelfLifeDays = {
  refrigerator: { vegetables: 7, fruit: 7, meat: 3, seafood: 2, dairy: 10, grains: 14, 'pantry-staples': 30, snacks: 30, beverages: 14, other: 7 },
  freezer: { vegetables: 240, fruit: 180, meat: 180, seafood: 120, dairy: 60, grains: 90, 'pantry-staples': 180, snacks: 120, beverages: 120, other: 90 },
  pantry: { vegetables: 14, fruit: 14, meat: 7, seafood: 3, dairy: 14, grains: 180, 'pantry-staples': 365, snacks: 120, beverages: 180, other: 60 }
};

const lowStockThresholds = { item: 2, oz: 8, lb: 1, g: 250, kg: 0.5, cup: 1, can: 1, bottle: 1, box: 1, bag: 1 };

const commonStaples = ['water', 'salt', 'pepper', 'oil', 'sugar'];
const tutorialSteps = [
  {
    target: '#open-add-menu',
    tab: 'inventory',
    visual: '＋',
    title: 'Add your first ingredient',
    description: 'Start your inventory here. Add the quantity, storage location, ingredient type, and expiration date.'
  },
  {
    target: '#category-filter',
    tab: 'inventory',
    visual: '⌕',
    title: 'Find exactly what you have',
    description: 'Filter inventory by refrigerator, freezer, pantry, or ingredient type. Search works alongside these filters.'
  },
  {
    target: '#insights-tab',
    tab: 'insights',
    visual: '↗',
    title: 'Understand your inventory',
    description: 'The Insights tab summarizes expiration risk, category balance, and ingredients that are running low.'
  },
  {
    target: '#recipes-tab',
    tab: 'recipes',
    visual: '◒',
    title: 'Cook with what you have',
    description: 'PantryPal opened the Recipes tab. Recommendations use your inventory and prioritize food that expires soon.'
  },
  {
    target: '#shopping-tab',
    tab: 'shopping',
    visual: '+',
    title: 'Shop only for what is missing',
    description: 'The Shopping tab keeps recipe gaps and everyday grocery needs together. Purchased items can move directly into inventory.'
  },
  {
    target: '#open-notification-settings',
    tab: 'inventory',
    visual: '♢',
    title: 'Stay ahead of expiration dates',
    description: 'Choose when PantryPal should remind you about food that needs to be used soon. You can replay this tour anytime.'
  }
];
let recipePreviewUrl = '';

function escapeHtml(value) {
  const node = document.createElement('div');
  node.textContent = String(value ?? '');
  return node.innerHTML;
}

function readLocal(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function readObjectLocal(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (!value || Array.isArray(value) || typeof value !== 'object') return fallback;
    const days = [1, 3, 5, 7].includes(Number(value.days)) ? Number(value.days) : fallback.days;
    return { days, inApp: value.inApp !== false, browser: value.browser === true };
  } catch {
    return fallback;
  }
}

function recipeFilterStorageKey() {
  return `pantrypal-recipe-filters-${state.session?.user?.id || 'local-user'}`;
}

function recipeFiltersActive() {
  return state.recipeFilters.diet !== 'any' || state.recipeFilters.allergies.length > 0 || state.recipeFilters.customAllergies.length > 0;
}

function syncRecipeFilterControls() {
  if (!elements.recipeDietFilter) return;
  elements.recipeDietFilter.value = state.recipeFilters.diet;
  elements.allergyOptions.forEach((input) => {
    input.checked = state.recipeFilters.allergies.includes(input.value);
  });
  elements.customAllergyList.innerHTML = state.recipeFilters.customAllergies.map((allergy) => `
    <span class="custom-allergy-chip">${escapeHtml(allergy)}
      <button type="button" data-remove-custom-allergy="${escapeHtml(allergy)}" aria-label="Remove ${escapeHtml(allergy)} allergy">×</button>
    </span>`).join('');
  const count = state.recipeFilters.allergies.length + state.recipeFilters.customAllergies.length;
  elements.allergyFilterCount.textContent = String(count);
  elements.allergyFilterCount.hidden = count === 0;
  elements.clearRecipeFilters.hidden = !recipeFiltersActive();
}

function loadRecipeFilters() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(recipeFilterStorageKey())) || {};
  } catch {
    saved = {};
  }
  state.recipeFilters = window.RecipeFilters?.sanitize(saved) || { diet: 'any', allergies: [], customAllergies: [] };
  syncRecipeFilterControls();
}

function saveRecipeFilters() {
  localStorage.setItem(recipeFilterStorageKey(), JSON.stringify(state.recipeFilters));
}

function readSession() {
  try {
    const value = JSON.parse(localStorage.getItem('pantrypal-session'));
    return value && typeof value.accessToken === 'string' && typeof value.refreshToken === 'string' ? value : null;
  } catch {
    return null;
  }
}

function storeSession(session) {
  state.session = session;
  if (session) localStorage.setItem('pantrypal-session', JSON.stringify(session));
  else localStorage.removeItem('pantrypal-session');
}

function normalizeSession(payload, fallbackUser) {
  if (!payload?.access_token || !payload?.refresh_token) return null;
  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresAt: Date.now() + (Number(payload.expires_in || 3600) * 1000),
    user: payload.user || fallbackUser || null
  };
}

function normalized(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
}

function duplicateKey(value) {
  return normalized(value).split(' ').map((word) => word.length > 3 ? word.replace(/s$/, '') : word).join(' ');
}

function findDuplicateItem(name, excludeId = null) {
  const key = duplicateKey(name);
  if (!key) return null;
  return state.items.find((item) => String(item.id) !== String(excludeId || '') && duplicateKey(item.name) === key) || null;
}

function duplicateDescription(item) {
  return `${formatQuantity(item)} in the ${locationDetails[item.location].label.toLowerCase()}`;
}

function updateDuplicateWarning() {
  const duplicate = findDuplicateItem(elements.name.value, elements.id.value);
  elements.duplicateWarning.hidden = !duplicate;
  elements.duplicateWarningCopy.textContent = duplicate ? `${duplicateDescription(duplicate)}. You can still save a separate entry.` : '';
  return duplicate;
}

const ingredientVisuals = [
  [['baby spinach', 'spinach', 'kale', 'lettuce', 'cabbage'], 'spinach', 'leafy-greens'],
  [['rice'], 'rice', 'rice'],
  [['pasta', 'spaghetti', 'noodle', 'macaroni'], 'spaghetti', 'pasta'],
  [['banana'], 'banana', 'banana'],
  [['egg'], 'egg', 'eggs'],
  [['yogurt'], 'yogurt', 'yogurt'],
  [['milk'], 'milk', 'milk'],
  [['heavy cream', 'cream'], 'heavy_cream', 'cream'],
  [['cheese'], 'cheese', 'cheese'],
  [['parmesan'], 'parmesan', 'parmesan'],
  [['carrot'], 'carrots', 'carrots'],
  [['onion'], 'onion', 'onion'],
  [['garlic'], 'garlic', 'garlic'],
  [['tortilla', 'flatbread', 'pita'], 'tortillas', 'flatbread'],
  [['salsa', 'tomato'], 'tomato', 'tomato'],
  [['black bean', 'kidney bean', 'bean'], 'black_beans', 'beans'],
  [['lentil'], 'lentils', 'lentils'],
  [['chickpea'], 'chickpeas', 'chickpeas'],
  [['pea'], 'peas', 'peas'],
  [['blueberry', 'blueberries'], 'blueberries', 'blueberries'],
  [['frozen fruit', 'berry', 'berries', 'strawberry', 'raspberry'], 'raspberries', 'berries'],
  [['apple'], 'apples', 'apple'],
  [['orange', 'tangerine'], 'orange', 'orange'],
  [['lemon', 'lime'], 'lemon', 'citrus'],
  [['avocado'], 'avocado', 'avocado'],
  [['potato', 'apotato', 'potaties'], 'potatoes', 'potato'],
  [['broccoli'], 'broccoli', 'broccoli'],
  [['asparagus'], 'asparagus', 'asparagus'],
  [['pepper'], 'green_pepper', 'pepper'],
  [['corn'], 'sweetcorn', 'corn'],
  [['mushroom'], 'mushrooms', 'mushroom'],
  [['cucumber', 'pickle'], 'cucumber', 'cucumber'],
  [['chicken', 'turkey'], 'chicken', 'poultry'],
  [['beef', 'steak'], 'beef', 'beef'],
  [['pork', 'lamb'], 'pork', 'meat'],
  [['bacon'], 'bacon', 'bacon'],
  [['shrimp', 'prawn'], 'prawns', 'shrimp'],
  [['fish', 'salmon', 'tuna', 'cod', 'tilapia'], 'salmon', 'fish'],
  [['bread', 'bagel', 'bun'], 'bread', 'bread'],
  [['oat'], 'oats', 'oats'],
  [['flour', 'quinoa'], 'flour', 'grain'],
  [['cereal', 'granola'], 'grape_nut_cereal', 'cereal'],
  [['cookie'], 'peanut_cookies', 'cookie'],
  [['cracker', 'chip'], 'plain_chocolate', 'snack'],
  [['chocolate'], 'plain_chocolate', 'chocolate'],
  [['coffee', 'tea'], 'milk', 'drink'],
  [['juice'], 'orange_juice', 'juice'],
  [['water'], 'water', 'water']
];

const categoryPhotos = {
  vegetables: 'asparagus', fruit: 'apples', meat: 'beef', seafood: 'salmon', dairy: 'milk',
  grains: 'rice', 'pantry-staples': 'black_beans', snacks: 'plain_chocolate',
  beverages: 'orange_juice', other: 'parsley'
};

function ingredientPhotoUrl(name) {
  return `https://www.themealdb.com/images/ingredients/${name}-small.png`;
}

function ingredientVisual(item) {
  const name = normalized(item.name);
  const match = ingredientVisuals.find(([keywords]) => keywords.some((keyword) => {
    const phrase = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^| )${phrase}s?(?: |$)`).test(name);
  }));
  if (match) return { photo: match[1], key: match[2] };
  const category = itemCategory(item);
  return { photo: categoryPhotos[category], key: category };
}

function ingredientArtwork(item) {
  const category = itemCategory(item);
  const visual = ingredientVisual(item);
  const fallback = categoryPhotos[category];
  return `<div class="ingredient-image ingredient-image-${category}" data-ingredient-visual="${visual.key}">
    <img src="${ingredientPhotoUrl(visual.photo)}" data-fallback-photo="${ingredientPhotoUrl(fallback)}" alt="${escapeHtml(item.name)}" loading="lazy" decoding="async">
  </div>`;
}

function inferCategory(name) {
  const value = normalized(name);
  return Object.entries(categoryKeywords).find(([, keywords]) => keywords.some((keyword) => value.includes(keyword)))?.[0] || 'other';
}

function itemCategory(item) {
  return categoryDetails[item.category] ? item.category : inferCategory(item.name);
}

function defaultReceiptLocation(category) {
  return ['vegetables', 'fruit', 'meat', 'seafood', 'dairy'].includes(category) ? 'refrigerator' : 'pantry';
}

function receiptSelectOptions(details, selected) {
  return Object.entries(details).map(([value, detail]) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${escapeHtml(detail.label)}</option>`).join('');
}

function resetReceiptScanner() {
  if (state.receiptPreviewUrl) URL.revokeObjectURL(state.receiptPreviewUrl);
  state.receiptFile = null;
  state.receiptPreviewUrl = '';
  state.receiptItems = [];
  elements.receiptImage.value = '';
  elements.receiptPreview.hidden = true;
  elements.receiptProgress.hidden = true;
  elements.receiptUploadStep.hidden = false;
  elements.receiptReviewStep.hidden = true;
  elements.receiptError.textContent = '';
  elements.receiptProgressBar.value = 0;
  elements.receiptProgressValue.textContent = '0%';
  elements.scanReceipt.disabled = true;
  elements.scanReceipt.textContent = 'Scan receipt';
}

function closeReceiptScanner() {
  elements.receiptDialog.close();
  resetReceiptScanner();
}

function setReceiptProgress(status, progress = 0) {
  const percent = Math.max(0, Math.min(100, Math.round(progress * 100)));
  const labels = {
    'loading tesseract core': 'Loading scanner…',
    'initializing tesseract': 'Starting text recognition…',
    'loading language traineddata': 'Loading English recognition…',
    'initializing api': 'Preparing receipt…',
    'recognizing text': 'Reading receipt items…'
  };
  elements.receiptProgressLabel.textContent = labels[status] || 'Reading receipt…';
  elements.receiptProgressBar.value = percent;
  elements.receiptProgressValue.textContent = `${percent}%`;
}

function renderReceiptItems() {
  elements.receiptItems.innerHTML = state.receiptItems.map((item, index) => {
    const category = inferCategory(item.name);
    const location = defaultReceiptLocation(category);
    const duplicate = findDuplicateItem(item.name);
    return `<div class="receipt-item ${duplicate ? 'receipt-item-duplicate' : ''}" data-receipt-row="${index}">
      <input type="checkbox" ${duplicate ? 'data-auto-duplicate="true"' : 'checked'} aria-label="Add ${escapeHtml(item.name)}">
      <label><span>Item</span><input data-receipt-name maxlength="80" value="${escapeHtml(item.name)}"><small class="receipt-duplicate" ${duplicate ? '' : 'hidden'}>${duplicate ? `Already have ${escapeHtml(duplicateDescription(duplicate))}` : ''}</small></label>
      <label><span>Qty</span><input data-receipt-quantity type="number" min="0.01" max="100000" step="0.01" value="${item.quantity}"></label>
      <label><span>Stored in</span><select data-receipt-location>${receiptSelectOptions(locationDetails, location)}</select></label>
      <label><span>Type</span><select data-receipt-category>${receiptSelectOptions(categoryDetails, category)}</select></label>
    </div>`;
  }).join('');
  elements.receiptReviewEmpty.hidden = state.receiptItems.length > 0;
  elements.addReceiptItems.disabled = state.receiptItems.length === 0;
}

function showReceiptReview(items) {
  state.receiptItems = items;
  renderReceiptItems();
  elements.receiptUploadStep.hidden = true;
  elements.receiptReviewStep.hidden = false;
}

let groceryDetectionModel = null;

function resetGroceryCamera() {
  if (state.groceryPreviewUrl) URL.revokeObjectURL(state.groceryPreviewUrl);
  state.groceryFile = null;
  state.groceryPreviewUrl = '';
  state.groceryItems = [];
  elements.groceryImage.value = '';
  elements.groceryPreview.hidden = true;
  elements.groceryProgress.hidden = true;
  elements.groceryUploadStep.hidden = false;
  elements.groceryReviewStep.hidden = true;
  elements.groceryError.textContent = '';
  elements.groceryProgressBar.value = 0;
  elements.groceryProgressValue.textContent = '0%';
  elements.detectGroceries.disabled = true;
  elements.detectGroceries.textContent = 'Find groceries';
}

function closeGroceryCamera() {
  elements.groceryDialog.close();
  resetGroceryCamera();
}

function setGroceryProgress(label, percent) {
  elements.groceryProgressLabel.textContent = label;
  elements.groceryProgressBar.value = percent;
  elements.groceryProgressValue.textContent = `${percent}%`;
}

function renderGroceryItems() {
  elements.groceryItems.innerHTML = state.groceryItems.map((item, index) => {
    const category = categoryDetails[item.category] ? item.category : inferCategory(item.name);
    const location = locationDetails[item.location] ? item.location : defaultReceiptLocation(category);
    const duplicate = findDuplicateItem(item.name);
    const confidence = item.confidence ? `${Math.round(item.confidence * 100)}% camera match` : 'Added manually';
    return `<div class="receipt-item ${duplicate ? 'receipt-item-duplicate' : ''}" data-grocery-row="${index}">
      <input type="checkbox" ${duplicate ? 'data-auto-duplicate="true"' : 'checked'} aria-label="Add ${escapeHtml(item.name || 'ingredient')}">
      <label><span>Item</span><input data-grocery-name maxlength="80" value="${escapeHtml(item.name)}" placeholder="Ingredient name"><small class="${duplicate ? 'receipt-duplicate' : 'grocery-confidence'}">${duplicate ? `Already have ${escapeHtml(duplicateDescription(duplicate))}` : confidence}</small></label>
      <label><span>Qty</span><input data-grocery-quantity type="number" min="0.01" max="100000" step="0.01" value="${item.quantity || 1}"></label>
      <label><span>Stored in</span><select data-grocery-location>${receiptSelectOptions(locationDetails, location)}</select></label>
      <label><span>Type</span><select data-grocery-category>${receiptSelectOptions(categoryDetails, category)}</select></label>
    </div>`;
  }).join('');
  elements.groceryReviewEmpty.hidden = state.groceryItems.length > 0;
  elements.addGroceryItems.disabled = state.groceryItems.length === 0;
}

function showGroceryReview(items) {
  state.groceryItems = items;
  renderGroceryItems();
  elements.groceryUploadStep.hidden = true;
  elements.groceryReviewStep.hidden = false;
}

function isLowStock(item) {
  const threshold = lowStockThresholds[item.unit] ?? 1;
  return Number(item.quantity) <= threshold;
}

function dateInputValue(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function expirationSuggestion() {
  const location = elements.location.value || 'refrigerator';
  const category = categoryDetails[elements.category.value] ? elements.category.value : inferCategory(elements.name.value);
  const days = shelfLifeDays[location]?.[category] || 7;
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return { date: dateInputValue(date), days, location, category };
}

function updateExpirationSuggestion() {
  if (elements.expirationDate.value) {
    elements.expirationSuggestion.hidden = true;
    return;
  }
  const suggestion = expirationSuggestion();
  const location = locationDetails[suggestion.location]?.label.toLowerCase() || suggestion.location;
  const label = new Date(`${suggestion.date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  elements.expirationSuggestionCopy.textContent = `${label} · about ${suggestion.days} days in the ${location}`;
  elements.useExpirationSuggestion.dataset.date = suggestion.date;
  elements.expirationSuggestion.hidden = false;
}

function ingredientMatches(itemName, ingredient) {
  const item = normalized(itemName);
  const needed = normalized(ingredient);
  return item === needed || item.includes(needed) || needed.includes(item);
}

function isCommonStaple(ingredient) {
  const value = normalized(ingredient);
  return commonStaples.some((staple) => value === staple || value.endsWith(` ${staple}`));
}

function safeUrlValue(value) {
  if (!value) return '';
  if (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(value)) return value;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.toString() : '';
  } catch {
    return '';
  }
}

function resetRecipeImage() {
  if (recipePreviewUrl) URL.revokeObjectURL(recipePreviewUrl);
  recipePreviewUrl = '';
  elements.recipeImage.value = '';
  elements.recipeImagePreviewImg.removeAttribute('src');
  elements.recipeImagePreview.hidden = true;
}

async function prepareRecipeImage(file) {
  if (!file) return '';
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG, or WebP image.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Choose an image smaller than 8 MB.');
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = sourceUrl;
    await image.decode();
    const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
    if (!blob) throw new Error('The photo could not be prepared.');
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('The photo could not be read.'));
      reader.readAsDataURL(blob);
    });
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

function safeHref(value) {
  return escapeHtml(safeUrlValue(value));
}

function directionsPreview(value) {
  const compact = String(value || '').replace(/\s+/g, ' ').trim();
  return compact.length > 260 ? `${compact.slice(0, 257)}…` : compact;
}

function formatQuantity(item) {
  const quantity = Number.isInteger(item.quantity) ? item.quantity : Number(item.quantity.toFixed(2));
  const pluralUnits = { item: 'items', cup: 'cups', can: 'cans', bottle: 'bottles', box: 'boxes', bag: 'bags' };
  const unit = quantity !== 1 ? (pluralUnits[item.unit] || item.unit) : item.unit;
  return `${quantity} ${unit}`;
}

function dateStatus(dateValue) {
  if (!dateValue) return { label: 'No expiration date', className: '' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(`${dateValue}T00:00:00`);
  const days = Math.round((date - today) / 86400000);
  if (days < 0) return { label: `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`, className: 'expired' };
  if (days === 0) return { label: 'Expires today', className: 'soon' };
  if (days <= 7) return { label: `Use within ${days} day${days === 1 ? '' : 's'}`, className: 'soon' };
  return { label: `Expires ${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`, className: '' };
}

function daysUntilExpiration(dateValue) {
  if (!dateValue) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(`${dateValue}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : Math.round((date - today) / 86400000);
}

function expiringItems() {
  return state.items
    .map((item) => ({ ...item, daysLeft: daysUntilExpiration(item.expirationDate) }))
    .filter((item) => item.daysLeft !== null && item.daysLeft >= 0 && item.daysLeft <= state.notificationSettings.days)
    .sort((a, b) => a.daysLeft - b.daysLeft || a.name.localeCompare(b.name));
}

function expirationPhrase(item) {
  if (item.daysLeft === 0) return `${item.name} expires today`;
  return `${item.name} expires in ${item.daysLeft} day${item.daysLeft === 1 ? '' : 's'}`;
}

function renderExpirationAlert() {
  const items = expiringItems();
  elements.notificationBadge.textContent = items.length;
  elements.notificationBadge.hidden = items.length === 0;
  elements.expirationAlert.hidden = !state.notificationSettings.inApp || items.length === 0;
  if (!items.length) return;
  const visible = items.slice(0, 3).map(expirationPhrase);
  const remainder = items.length - visible.length;
  elements.expirationAlertCopy.textContent = `${visible.join(' · ')}${remainder ? ` · and ${remainder} more` : ''}.`;
}

function localDayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function updateNotificationPermissionUI() {
  const supported = 'Notification' in window;
  const permission = supported ? Notification.permission : 'unsupported';
  const copy = {
    granted: 'Browser notifications are allowed.',
    denied: 'Browser notifications are blocked. You can change this in your browser settings.',
    default: 'Permission has not been requested yet.',
    unsupported: 'This browser does not support desktop notifications.'
  };
  elements.browserNotificationStatus.textContent = copy[permission];
  elements.enableBrowserNotifications.hidden = permission === 'granted' || permission === 'unsupported';
  elements.enableBrowserNotifications.disabled = permission === 'denied';
  elements.browserNotifications.disabled = permission !== 'granted';
  if (permission !== 'granted') elements.browserNotifications.checked = false;
}

function openNotificationSettings() {
  elements.notificationDays.value = String(state.notificationSettings.days);
  elements.inAppNotifications.checked = state.notificationSettings.inApp;
  elements.browserNotifications.checked = state.notificationSettings.browser && 'Notification' in window && Notification.permission === 'granted';
  updateNotificationPermissionUI();
  elements.notificationDialog.showModal();
}

function maybeSendExpirationNotification() {
  const items = expiringItems();
  if (!state.notificationSettings.browser || !items.length || !('Notification' in window) || Notification.permission !== 'granted') return;
  const today = localDayKey();
  if (localStorage.getItem('pantrypal-last-notification') === today) return;
  const visible = items.slice(0, 3).map(expirationPhrase);
  const remainder = items.length - visible.length;
  try {
    new Notification('PantryPal: food expiring soon', {
      body: `${visible.join('. ')}${remainder ? `. Plus ${remainder} more` : ''}.`,
      tag: 'pantrypal-expiring'
    });
    localStorage.setItem('pantrypal-last-notification', today);
  } catch {
    // Some mobile browsers expose the API but require service-worker notifications.
  }
}

function filteredItems() {
  const query = state.search.toLowerCase();
  return state.items.filter((item) => {
    const locationMatch = state.location === 'all' || item.location === state.location;
    const categoryMatch = state.category === 'all' || itemCategory(item) === state.category;
    const stockMatch = !state.lowStockOnly || isLowStock(item);
    const textMatch = !query || item.name.toLowerCase().includes(query) || item.notes.toLowerCase().includes(query);
    return locationMatch && categoryMatch && stockMatch && textMatch;
  }).sort((a, b) => {
    if (state.sort === 'recent') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    if (state.sort === 'name') return a.name.localeCompare(b.name);
    if (state.sort === 'quantity') return Number(a.quantity) - Number(b.quantity) || a.name.localeCompare(b.name);
    if (state.sort === 'category') return itemCategory(a).localeCompare(itemCategory(b)) || a.name.localeCompare(b.name);
    const dayA = daysUntilExpiration(a.expirationDate);
    const dayB = daysUntilExpiration(b.expirationDate);
    return (dayA ?? Number.MAX_SAFE_INTEGER) - (dayB ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name);
  });
}

function renderInsights() {
  const items = state.items;
  const withDays = items.map((item) => ({ ...item, daysLeft: daysUntilExpiration(item.expirationDate) }));
  const expiringWeek = withDays.filter((item) => item.daysLeft !== null && item.daysLeft >= 0 && item.daysLeft <= 7).length;
  const lowStock = items.filter(isLowStock);
  const healthy = withDays.filter((item) => item.daysLeft === null || item.daysLeft > 7).length;
  const dated = items.filter((item) => item.expirationDate).length;
  document.querySelector('#insight-health').textContent = `${items.length ? Math.round((healthy / items.length) * 100) : 100}%`;
  document.querySelector('#insight-week').textContent = expiringWeek;
  document.querySelector('#insight-low').textContent = lowStock.length;
  document.querySelector('#insight-dated').textContent = `${items.length ? Math.round((dated / items.length) * 100) : 0}%`;

  const timeline = [
    ['Expired', withDays.filter((item) => item.daysLeft !== null && item.daysLeft < 0).length, 'danger'],
    ['Today–3 days', withDays.filter((item) => item.daysLeft !== null && item.daysLeft >= 0 && item.daysLeft <= 3).length, 'urgent'],
    ['4–7 days', withDays.filter((item) => item.daysLeft !== null && item.daysLeft >= 4 && item.daysLeft <= 7).length, 'warning'],
    ['Later', withDays.filter((item) => item.daysLeft !== null && item.daysLeft > 7).length, 'healthy'],
    ['No date', withDays.filter((item) => item.daysLeft === null).length, 'neutral']
  ];
  const maxTimeline = Math.max(1, ...timeline.map((entry) => entry[1]));
  document.querySelector('#expiration-insights').innerHTML = timeline.map(([label, count, tone]) => `
    <div class="insight-bar-row"><span>${label}</span><div><i class="${tone}" style="width:${Math.round((count / maxTimeline) * 100)}%"></i></div><strong>${count}</strong></div>`).join('');

  const categoryCounts = Object.keys(categoryDetails).map((category) => [category, items.filter((item) => itemCategory(item) === category).length])
    .filter((entry) => entry[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxCategory = Math.max(1, ...categoryCounts.map((entry) => entry[1]));
  document.querySelector('#category-insights').innerHTML = categoryCounts.length ? categoryCounts.map(([category, count]) => `
    <div class="insight-bar-row"><span>${categoryDetails[category].icon} ${categoryDetails[category].label}</span><div><i class="category" style="width:${Math.round((count / maxCategory) * 100)}%"></i></div><strong>${count}</strong></div>`).join('') : '<p class="insight-empty">Add ingredients to see your category mix.</p>';

  const useNext = withDays.filter((item) => item.daysLeft !== null).sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 5);
  document.querySelector('#use-next-insights').innerHTML = useNext.length ? useNext.map((item) => `
    <div class="insight-list-item"><span><strong>${escapeHtml(item.name)}</strong><small>${locationDetails[item.location].label}</small></span><em class="${dateStatus(item.expirationDate).className}">${dateStatus(item.expirationDate).label}</em></div>`).join('') : '<p class="insight-empty">Add expiration dates to see what to use next.</p>';

  document.querySelector('#low-stock-insights').innerHTML = lowStock.length ? lowStock.slice(0, 5).map((item) => `
    <div class="insight-list-item"><span><strong>${escapeHtml(item.name)}</strong><small>${categoryDetails[itemCategory(item)].label}</small></span><em class="low">${escapeHtml(formatQuantity(item))}</em></div>`).join('') : '<p class="insight-empty">Everything looks well stocked.</p>';
}

function render() {
  const items = filteredItems();
  elements.list.innerHTML = items.map((item) => {
    const status = dateStatus(item.expirationDate);
    const location = locationDetails[item.location];
    const category = categoryDetails[itemCategory(item)];
    return `
      <article class="item-card ${isLowStock(item) ? 'low-stock-card' : ''}">
        ${ingredientArtwork(item)}
        <div class="item-content">
          <h3>${escapeHtml(item.name)}</h3>
          <p class="item-meta">${escapeHtml(formatQuantity(item))} · ${location.label} · <span class="item-category">${category.icon} ${category.label}</span></p>
          ${item.notes ? `<p class="item-note">${escapeHtml(item.notes)}</p>` : ''}
          <div class="item-statuses"><span class="item-status ${status.className}">${status.label}</span>${isLowStock(item) ? '<span class="item-status low-stock">Low stock</span>' : ''}</div>
        </div>
        <div class="card-actions">
          <button class="icon-button" data-edit="${item.id}" type="button" aria-label="Edit ${escapeHtml(item.name)}">✎</button>
          <button class="icon-button" data-delete="${item.id}" type="button" aria-label="Delete ${escapeHtml(item.name)}">×</button>
        </div>
      </article>`;
  }).join('');

  elements.empty.hidden = items.length > 0;
  elements.list.hidden = items.length === 0;

  document.querySelector('#total-count').textContent = state.items.length;
  document.querySelector('#all-badge').textContent = state.items.length;
  let soon = 0;
  const activeLocations = new Set();
  for (const item of state.items) {
    activeLocations.add(item.location);
    if (['soon', 'expired'].includes(dateStatus(item.expirationDate).className)) soon += 1;
  }
  document.querySelector('#soon-count').textContent = soon;
  document.querySelector('#location-count').textContent = activeLocations.size;
  for (const location of Object.keys(locationDetails)) {
    document.querySelector(`#${location}-badge`).textContent = state.items.filter((item) => item.location === location).length;
  }
  renderExpirationAlert();
  renderInsights();
  renderRecipes();
}

function allRecipes() {
  const recipes = [...state.customRecipes, ...state.apiRecipes];
  const seen = new Set();
  return recipes.filter((recipe) => {
    const key = normalized(recipe.name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function recipeDetails(recipe) {
  const consideredIngredients = recipe.ingredients.filter((ingredient) => !isCommonStaple(ingredient));
  const matches = consideredIngredients.map((ingredient) => ({
    ingredient,
    item: state.items.find((candidate) => ingredientMatches(candidate.name, ingredient))
  }));
  const available = matches.filter((match) => match.item);
  const missing = matches.filter((match) => !match.item).map((match) => match.ingredient);
  const urgent = available.filter((match) => ['soon', 'expired'].includes(dateStatus(match.item.expirationDate).className));
  const percent = consideredIngredients.length ? Math.round((available.length / consideredIngredients.length) * 100) : 0;
  return { recipe, available, missing, urgent, percent, score: percent + (urgent.length * 8) };
}

function renderRecipes() {
  const recipes = allRecipes();
  const filteredRecipes = window.RecipeFilters?.matches
    ? recipes.filter((recipe) => window.RecipeFilters.matches(recipe, state.recipeFilters))
    : recipes;
  const ranked = filteredRecipes.map(recipeDetails)
    .filter((entry) => !state.availableOnly || entry.missing.length === 0)
    .sort((a, b) => b.score - a.score || a.missing.length - b.missing.length)
    .slice(0, 12);

  const complete = ranked.filter((entry) => entry.missing.length === 0).length;
  if (state.recipeApiStatus === 'loading') {
    elements.recipeSummary.textContent = 'Finding live recipes using your inventory…';
  } else {
    const filterSummary = recipeFiltersActive()
      ? ` · ${filteredRecipes.length} match${filteredRecipes.length === 1 ? 'es' : ''} your diet and allergy filters`
      : '';
    elements.recipeSummary.textContent = state.items.length
      ? `${complete} recipe${complete === 1 ? '' : 's'} ready to make · ranked by availability and expiration urgency${filterSummary}`
      : 'Add ingredients to see your best matches.';
  }
  elements.recipeProvider.hidden = state.recipeApiStatus !== 'ready';

  if (state.recipeApiStatus === 'loading' && !ranked.length) {
    elements.recipeList.innerHTML = Array.from({ length: 3 }, () => `
      <div class="recipe-skeleton" aria-hidden="true">
        <span></span><span></span><span></span>
      </div>`).join('');
    renderShopping();
    return;
  }

  elements.recipeList.innerHTML = ranked.length ? ranked.map((entry, index) => {
    const { recipe, missing, urgent, percent } = entry;
    const ready = missing.length === 0;
    return `
      <article class="recipe-card ${index === 0 && state.items.length ? 'best-match' : ''} ${recipe.image ? 'has-image' : ''}">
        ${recipe.image ? `<img class="recipe-image" src="${safeHref(recipe.image)}" alt="${escapeHtml(recipe.name)}" loading="lazy">` : ''}
        <div class="recipe-card-body">
        <div class="recipe-card-top">
          <div>
            ${index === 0 && state.items.length ? '<span class="match-label">Best match</span>' : ''}
            ${recipe.provider ? `<span class="provider-label">${escapeHtml(recipe.provider)}${recipe.area ? ` · ${escapeHtml(recipe.area)}` : ''}</span>` : ''}
            <h3>${escapeHtml(recipe.name)}</h3>
          </div>
          <strong class="match-percent">${percent}%</strong>
        </div>
        <div class="match-bar" aria-label="${percent}% of ingredients available"><span style="width:${percent}%"></span></div>
        <p class="ingredient-line"><strong>Needs:</strong> ${recipe.ingredients.map(escapeHtml).join(', ')}</p>
        ${urgent.length ? `<p class="urgent-note">Use soon: ${urgent.map((match) => escapeHtml(match.item.name)).join(', ')}</p>` : ''}
        <p class="recipe-status ${ready ? 'ready' : ''}">${ready ? 'You have everything' : `Missing ${missing.length}: ${missing.map(escapeHtml).join(', ')}`}</p>
        <p class="directions">${escapeHtml(directionsPreview(recipe.directions) || 'Use your preferred preparation method.')}</p>
        <div class="recipe-actions">
          <span class="recipe-primary-actions">
            <button class="primary-button view-recipe" data-view-recipe="${escapeHtml(recipe.id)}" type="button">View recipe</button>
            ${missing.length ? `<button class="secondary-button add-missing" data-recipe-id="${escapeHtml(recipe.id)}" type="button">Add missing to list</button>` : '<span class="ready-mark">✓ Ready to cook</span>'}
          </span>
          <span class="recipe-links">
            ${recipe.sourceUrl ? `<a href="${safeHref(recipe.sourceUrl)}" target="_blank" rel="noopener noreferrer">View full recipe ↗</a>` : ''}
            ${recipe.custom ? `<button class="text-button delete-recipe" data-delete-recipe="${escapeHtml(recipe.id)}" type="button">Delete recipe</button>` : ''}
          </span>
        </div>
        </div>
      </article>`;
  }).join('') : `<div class="recipe-empty">${state.recipeApiStatus === 'offline'
    ? 'Live recipes are temporarily unavailable. <button class="text-button" data-retry-recipes type="button">Try again</button>'
    : recipeFiltersActive()
      ? 'No recipes match the selected diet and allergy filters. Try clearing one filter.'
    : state.availableOnly
      ? 'No live recipes use every ingredient you have. Turn off the filter to see the closest matches.'
      : 'No live recipes found for the current inventory yet.'}</div>`;

  renderShopping();
}

function findRecipeEntry(recipeId) {
  const recipe = allRecipes().find((candidate) => candidate.id === recipeId);
  return recipe ? recipeDetails(recipe) : null;
}

function openRecipeDetail(recipeId) {
  const entry = findRecipeEntry(recipeId);
  if (!entry) return;
  const { recipe, available, missing, percent } = entry;
  state.selectedRecipeId = recipe.id;

  elements.detailTitle.textContent = recipe.name;
  elements.detailProvider.textContent = recipe.provider ? `RECIPE BY ${recipe.provider.toUpperCase()}` : 'YOUR RECIPE';
  elements.detailMeta.textContent = [recipe.category, recipe.area, `${percent}% inventory match`].filter(Boolean).join(' · ');
  elements.detailDirections.textContent = recipe.directions || 'Use your preferred preparation method.';

  const imageUrl = safeUrlValue(recipe.image);
  elements.detailImage.hidden = !imageUrl;
  if (imageUrl) {
    elements.detailImage.src = imageUrl;
    elements.detailImage.alt = recipe.name;
  } else {
    elements.detailImage.removeAttribute('src');
    elements.detailImage.alt = '';
  }

  const sourceUrl = safeUrlValue(recipe.sourceUrl);
  elements.detailSource.hidden = !sourceUrl;
  if (sourceUrl) elements.detailSource.href = sourceUrl;

  elements.detailIngredients.innerHTML = recipe.ingredients.map((ingredient, index) => {
    const item = state.items.find((candidate) => ingredientMatches(candidate.name, ingredient));
    const staple = isCommonStaple(ingredient);
    const status = item ? 'In inventory' : staple ? 'Pantry staple' : 'Missing';
    const className = item ? 'available' : staple ? 'staple' : 'missing';
    const measure = recipe.measures?.[index];
    return `<li>
      <span><strong>${escapeHtml(ingredient)}</strong>${measure ? `<small>${escapeHtml(measure)}</small>` : ''}</span>
      <span class="ingredient-badge ${className}">${status}</span>
    </li>`;
  }).join('');

  const uniqueAvailable = [...new Map(available.map((match) => [match.item.id, match.item])).values()];
  elements.consumptionList.innerHTML = uniqueAvailable.length ? uniqueAvailable.map((item) => `
    <label class="consumption-row">
      <span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(formatQuantity(item))} available</small></span>
      <span class="consumption-input">
        <input type="number" min="0" max="${item.quantity}" step="0.01" value="${Math.min(1, item.quantity)}" data-consume-id="${item.id}" aria-label="Amount of ${escapeHtml(item.name)} to use">
        <em>${escapeHtml(item.unit)}</em>
      </span>
    </label>`).join('') : '<p class="no-matches">Add some of this recipe’s ingredients before updating inventory.</p>';
  elements.cookRecipe.disabled = uniqueAvailable.length === 0;
  elements.cookRecipe.textContent = uniqueAvailable.length ? 'Cook & update inventory' : 'No matched inventory';
  elements.recipeDetailDialog.showModal();
}

function closeRecipeDetail() {
  elements.recipeDetailDialog.close();
  state.selectedRecipeId = null;
}

async function addShoppingItems(names) {
  const created = [];
  for (const name of names) {
    if (!state.shopping.some((item) => normalized(item.name) === normalized(name))) {
      const payload = await request('/api/user-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'shopping', item: { name, done: false } })
      });
      state.shopping.push(payload.item);
      created.push(payload.item);
    }
  }
  renderShopping();
  return created;
}

function renderShopping() {
  elements.shoppingList.innerHTML = state.shopping.map((item) => `
    <div class="shopping-item ${item.done ? 'done' : ''}">
      <label class="shopping-check">
        <input type="checkbox" data-shopping-toggle="${escapeHtml(item.id)}" ${item.done ? 'checked' : ''}>
        <span>${escapeHtml(item.name)}</span>
      </label>
      <button class="shopping-add" type="button" data-shopping-add="${escapeHtml(item.id)}" aria-label="Add ${escapeHtml(item.name)} to inventory">＋ inventory</button>
      <button type="button" data-shopping-delete="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(item.name)}">×</button>
    </div>`).join('');
  elements.shoppingEmpty.hidden = state.shopping.length > 0;
  const remaining = state.shopping.filter((item) => !item.done).length;
  elements.shoppingCount.textContent = remaining;
  elements.shoppingTabCount.textContent = remaining;
  elements.shoppingTabCount.hidden = remaining === 0;
}

function selectAppTab(tabName, { focus = false } = {}) {
  const selected = elements.appTabs.find((tab) => tab.dataset.appTab === tabName) || elements.appTabs[0];
  if (!selected) return;
  state.activeTab = selected.dataset.appTab;
  localStorage.setItem('pantrypal-active-tab', state.activeTab);
  elements.appTabs.forEach((tab) => {
    const active = tab === selected;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  elements.appPanels.forEach((panel) => {
    panel.hidden = panel.id !== selected.getAttribute('aria-controls');
  });
  if (focus) selected.focus();
}

function showMessage(text, type = 'error') {
  elements.message.textContent = text;
  elements.message.className = `message ${type}`;
  if (text) setTimeout(() => {
    if (elements.message.textContent === text) elements.message.textContent = '';
  }, 4000);
}

function renderTutorial() {
  const step = tutorialSteps[state.tutorialStep];
  document.querySelectorAll('.tutorial-highlight').forEach((node) => node.classList.remove('tutorial-highlight'));
  selectAppTab(step.tab);
  elements.tutorialProgress.textContent = `Step ${state.tutorialStep + 1} of ${tutorialSteps.length}`;
  elements.tutorialVisual.textContent = step.visual;
  elements.tutorialTitle.textContent = step.title;
  elements.tutorialDescription.textContent = step.description;
  elements.tutorialDots.innerHTML = tutorialSteps.map((_, index) => `<span class="${index === state.tutorialStep ? 'active' : ''}" aria-label="Step ${index + 1}${index === state.tutorialStep ? ', current step' : ''}"></span>`).join('');
  elements.tutorialBack.hidden = state.tutorialStep === 0;
  elements.tutorialNext.textContent = state.tutorialStep === tutorialSteps.length - 1 ? 'Finish tour' : 'Next';
  elements.tutorialDialog.hidden = false;
  requestAnimationFrame(() => {
    const target = document.querySelector(step.target);
    if (!target) return;
    target.classList.add('tutorial-highlight');
    target.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
    requestAnimationFrame(() => {
      positionTutorialCard(target);
      elements.tutorialNext.focus({ preventScroll: true });
    });
  });
}

function positionTutorialCard(target = document.querySelector(tutorialSteps[state.tutorialStep]?.target)) {
  if (elements.tutorialDialog.hidden || !target) return;
  const card = elements.tutorialCard;
  const targetRect = target.getBoundingClientRect();
  const margin = 16;
  card.style.width = `${Math.min(420, window.innerWidth - (margin * 2))}px`;
  if (window.innerWidth <= 600) {
    card.style.left = `${margin}px`;
    card.style.right = 'auto';
    card.style.top = 'auto';
    card.style.bottom = `${margin}px`;
    const cardRect = card.getBoundingClientRect();
    if (targetRect.bottom > cardRect.top - 18) {
      window.scrollBy({ top: targetRect.bottom - cardRect.top + 18, behavior: 'auto' });
    }
    return;
  }
  card.style.bottom = 'auto';
  const cardRect = card.getBoundingClientRect();
  const gap = 14;
  const fitsBelow = targetRect.bottom + gap + cardRect.height <= window.innerHeight - margin;
  const fitsAbove = targetRect.top - gap - cardRect.height >= margin;
  let top;
  let left;
  if (fitsBelow || fitsAbove) {
    top = fitsBelow ? targetRect.bottom + gap : targetRect.top - cardRect.height - gap;
    left = Math.max(margin, Math.min(targetRect.left, window.innerWidth - cardRect.width - margin));
  } else {
    top = Math.max(margin, Math.min(
      targetRect.top + ((targetRect.height - cardRect.height) / 2),
      window.innerHeight - cardRect.height - margin
    ));
    if (targetRect.left >= cardRect.width + gap + margin) left = targetRect.left - cardRect.width - gap;
    else if (window.innerWidth - targetRect.right >= cardRect.width + gap + margin) left = targetRect.right + gap;
    else left = Math.max(margin, window.innerWidth - cardRect.width - margin);
  }
  card.style.top = `${top}px`;
  card.style.left = `${left}px`;
  card.style.right = 'auto';
}

function openTutorial() {
  state.tutorialStep = 0;
  document.body.classList.add('tutorial-active');
  renderTutorial();
}

function hideTutorial() {
  document.querySelectorAll('.tutorial-highlight').forEach((node) => node.classList.remove('tutorial-highlight'));
  document.body.classList.remove('tutorial-active');
  elements.tutorialDialog.hidden = true;
}

async function completeTutorial() {
  elements.tutorialNext.disabled = true;
  try {
    await request('/api/user-data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'tutorial', completed: true })
    });
    state.tutorialCompleted = true;
    hideTutorial();
  } catch (error) {
    showMessage(error.message);
  } finally {
    elements.tutorialNext.disabled = false;
  }
}

async function authRequest(body, token = '') {
  const response = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'The account request could not be completed.');
  return payload;
}

async function refreshSession() {
  if (!state.session?.refreshToken) return false;
  try {
    const payload = await authRequest({ action: 'refresh', refreshToken: state.session.refreshToken });
    const session = normalizeSession(payload, state.session.user);
    if (!session) return false;
    storeSession(session);
    return true;
  } catch {
    storeSession(null);
    return false;
  }
}

async function request(url, options = {}, canRetry = true) {
  const headers = new Headers(options.headers || {});
  if (state.session?.accessToken) headers.set('Authorization', `Bearer ${state.session.accessToken}`);
  const response = await fetch(url, { ...options, headers });
  if (response.status === 401 && canRetry && state.authEnabled && await refreshSession()) {
    return request(url, options, false);
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && state.authEnabled) {
      storeSession(null);
      showAuthDialog();
    }
    const error = new Error(payload.error || 'Something went wrong.');
    error.fields = payload.fields || {};
    throw error;
  }
  return payload;
}

function setAuthMode(mode) {
  state.authMode = mode;
  const signingUp = mode === 'signup';
  document.querySelector('#signin-tab').classList.toggle('active', !signingUp);
  document.querySelector('#signup-tab').classList.toggle('active', signingUp);
  document.querySelector('#signin-tab').setAttribute('aria-selected', String(!signingUp));
  document.querySelector('#signup-tab').setAttribute('aria-selected', String(signingUp));
  document.querySelector('#auth-title').textContent = signingUp ? 'Create your account' : 'Welcome back';
  document.querySelector('#auth-copy').textContent = signingUp
    ? 'Keep your inventory private and available across devices.'
    : 'Sign in to see your PantryPal inventory.';
  document.querySelector('#confirm-password-field').hidden = !signingUp;
  elements.authPassword.autocomplete = signingUp ? 'new-password' : 'current-password';
  elements.authSubmit.textContent = signingUp ? 'Create account' : 'Sign in';
  elements.authMessage.textContent = '';
  elements.authMessage.className = 'auth-message';
}

function showAuthDialog(accountView = false) {
  const signedIn = Boolean(state.session?.user && accountView);
  elements.signedOutPanel.hidden = signedIn;
  elements.signedInPanel.hidden = !signedIn;
  elements.closeAuth.hidden = !signedIn;
  if (signedIn) {
    elements.signedInEmail.textContent = state.session.user.email || 'Signed in';
  } else {
    setAuthMode(state.authMode);
  }
  if (!elements.authDialog.open) elements.authDialog.showModal();
}

function updateAccountUI() {
  const user = state.session?.user;
  elements.accountButton.hidden = !state.authEnabled || !user;
  elements.householdButton.hidden = !user;
  elements.accountEmail.textContent = user?.email || 'Account';
  renderHousehold();
}

function renderHousehold() {
  const household = state.household;
  elements.householdButtonName.textContent = household?.name || 'Household';
  elements.householdMemberCount.textContent = household?.members?.length || 1;
  if (!household) return;
  elements.householdTitle.textContent = household.name;
  elements.householdRole.textContent = household.role;
  elements.householdName.value = household.name;
  elements.householdName.disabled = household.role !== 'owner';
  elements.householdNameForm.querySelector('button').hidden = household.role !== 'owner';
  elements.householdInviteCode.textContent = household.inviteCode;
  const members = Array.isArray(household.members) ? household.members : [];
  elements.householdMembersCount.textContent = `${members.length} ${members.length === 1 ? 'person' : 'people'}`;
  elements.householdMembersList.innerHTML = members.map((member) => `
    <li><strong>${escapeHtml(member.email || 'Household member')}</strong><span>${escapeHtml(member.role)}</span></li>
  `).join('');
}

async function loadHousehold() {
  try {
    const payload = await request('/api/household');
    state.household = payload.household;
    renderHousehold();
  } catch (error) {
    state.household = null;
    showMessage(error.message);
  }
}

function clearUserData() {
  state.items = [];
  state.customRecipes = [];
  state.shopping = [];
  state.apiRecipes = [];
  state.household = null;
  state.recipeFilters = { diet: 'any', allergies: [], customAllergies: [] };
  syncRecipeFilterControls();
  render();
  renderShopping();
}

async function loadItems() {
  try {
    const payload = await request('/api/items');
    state.items = payload.items;
    render();
    maybeSendExpirationNotification();
    await loadExternalRecipes();
  } catch (error) {
    showMessage('Could not load the inventory. Try refreshing the page.');
  }
}

async function loadUserData() {
  loadRecipeFilters();
  const localSnapshot = {
    customRecipes: readLocal('pantrypal-recipes', []),
    shopping: readLocal('pantrypal-shopping', []),
    notificationSettings: readObjectLocal('pantrypal-notifications', { days: 3, inApp: true, browser: false })
  };
  try {
    let payload = await request('/api/user-data');
    const hasLocalData = localSnapshot.customRecipes.length > 0
      || localSnapshot.shopping.length > 0
      || localStorage.getItem('pantrypal-notifications') !== null;
    if (hasLocalData && localStorage.getItem('pantrypal-cloud-migrated') !== 'true') {
      payload = await request('/api/user-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'migration', ...localSnapshot })
      });
    }
    state.customRecipes = Array.isArray(payload.customRecipes) ? payload.customRecipes : [];
    state.shopping = Array.isArray(payload.shopping) ? payload.shopping : [];
    state.notificationSettings = payload.notificationSettings || { days: 3, inApp: true, browser: false };
    state.tutorialCompleted = payload.tutorialCompleted === true;
    localStorage.removeItem('pantrypal-recipes');
    localStorage.removeItem('pantrypal-shopping');
    localStorage.removeItem('pantrypal-notifications');
    localStorage.setItem('pantrypal-cloud-migrated', 'true');
    renderShopping();
    renderExpirationAlert();
    if (!state.tutorialCompleted) openTutorial();
  } catch {
    showMessage('Cloud-saved recipes, shopping items, and settings are temporarily unavailable.');
  }
}

async function loadExternalRecipes() {
  const token = ++state.recipeFetchToken;
  if (!state.items.length) {
    state.apiRecipes = [];
    state.recipeApiStatus = 'idle';
    renderRecipes();
    return;
  }

  const prioritized = [...state.items].sort((a, b) => {
    const urgentA = ['soon', 'expired'].includes(dateStatus(a.expirationDate).className) ? 1 : 0;
    const urgentB = ['soon', 'expired'].includes(dateStatus(b.expirationDate).className) ? 1 : 0;
    return urgentB - urgentA;
  });
  const ingredientNames = prioritized.slice(0, 12).map((item) => item.name);
  state.recipeApiStatus = 'loading';
  renderRecipes();
  try {
    const payload = await request(`/api/recipes?ingredients=${encodeURIComponent(ingredientNames.join(','))}`);
    if (token !== state.recipeFetchToken) return;
    state.apiRecipes = Array.isArray(payload.recipes) ? payload.recipes : [];
    state.recipeApiStatus = state.apiRecipes.length ? 'ready' : 'empty';
  } catch {
    if (token !== state.recipeFetchToken) return;
    state.apiRecipes = [];
    state.recipeApiStatus = 'offline';
  }
  renderRecipes();
}

function clearErrors() {
  document.querySelectorAll('.field-error').forEach((node) => { node.textContent = ''; });
  document.querySelectorAll('.invalid').forEach((node) => node.classList.remove('invalid'));
}

function openForm(item, shoppingTransferId = null) {
  elements.form.reset();
  clearErrors();
  state.shoppingTransferId = shoppingTransferId;
  const editing = Boolean(item?.id);
  elements.id.value = item?.id || '';
  elements.name.value = item?.name || '';
  elements.location.value = item?.location || 'refrigerator';
  elements.category.value = item ? itemCategory(item) : inferCategory(item?.name);
  elements.quantity.value = item?.quantity || 1;
  elements.unit.value = item?.unit || 'item';
  elements.expirationDate.value = item?.expirationDate || '';
  elements.notes.value = item?.notes || '';
  updateDuplicateWarning();
  updateExpirationSuggestion();
  elements.title.textContent = editing ? 'Edit item' : 'Add an item';
  elements.kicker.textContent = shoppingTransferId ? 'FROM SHOPPING LIST' : editing ? 'UPDATE INGREDIENT' : 'NEW INGREDIENT';
  elements.save.textContent = editing ? 'Update item' : 'Save item';
  elements.dialog.showModal();
  requestAnimationFrame(() => elements.name.focus());
}

function closeForm() {
  elements.dialog.close();
  state.shoppingTransferId = null;
  elements.duplicateWarning.hidden = true;
  clearErrors();
}

elements.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearErrors();
  const body = {
    id: elements.id.value || undefined,
    name: elements.name.value,
    location: elements.location.value,
    category: elements.category.value,
    quantity: elements.quantity.value,
    unit: elements.unit.value,
    expirationDate: elements.expirationDate.value || null,
    notes: elements.notes.value
  };
  const editing = Boolean(body.id);
  const shoppingTransferId = state.shoppingTransferId;
  elements.save.disabled = true;
  elements.save.textContent = editing ? 'Updating…' : 'Saving…';
  try {
    await request('/api/items', {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (shoppingTransferId) {
      state.shopping = state.shopping.filter((item) => item.id !== shoppingTransferId);
      await request(`/api/user-data?type=shopping&id=${encodeURIComponent(shoppingTransferId)}`, { method: 'DELETE' });
    }
    closeForm();
    await loadItems();
    showMessage(shoppingTransferId ? 'Shopping item moved into inventory.' : editing ? 'Item updated.' : 'Item added.', 'success');
  } catch (error) {
    Object.entries(error.fields || {}).forEach(([field, message]) => {
      document.querySelector(`[data-error-for="${field}"]`).textContent = message;
      document.querySelector(`#${field}`)?.classList.add('invalid');
    });
    if (!Object.keys(error.fields || {}).length) showMessage(error.message);
  } finally {
    elements.save.disabled = false;
    elements.save.textContent = editing ? 'Update item' : 'Save item';
  }
});

elements.appTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectAppTab(tab.dataset.appTab));
  tab.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + elements.appTabs.length) % elements.appTabs.length;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % elements.appTabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = elements.appTabs.length - 1;
    selectAppTab(elements.appTabs[nextIndex].dataset.appTab, { focus: true });
  });
});
selectAppTab(state.activeTab);

const addMenu = document.querySelector('#add-menu');
const addMenuTrigger = document.querySelector('#open-add-menu');
const addMenuPanel = document.querySelector('#add-menu-panel');

function setAddMenuOpen(open) {
  addMenuPanel.hidden = !open;
  addMenuTrigger.setAttribute('aria-expanded', String(open));
}

addMenuTrigger.addEventListener('click', () => setAddMenuOpen(addMenuPanel.hidden));
addMenuPanel.addEventListener('click', (event) => {
  if (event.target.closest('button')) setAddMenuOpen(false);
});
document.addEventListener('click', (event) => {
  if (!addMenu.contains(event.target)) setAddMenuOpen(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !addMenuPanel.hidden) {
    setAddMenuOpen(false);
    addMenuTrigger.focus();
  }
});

document.querySelector('#open-form').addEventListener('click', () => {
  selectAppTab('inventory');
  openForm();
});
document.querySelector('#empty-add').addEventListener('click', () => openForm());
document.querySelector('#close-form').addEventListener('click', closeForm);
document.querySelector('#cancel-form').addEventListener('click', closeForm);

document.querySelector('#open-grocery-camera').addEventListener('click', () => {
  selectAppTab('inventory');
  resetGroceryCamera();
  elements.groceryDialog.showModal();
});
document.querySelector('#close-grocery-camera').addEventListener('click', closeGroceryCamera);
document.querySelector('#cancel-grocery-camera').addEventListener('click', closeGroceryCamera);
elements.groceryDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeGroceryCamera();
});
document.querySelector('#change-grocery-image').addEventListener('click', () => elements.groceryImage.click());
document.querySelector('#rescan-groceries').addEventListener('click', resetGroceryCamera);
document.querySelector('#grocery-back').addEventListener('click', () => {
  elements.groceryReviewStep.hidden = true;
  elements.groceryUploadStep.hidden = false;
});

elements.groceryImage.addEventListener('change', () => {
  const file = elements.groceryImage.files?.[0];
  elements.groceryError.textContent = '';
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    elements.groceryError.textContent = 'Choose a JPG, PNG, or WebP image smaller than 10 MB.';
    elements.groceryImage.value = '';
    return;
  }
  if (state.groceryPreviewUrl) URL.revokeObjectURL(state.groceryPreviewUrl);
  state.groceryFile = file;
  state.groceryPreviewUrl = URL.createObjectURL(file);
  elements.groceryPreviewImage.src = state.groceryPreviewUrl;
  elements.groceryFileName.textContent = file.name;
  elements.groceryPreview.hidden = false;
  elements.detectGroceries.disabled = false;
});

elements.detectGroceries.addEventListener('click', async () => {
  if (!state.groceryFile) return;
  if (!window.cocoSsd?.load || !window.tf || !window.GroceryDetector?.fromPredictions) {
    elements.groceryError.textContent = 'Grocery recognition could not load. Check your connection and try again.';
    return;
  }
  elements.detectGroceries.disabled = true;
  elements.detectGroceries.textContent = 'Analyzing…';
  elements.groceryProgress.hidden = false;
  elements.groceryError.textContent = '';
  try {
    setGroceryProgress('Loading on-device recognition…', 20);
    if (!groceryDetectionModel) groceryDetectionModel = await window.cocoSsd.load({ base: 'lite_mobilenet_v2' });
    setGroceryProgress('Looking for visible groceries…', 65);
    if (!elements.groceryPreviewImage.complete) await elements.groceryPreviewImage.decode();
    const predictions = await groceryDetectionModel.detect(elements.groceryPreviewImage, 30, 0.35);
    setGroceryProgress('Preparing suggestions…', 100);
    showGroceryReview(window.GroceryDetector.fromPredictions(predictions));
  } catch (error) {
    console.error(error);
    elements.groceryError.textContent = 'The photo could not be analyzed. Try a brighter image with groceries separated.';
  } finally {
    elements.detectGroceries.disabled = false;
    elements.detectGroceries.textContent = 'Find groceries';
  }
});

document.querySelector('#add-grocery-row').addEventListener('click', () => {
  state.groceryItems.push({ name: '', quantity: 1, location: 'pantry', category: 'other', confidence: 0 });
  renderGroceryItems();
  elements.groceryItems.querySelector('[data-grocery-row]:last-child [data-grocery-name]')?.focus();
});

elements.groceryItems.addEventListener('input', (event) => {
  const nameInput = event.target.closest('[data-grocery-name]');
  if (!nameInput) return;
  const row = nameInput.closest('[data-grocery-row]');
  const duplicate = findDuplicateItem(nameInput.value);
  const note = row.querySelector('small');
  note.className = duplicate ? 'receipt-duplicate' : 'grocery-confidence';
  note.textContent = duplicate ? `Already have ${duplicateDescription(duplicate)}` : 'Edited suggestion';
  row.classList.toggle('receipt-item-duplicate', Boolean(duplicate));
  const checkbox = row.querySelector('input[type="checkbox"]');
  if (duplicate && checkbox.checked && !checkbox.dataset.userSelected) checkbox.checked = false;
});

elements.groceryItems.addEventListener('change', (event) => {
  if (event.target.matches('input[type="checkbox"]')) event.target.dataset.userSelected = 'true';
});

elements.addGroceryItems.addEventListener('click', async () => {
  const selected = [...elements.groceryItems.querySelectorAll('[data-grocery-row]')].filter((row) => row.querySelector('input[type="checkbox"]').checked).map((row) => ({
    name: row.querySelector('[data-grocery-name]').value.trim(),
    quantity: row.querySelector('[data-grocery-quantity]').value,
    location: row.querySelector('[data-grocery-location]').value,
    category: row.querySelector('[data-grocery-category]').value
  })).filter((item) => item.name && Number(item.quantity) > 0);
  if (!selected.length) {
    elements.groceryReviewEmpty.hidden = false;
    elements.groceryReviewEmpty.textContent = 'Select at least one named ingredient to add.';
    return;
  }
  elements.addGroceryItems.disabled = true;
  elements.addGroceryItems.textContent = `Adding ${selected.length}…`;
  try {
    for (const item of selected) {
      await request('/api/items', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, unit: 'item', expirationDate: null, notes: 'Added from grocery photo' })
      });
    }
    closeGroceryCamera();
    await loadItems();
    showMessage(`${selected.length} photo ${selected.length === 1 ? 'item' : 'items'} added to inventory.`, 'success');
  } catch (error) {
    elements.groceryReviewEmpty.hidden = false;
    elements.groceryReviewEmpty.textContent = error.message;
  } finally {
    elements.addGroceryItems.disabled = false;
    elements.addGroceryItems.textContent = 'Add selected items';
  }
});

document.querySelector('#open-receipt-scanner').addEventListener('click', () => {
  selectAppTab('inventory');
  resetReceiptScanner();
  elements.receiptDialog.showModal();
});
document.querySelector('#close-receipt-scanner').addEventListener('click', closeReceiptScanner);
document.querySelector('#cancel-receipt').addEventListener('click', closeReceiptScanner);
elements.receiptDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeReceiptScanner();
});
document.querySelector('#change-receipt').addEventListener('click', () => elements.receiptImage.click());
document.querySelector('#rescan-receipt').addEventListener('click', resetReceiptScanner);
document.querySelector('#receipt-back').addEventListener('click', () => {
  elements.receiptReviewStep.hidden = true;
  elements.receiptUploadStep.hidden = false;
});

elements.receiptImage.addEventListener('change', () => {
  const file = elements.receiptImage.files?.[0];
  elements.receiptError.textContent = '';
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    elements.receiptError.textContent = 'Choose a JPG, PNG, or WebP image smaller than 10 MB.';
    elements.receiptImage.value = '';
    return;
  }
  if (state.receiptPreviewUrl) URL.revokeObjectURL(state.receiptPreviewUrl);
  state.receiptFile = file;
  state.receiptPreviewUrl = URL.createObjectURL(file);
  elements.receiptPreviewImage.src = state.receiptPreviewUrl;
  elements.receiptFileName.textContent = file.name;
  elements.receiptPreview.hidden = false;
  elements.scanReceipt.disabled = false;
});

elements.scanReceipt.addEventListener('click', async () => {
  if (!state.receiptFile) return;
  if (!window.Tesseract?.createWorker || !window.ReceiptParser?.parseReceiptText) {
    elements.receiptError.textContent = 'The scanner could not load. Check your connection and try again.';
    return;
  }
  elements.scanReceipt.disabled = true;
  elements.scanReceipt.textContent = 'Scanning…';
  elements.receiptProgress.hidden = false;
  elements.receiptError.textContent = '';
  let worker;
  try {
    worker = await window.Tesseract.createWorker('eng', 1, {
      logger: (message) => setReceiptProgress(message.status, message.progress || 0)
    });
    const result = await worker.recognize(state.receiptFile);
    setReceiptProgress('recognizing text', 1);
    showReceiptReview(window.ReceiptParser.parseReceiptText(result.data.text));
  } catch (error) {
    console.error(error);
    elements.receiptError.textContent = 'The receipt could not be read. Try a brighter, straighter photo.';
  } finally {
    if (worker) await worker.terminate().catch(() => {});
    elements.scanReceipt.disabled = false;
    elements.scanReceipt.textContent = 'Scan receipt';
  }
});

elements.addReceiptItems.addEventListener('click', async () => {
  const selected = [...elements.receiptItems.querySelectorAll('[data-receipt-row]')].filter((row) => row.querySelector('input[type="checkbox"]').checked).map((row) => ({
    name: row.querySelector('[data-receipt-name]').value.trim(),
    quantity: row.querySelector('[data-receipt-quantity]').value,
    location: row.querySelector('[data-receipt-location]').value,
    category: row.querySelector('[data-receipt-category]').value
  })).filter((item) => item.name && Number(item.quantity) > 0);
  if (!selected.length) {
    elements.receiptReviewEmpty.hidden = false;
    elements.receiptReviewEmpty.textContent = 'Select at least one valid grocery item to add.';
    return;
  }
  elements.addReceiptItems.disabled = true;
  elements.addReceiptItems.textContent = `Adding ${selected.length}…`;
  try {
    for (const item of selected) {
      await request('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, unit: 'item', expirationDate: null, notes: 'Added from receipt scan' })
      });
    }
    closeReceiptScanner();
    await loadItems();
    showMessage(`${selected.length} receipt ${selected.length === 1 ? 'item' : 'items'} added to inventory.`, 'success');
  } catch (error) {
    elements.receiptReviewEmpty.hidden = false;
    elements.receiptReviewEmpty.textContent = error.message;
  } finally {
    elements.addReceiptItems.disabled = false;
    elements.addReceiptItems.textContent = 'Add selected items';
  }
});

document.querySelectorAll('.filter').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach((node) => node.classList.remove('active'));
    button.classList.add('active');
    state.location = button.dataset.location;
    render();
  });
});

elements.list.addEventListener('error', (event) => {
  const image = event.target.closest?.('.ingredient-image img');
  if (!image) return;
  const fallback = image.dataset.fallbackPhoto;
  if (fallback && image.src !== fallback) {
    image.src = fallback;
    return;
  }
  image.closest('.ingredient-image')?.classList.add('photo-unavailable');
}, true);

elements.categoryFilter.addEventListener('change', () => {
  state.category = elements.categoryFilter.value;
  render();
});

elements.inventorySort.addEventListener('change', () => {
  state.sort = elements.inventorySort.value;
  render();
});

elements.lowStockOnly.addEventListener('change', () => {
  state.lowStockOnly = elements.lowStockOnly.checked;
  render();
});

elements.name.addEventListener('blur', () => {
  if (!elements.id.value && elements.category.value === 'other') {
    elements.category.value = inferCategory(elements.name.value);
  }
  updateExpirationSuggestion();
});
elements.name.addEventListener('input', updateDuplicateWarning);

elements.receiptItems.addEventListener('input', (event) => {
  const nameInput = event.target.closest('[data-receipt-name]');
  if (!nameInput) return;
  const row = nameInput.closest('[data-receipt-row]');
  const checkbox = row.querySelector('input[type="checkbox"]');
  const warning = row.querySelector('.receipt-duplicate');
  const duplicate = findDuplicateItem(nameInput.value);
  row.classList.toggle('receipt-item-duplicate', Boolean(duplicate));
  warning.hidden = !duplicate;
  warning.textContent = duplicate ? `Already have ${duplicateDescription(duplicate)}` : '';
  if (duplicate) {
    checkbox.checked = false;
    checkbox.dataset.autoDuplicate = 'true';
  } else if (checkbox.dataset.autoDuplicate === 'true') {
    checkbox.checked = true;
    delete checkbox.dataset.autoDuplicate;
  }
});

elements.location.addEventListener('change', updateExpirationSuggestion);
elements.category.addEventListener('change', updateExpirationSuggestion);
elements.expirationDate.addEventListener('input', updateExpirationSuggestion);
elements.useExpirationSuggestion.addEventListener('click', () => {
  elements.expirationDate.value = elements.useExpirationSuggestion.dataset.date || '';
  updateExpirationSuggestion();
});

elements.search.addEventListener('input', () => {
  state.search = elements.search.value.trim();
  render();
});

elements.list.addEventListener('click', (event) => {
  const editButton = event.target.closest('[data-edit]');
  const deleteButton = event.target.closest('[data-delete]');
  if (editButton) openForm(state.items.find((item) => item.id === Number(editButton.dataset.edit)));
  if (deleteButton) {
    const item = state.items.find((entry) => entry.id === Number(deleteButton.dataset.delete));
    state.deleteId = item.id;
    elements.deleteName.textContent = item.name;
    elements.deleteDialog.showModal();
  }
});

document.querySelector('#confirm-delete').addEventListener('click', async (event) => {
  event.preventDefault();
  try {
    await request(`/api/items?id=${state.deleteId}`, { method: 'DELETE' });
    elements.deleteDialog.close();
    await loadItems();
    showMessage('Item deleted.', 'success');
  } catch (error) {
    elements.deleteDialog.close();
    showMessage(error.message);
  }
});

document.querySelector('#open-recipe-form').addEventListener('click', () => {
  elements.recipeForm.reset();
  resetRecipeImage();
  elements.recipeDialog.showModal();
  requestAnimationFrame(() => document.querySelector('#recipe-name').focus());
});
document.querySelector('#close-recipe-form').addEventListener('click', () => elements.recipeDialog.close());
document.querySelector('#cancel-recipe-form').addEventListener('click', () => elements.recipeDialog.close());

elements.recipeImage.addEventListener('change', () => {
  const file = elements.recipeImage.files[0];
  if (!file) return resetRecipeImage();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    resetRecipeImage();
    showMessage('Choose a JPG, PNG, or WebP image.');
    return;
  }
  if (recipePreviewUrl) URL.revokeObjectURL(recipePreviewUrl);
  recipePreviewUrl = URL.createObjectURL(file);
  elements.recipeImagePreviewImg.src = recipePreviewUrl;
  elements.recipeImagePreview.hidden = false;
});

document.querySelector('#remove-recipe-image').addEventListener('click', resetRecipeImage);

elements.recipeForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = document.querySelector('#recipe-name').value.trim();
  const ingredients = document.querySelector('#recipe-ingredients').value.split(',').map((value) => value.trim()).filter(Boolean);
  const directions = document.querySelector('#recipe-directions').value.trim();
  if (!name || !ingredients.length) return;
  elements.saveRecipe.disabled = true;
  try {
    elements.saveRecipe.textContent = elements.recipeImage.files[0] ? 'Uploading photo…' : 'Saving…';
    const imageDataUrl = await prepareRecipeImage(elements.recipeImage.files[0]);
    const payload = await request('/api/user-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'recipe', recipe: { name, ingredients, directions }, imageDataUrl })
    });
    state.customRecipes.unshift(payload.recipe);
    elements.recipeDialog.close();
    renderRecipes();
    showMessage('Recipe saved to your cloud database.', 'success');
  } catch (error) {
    showMessage(error.message);
  } finally {
    elements.saveRecipe.disabled = false;
    elements.saveRecipe.textContent = 'Save recipe';
  }
});

elements.availableOnly.addEventListener('change', () => {
  state.availableOnly = elements.availableOnly.checked;
  renderRecipes();
});

elements.recipeDietFilter.addEventListener('change', () => {
  state.recipeFilters = window.RecipeFilters.sanitize({
    ...state.recipeFilters,
    diet: elements.recipeDietFilter.value
  });
  saveRecipeFilters();
  syncRecipeFilterControls();
  renderRecipes();
});

elements.allergyOptions.forEach((input) => input.addEventListener('change', () => {
  state.recipeFilters = window.RecipeFilters.sanitize({
    ...state.recipeFilters,
    allergies: elements.allergyOptions.filter((option) => option.checked).map((option) => option.value)
  });
  saveRecipeFilters();
  syncRecipeFilterControls();
  renderRecipes();
}));

function addCustomAllergy() {
  const value = elements.customAllergyInput.value.trim();
  if (!value) return;
  state.recipeFilters = window.RecipeFilters.sanitize({
    ...state.recipeFilters,
    customAllergies: [...state.recipeFilters.customAllergies, value]
  });
  elements.customAllergyInput.value = '';
  saveRecipeFilters();
  syncRecipeFilterControls();
  renderRecipes();
}

elements.addCustomAllergy.addEventListener('click', addCustomAllergy);
elements.customAllergyInput.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  addCustomAllergy();
});

elements.customAllergyList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-custom-allergy]');
  if (!button) return;
  state.recipeFilters = window.RecipeFilters.sanitize({
    ...state.recipeFilters,
    customAllergies: state.recipeFilters.customAllergies.filter((allergy) => allergy !== button.dataset.removeCustomAllergy)
  });
  saveRecipeFilters();
  syncRecipeFilterControls();
  renderRecipes();
});

elements.clearRecipeFilters.addEventListener('click', () => {
  state.recipeFilters = { diet: 'any', allergies: [], customAllergies: [] };
  saveRecipeFilters();
  syncRecipeFilterControls();
  elements.allergyFilter.open = false;
  renderRecipes();
});

document.addEventListener('click', (event) => {
  if (elements.allergyFilter.open && !elements.allergyFilter.contains(event.target)) {
    elements.allergyFilter.open = false;
  }
});

elements.recipeList.addEventListener('click', (event) => {
  const addButton = event.target.closest('[data-recipe-id]');
  const viewButton = event.target.closest('[data-view-recipe]');
  const deleteButton = event.target.closest('[data-delete-recipe]');
  const retryButton = event.target.closest('[data-retry-recipes]');
  if (retryButton) loadExternalRecipes();
  if (viewButton) openRecipeDetail(viewButton.dataset.viewRecipe);
  if (addButton) {
    const entry = allRecipes().map(recipeDetails).find((candidate) => candidate.recipe.id === addButton.dataset.recipeId);
    if (entry) {
      addShoppingItems(entry.missing)
        .then(() => {
          selectAppTab('shopping');
          showMessage('Missing ingredients saved to your shopping list.', 'success');
        })
        .catch((error) => showMessage(error.message));
    }
  }
  if (deleteButton) {
    request(`/api/user-data?type=recipe&id=${encodeURIComponent(deleteButton.dataset.deleteRecipe)}`, { method: 'DELETE' })
      .then(() => {
        state.customRecipes = state.customRecipes.filter((recipe) => recipe.id !== deleteButton.dataset.deleteRecipe);
        renderRecipes();
      })
      .catch((error) => showMessage(error.message));
  }
});

document.querySelector('#close-recipe-detail').addEventListener('click', closeRecipeDetail);
document.querySelector('#cancel-recipe-detail').addEventListener('click', closeRecipeDetail);

elements.recipeDetailForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const items = [...elements.consumptionList.querySelectorAll('[data-consume-id]')]
    .map((input) => ({ id: Number(input.dataset.consumeId), amount: Number(input.value) }))
    .filter((item) => Number.isFinite(item.amount) && item.amount > 0);
  if (!items.length) {
    showMessage('Choose at least one inventory amount to use.');
    return;
  }

  elements.cookRecipe.disabled = true;
  elements.cookRecipe.textContent = 'Updating inventory…';
  try {
    await request('/api/consume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items })
    });
    closeRecipeDetail();
    await loadItems();
    showMessage('Meal cooked — inventory quantities updated.', 'success');
  } catch (error) {
    showMessage(error.message);
    elements.cookRecipe.disabled = false;
    elements.cookRecipe.textContent = 'Cook & update inventory';
  }
});

document.querySelector('#shopping-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = document.querySelector('#shopping-input');
  try {
    if (input.value.trim()) await addShoppingItems([input.value.trim()]);
  } catch (error) {
    showMessage(error.message);
  }
  input.value = '';
});

elements.shoppingList.addEventListener('change', async (event) => {
  const toggle = event.target.closest('[data-shopping-toggle]');
  if (!toggle) return;
  const item = state.shopping.find((entry) => entry.id === toggle.dataset.shoppingToggle);
  if (!item) return;
  const previous = item.done;
  item.done = toggle.checked;
  renderShopping();
  try {
    await request('/api/user-data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'shopping', id: item.id, done: item.done })
    });
  } catch (error) {
    item.done = previous;
    renderShopping();
    showMessage(error.message);
  }
});

elements.shoppingList.addEventListener('click', (event) => {
  const remove = event.target.closest('[data-shopping-delete]');
  const add = event.target.closest('[data-shopping-add]');
  if (add) {
    const shoppingItem = state.shopping.find((item) => item.id === add.dataset.shoppingAdd);
    if (shoppingItem) openForm({ name: shoppingItem.name, location: 'pantry', quantity: 1, unit: 'item', expirationDate: '', notes: 'Added from shopping list' }, shoppingItem.id);
    return;
  }
  if (remove) {
    request(`/api/user-data?type=shopping&id=${encodeURIComponent(remove.dataset.shoppingDelete)}`, { method: 'DELETE' })
      .then(() => {
        state.shopping = state.shopping.filter((item) => item.id !== remove.dataset.shoppingDelete);
        renderShopping();
      })
      .catch((error) => showMessage(error.message));
  }
});

document.querySelector('#clear-shopping').addEventListener('click', async () => {
  try {
    await request('/api/user-data?type=completed-shopping', { method: 'DELETE' });
    state.shopping = state.shopping.filter((item) => !item.done);
    renderShopping();
  } catch (error) {
    showMessage(error.message);
  }
});

document.querySelector('#open-notification-settings').addEventListener('click', openNotificationSettings);
document.querySelector('#open-notification-settings-banner').addEventListener('click', openNotificationSettings);
document.querySelector('#close-notification-settings').addEventListener('click', () => elements.notificationDialog.close());
document.querySelector('#cancel-notification-settings').addEventListener('click', () => elements.notificationDialog.close());

elements.enableBrowserNotifications.addEventListener('click', async () => {
  if (!('Notification' in window)) return;
  const permission = await Notification.requestPermission();
  if (permission === 'granted') {
    elements.browserNotifications.checked = true;
    elements.browserNotificationStatus.textContent = 'Browser notifications are allowed. Save settings to turn them on.';
  }
  updateNotificationPermissionUI();
  if (permission === 'granted') elements.browserNotifications.checked = true;
});

elements.notificationForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  state.notificationSettings = {
    days: Number(elements.notificationDays.value),
    inApp: elements.inAppNotifications.checked,
    browser: elements.browserNotifications.checked && 'Notification' in window && Notification.permission === 'granted'
  };
  try {
    const payload = await request('/api/user-data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'settings', settings: state.notificationSettings })
    });
    state.notificationSettings = payload.settings;
    elements.notificationDialog.close();
    renderExpirationAlert();
    maybeSendExpirationNotification();
    showMessage('Expiration reminder settings saved to the cloud.', 'success');
  } catch (error) {
    showMessage(error.message);
  }
});

document.querySelector('#open-tutorial').addEventListener('click', openTutorial);
document.querySelector('#close-tutorial').addEventListener('click', completeTutorial);
document.querySelector('#skip-tutorial').addEventListener('click', completeTutorial);
elements.tutorialBack.addEventListener('click', () => {
  state.tutorialStep = Math.max(0, state.tutorialStep - 1);
  renderTutorial();
});
elements.tutorialNext.addEventListener('click', () => {
  if (state.tutorialStep === tutorialSteps.length - 1) {
    completeTutorial();
    return;
  }
  state.tutorialStep += 1;
  renderTutorial();
});
window.addEventListener('resize', () => positionTutorialCard());
window.addEventListener('scroll', () => positionTutorialCard(), { passive: true });
document.addEventListener('keydown', (event) => {
  if (elements.tutorialDialog.hidden) return;
  if (event.key === 'Escape') completeTutorial();
  if (event.key === 'ArrowRight') elements.tutorialNext.click();
  if (event.key === 'ArrowLeft' && state.tutorialStep > 0) elements.tutorialBack.click();
});

document.querySelector('#signin-tab').addEventListener('click', () => setAuthMode('signin'));
document.querySelector('#signup-tab').addEventListener('click', () => setAuthMode('signup'));
elements.accountButton.addEventListener('click', () => showAuthDialog(true));
elements.householdButton.addEventListener('click', () => showAuthDialog(true));
elements.closeAuth.addEventListener('click', () => elements.authDialog.close());
elements.authDialog.addEventListener('cancel', (event) => {
  if (!state.session?.user) event.preventDefault();
});

elements.householdNameForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  elements.householdMessage.textContent = '';
  try {
    const payload = await request('/api/household', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: elements.householdName.value })
    });
    state.household = payload.household;
    renderHousehold();
    elements.householdMessage.textContent = 'Household name saved.';
    elements.householdMessage.className = 'auth-message success';
  } catch (error) {
    elements.householdMessage.textContent = error.message;
    elements.householdMessage.className = 'auth-message';
  }
});

document.querySelector('#copy-household-code').addEventListener('click', async () => {
  if (!state.household?.inviteCode) return;
  try {
    await navigator.clipboard.writeText(state.household.inviteCode);
    elements.householdMessage.textContent = 'Invite code copied.';
    elements.householdMessage.className = 'auth-message success';
  } catch {
    elements.householdMessage.textContent = `Invite code: ${state.household.inviteCode}`;
    elements.householdMessage.className = 'auth-message success';
  }
});

elements.joinHouseholdForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const code = elements.joinHouseholdCode.value.trim().toUpperCase();
  if (!window.confirm('Join this household and move your current inventory, recipes, and shopping items into it?')) return;
  elements.householdMessage.textContent = '';
  try {
    const payload = await request('/api/household', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });
    state.household = payload.household;
    elements.joinHouseholdCode.value = '';
    renderHousehold();
    await loadUserData();
    await loadItems();
    elements.householdMessage.textContent = 'You joined the household. Shared data is now up to date.';
    elements.householdMessage.className = 'auth-message success';
  } catch (error) {
    elements.householdMessage.textContent = error.message;
    elements.householdMessage.className = 'auth-message';
  }
});

elements.googleAuthButton.addEventListener('click', async () => {
  elements.googleAuthButton.disabled = true;
  elements.authMessage.textContent = '';
  try {
    const payload = await authRequest({ action: 'oauth', provider: 'google' });
    if (!payload.url) throw new Error('Google sign-in is temporarily unavailable.');
    window.location.assign(payload.url);
  } catch (error) {
    elements.authMessage.textContent = error.message;
    elements.authMessage.className = 'auth-message';
    elements.googleAuthButton.disabled = false;
  }
});

elements.authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = elements.authEmail.value.trim();
  const password = elements.authPassword.value;
  if (state.authMode === 'signup' && password !== elements.authPasswordConfirm.value) {
    elements.authMessage.textContent = 'Passwords do not match.';
    return;
  }
  elements.authSubmit.disabled = true;
  elements.authSubmit.textContent = state.authMode === 'signup' ? 'Creating account…' : 'Signing in…';
  elements.authMessage.textContent = '';
  try {
    const payload = await authRequest({ action: state.authMode, email, password });
    const session = normalizeSession(payload);
    if (!session) {
      elements.authMessage.textContent = 'Check your email to confirm your account, then return here to sign in.';
      elements.authMessage.className = 'auth-message success';
      return;
    }
    storeSession(session);
    updateAccountUI();
    elements.authDialog.close();
    await loadHousehold();
    await loadUserData();
    await loadItems();
    showMessage(state.authMode === 'signup' ? 'Account created. Welcome to PantryPal!' : 'Signed in successfully.', 'success');
  } catch (error) {
    elements.authMessage.textContent = error.message;
    elements.authMessage.className = 'auth-message';
  } finally {
    elements.authSubmit.disabled = false;
    elements.authSubmit.textContent = state.authMode === 'signup' ? 'Create account' : 'Sign in';
  }
});

document.querySelector('#signout-button').addEventListener('click', async () => {
  const token = state.session?.accessToken || '';
  try {
    if (token) await authRequest({ action: 'signout' }, token);
  } catch {
    // Clear the local session even if the network sign-out request fails.
  }
  storeSession(null);
  clearUserData();
  updateAccountUI();
  elements.authDialog.close();
  setAuthMode('signin');
  showAuthDialog();
});

function sessionFromUrl() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const error = params.get('error_description');
  if (accessToken && refreshToken) {
    const session = normalizeSession({
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: params.get('expires_in') || 3600
    });
    history.replaceState(null, '', `${location.pathname}${location.search}`);
    return { session };
  }
  if (error) {
    history.replaceState(null, '', `${location.pathname}${location.search}`);
    return { error };
  }
  return {};
}

async function initialize() {
  const configResponse = await fetch('/api/auth');
  const config = await configResponse.json().catch(() => ({ enabled: false }));
  state.authEnabled = config.enabled === true;
  if (state.authEnabled) {
    const urlResult = sessionFromUrl();
    if (urlResult.session) storeSession(urlResult.session);
    if (state.session && state.session.expiresAt < Date.now() + 60_000) await refreshSession();
    if (state.session?.accessToken) {
      try {
        const payload = await authRequest({ action: 'session' }, state.session.accessToken);
        state.session.user = payload.user;
        storeSession(state.session);
      } catch {
        storeSession(null);
      }
    }
    updateAccountUI();
    if (!state.session?.user) {
      showAuthDialog();
      if (urlResult.error) elements.authMessage.textContent = urlResult.error;
      return;
    }
  } else {
    state.session = { user: { id: 'local-user', email: 'Local development' } };
  }
  updateAccountUI();
  await loadHousehold();
  await loadUserData();
  await loadItems();
}

initialize();
