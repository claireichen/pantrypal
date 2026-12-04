'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function mapRow(row) {
  return {
    id: Number(row.id),
    name: row.name,
    location: row.location,
    category: row.category || '',
    quantity: Number(row.quantity),
    unit: row.unit,
    expirationDate: row.expiration_date,
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapRecipeRow(row) {
  return {
    id: row.id,
    name: row.name,
    ingredients: typeof row.ingredients === 'string' ? JSON.parse(row.ingredients) : row.ingredients,
    directions: row.directions || '',
    image: row.image_url || '',
    custom: true
  };
}

function mapShoppingRow(row) {
  return { id: row.id, name: row.name, done: row.done === true || row.done === 1 };
}

const defaultNotificationSettings = { days: 3, inApp: true, browser: false };

function createSqliteStore(databasePath) {
  const resolved = path.resolve(databasePath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const db = new DatabaseSync(resolved);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      location TEXT NOT NULL CHECK (location IN ('refrigerator', 'freezer', 'pantry')),
      category TEXT CHECK (category IN ('vegetables', 'fruit', 'meat', 'seafood', 'dairy', 'grains', 'pantry-staples', 'snacks', 'beverages', 'other')),
      quantity REAL NOT NULL CHECK (quantity > 0),
      unit TEXT NOT NULL,
      expiration_date TEXT,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS custom_recipes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      ingredients TEXT NOT NULL,
      directions TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS shopping_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS app_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      notification_days INTEGER NOT NULL DEFAULT 3,
      in_app_notifications INTEGER NOT NULL DEFAULT 1,
      browser_notifications INTEGER NOT NULL DEFAULT 0,
      tutorial_completed INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const recipeColumns = db.prepare('PRAGMA table_info(custom_recipes)').all().map((column) => column.name);
  if (!recipeColumns.includes('image_url')) db.exec("ALTER TABLE custom_recipes ADD COLUMN image_url TEXT NOT NULL DEFAULT ''");
  const itemColumns = db.prepare('PRAGMA table_info(items)').all().map((column) => column.name);
  if (!itemColumns.includes('category')) db.exec('ALTER TABLE items ADD COLUMN category TEXT');
  const settingsColumns = db.prepare('PRAGMA table_info(app_settings)').all().map((column) => column.name);
  if (!settingsColumns.includes('tutorial_completed')) db.exec('ALTER TABLE app_settings ADD COLUMN tutorial_completed INTEGER NOT NULL DEFAULT 0');

  const listStatement = db.prepare(`
    SELECT * FROM items
    ORDER BY expiration_date IS NULL, expiration_date ASC, created_at DESC
  `);
  const getStatement = db.prepare('SELECT * FROM items WHERE id = ?');
  const insertStatement = db.prepare(`
    INSERT INTO items (name, location, category, quantity, unit, expiration_date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const updateStatement = db.prepare(`
    UPDATE items
    SET name = ?, location = ?, category = ?, quantity = ?, unit = ?, expiration_date = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  const deleteStatement = db.prepare('DELETE FROM items WHERE id = ?');
  const listRecipesStatement = db.prepare('SELECT * FROM custom_recipes ORDER BY created_at DESC');
  const createRecipeStatement = db.prepare(`
    INSERT INTO custom_recipes (id, name, ingredients, directions, image_url) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, ingredients = excluded.ingredients, directions = excluded.directions, image_url = excluded.image_url
  `);
  const getRecipeStatement = db.prepare('SELECT * FROM custom_recipes WHERE id = ?');
  const deleteRecipeStatement = db.prepare('DELETE FROM custom_recipes WHERE id = ?');
  const listShoppingStatement = db.prepare('SELECT * FROM shopping_items ORDER BY created_at ASC');
  const createShoppingStatement = db.prepare(`
    INSERT INTO shopping_items (id, name, done) VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, done = excluded.done
  `);
  const updateShoppingStatement = db.prepare('UPDATE shopping_items SET done = ? WHERE id = ?');
  const deleteShoppingStatement = db.prepare('DELETE FROM shopping_items WHERE id = ?');
  const clearShoppingStatement = db.prepare('DELETE FROM shopping_items WHERE done = 1');
  const getSettingsStatement = db.prepare('SELECT * FROM app_settings WHERE id = 1');
  const updateSettingsStatement = db.prepare(`
    INSERT INTO app_settings (id, notification_days, in_app_notifications, browser_notifications, updated_at)
    VALUES (1, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      notification_days = excluded.notification_days,
      in_app_notifications = excluded.in_app_notifications,
      browser_notifications = excluded.browser_notifications,
      updated_at = CURRENT_TIMESTAMP
  `);
  const updateTutorialStatement = db.prepare(`
    INSERT INTO app_settings (id, tutorial_completed, updated_at)
    VALUES (1, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET tutorial_completed = excluded.tutorial_completed, updated_at = CURRENT_TIMESTAMP
  `);

  function getSettings() {
    const row = getSettingsStatement.get();
    return row ? {
      days: Number(row.notification_days),
      inApp: Boolean(row.in_app_notifications),
      browser: Boolean(row.browser_notifications)
    } : { ...defaultNotificationSettings };
  }

  return {
    async list(_userId) {
      return listStatement.all().map(mapRow);
    },
    async create(_userId, item) {
      const result = insertStatement.run(
        item.name, item.location, item.category, item.quantity, item.unit, item.expirationDate, item.notes
      );
      return mapRow(getStatement.get(Number(result.lastInsertRowid)));
    },
    async update(_userId, id, item) {
      const result = updateStatement.run(
        item.name, item.location, item.category, item.quantity, item.unit, item.expirationDate, item.notes, id
      );
      return result.changes ? mapRow(getStatement.get(id)) : null;
    },
    async remove(_userId, id) {
      return deleteStatement.run(id).changes > 0;
    },
    async getUserData(_userId) {
      return {
        customRecipes: listRecipesStatement.all().map(mapRecipeRow),
        shopping: listShoppingStatement.all().map(mapShoppingRow),
        notificationSettings: getSettings(),
        tutorialCompleted: Boolean(getSettingsStatement.get()?.tutorial_completed)
      };
    },
    async createRecipe(_userId, recipe) {
      createRecipeStatement.run(recipe.id, recipe.name, JSON.stringify(recipe.ingredients), recipe.directions, recipe.image || '');
      return recipe;
    },
    async getRecipe(_userId, id) {
      const row = getRecipeStatement.get(id);
      return row ? mapRecipeRow(row) : null;
    },
    async removeRecipe(_userId, id) {
      return deleteRecipeStatement.run(id).changes > 0;
    },
    async createShoppingItem(_userId, item) {
      createShoppingStatement.run(item.id, item.name, item.done ? 1 : 0);
      return item;
    },
    async updateShoppingItem(_userId, id, done) {
      return updateShoppingStatement.run(done ? 1 : 0, id).changes > 0;
    },
    async removeShoppingItem(_userId, id) {
      return deleteShoppingStatement.run(id).changes > 0;
    },
    async clearCompletedShopping(_userId) {
      return clearShoppingStatement.run().changes;
    },
    async updateNotificationSettings(_userId, settings) {
      updateSettingsStatement.run(settings.days, settings.inApp ? 1 : 0, settings.browser ? 1 : 0);
      return settings;
    },
    async updateTutorialStatus(_userId, completed) {
      updateTutorialStatement.run(completed ? 1 : 0);
      return completed;
    },
    async claimLegacyData() {
      return false;
    },
    close() {
      db.close();
    }
  };
}

function createSupabaseStore(url, serviceRoleKey) {
  const endpoint = `${url.replace(/\/$/, '')}/rest/v1`;
  const headers = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    'Content-Type': 'application/json'
  };

  async function request(table, query = '', options = {}) {
    const response = await fetch(`${endpoint}/${table}${query}`, {
      ...options,
      headers: { ...headers, ...options.headers }
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Database request failed (${response.status}): ${detail}`);
    }
    if (response.status === 204) return null;
    return response.json();
  }

  const toDatabase = (userId, item) => ({
    user_id: userId,
    name: item.name,
    location: item.location,
    category: item.category,
    quantity: item.quantity,
    unit: item.unit,
    expiration_date: item.expirationDate,
    notes: item.notes,
    updated_at: new Date().toISOString()
  });

  return {
    async list(userId) {
      const rows = await request('items', `?select=*&user_id=eq.${userId}&order=expiration_date.asc.nullslast,created_at.desc`);
      return rows.map(mapRow);
    },
    async create(userId, item) {
      const rows = await request('items', '', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(toDatabase(userId, item))
      });
      return mapRow(rows[0]);
    },
    async update(userId, id, item) {
      const rows = await request('items', `?id=eq.${id}&user_id=eq.${userId}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(toDatabase(userId, item))
      });
      return rows.length ? mapRow(rows[0]) : null;
    },
    async remove(userId, id) {
      const rows = await request('items', `?id=eq.${id}&user_id=eq.${userId}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=representation' }
      });
      return Array.isArray(rows) && rows.length > 0;
    },
    async getUserData(userId) {
      const [recipes, shopping, settingsRows] = await Promise.all([
        request('custom_recipes', `?select=*&user_id=eq.${userId}&order=created_at.desc`),
        request('shopping_items', `?select=*&user_id=eq.${userId}&order=created_at.asc`),
        request('app_settings', `?select=*&user_id=eq.${userId}`)
      ]);
      const settings = settingsRows[0];
      return {
        customRecipes: recipes.map(mapRecipeRow),
        shopping: shopping.map(mapShoppingRow),
        notificationSettings: settings ? {
          days: Number(settings.notification_days),
          inApp: settings.in_app_notifications,
          browser: settings.browser_notifications
        } : { ...defaultNotificationSettings },
        tutorialCompleted: settings?.tutorial_completed === true
      };
    },
    async createRecipe(userId, recipe) {
      const rows = await request('custom_recipes', '?on_conflict=user_id,id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({ user_id: userId, id: recipe.id, name: recipe.name, ingredients: recipe.ingredients, directions: recipe.directions, image_url: recipe.image || '' })
      });
      return mapRecipeRow(rows[0]);
    },
    async getRecipe(userId, id) {
      const rows = await request('custom_recipes', `?select=*&id=eq.${encodeURIComponent(id)}&user_id=eq.${userId}`);
      return rows.length ? mapRecipeRow(rows[0]) : null;
    },
    async removeRecipe(userId, id) {
      const rows = await request('custom_recipes', `?id=eq.${encodeURIComponent(id)}&user_id=eq.${userId}`, {
        method: 'DELETE', headers: { Prefer: 'return=representation' }
      });
      return rows.length > 0;
    },
    async createShoppingItem(userId, item) {
      const rows = await request('shopping_items', '?on_conflict=user_id,id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({ user_id: userId, id: item.id, name: item.name, done: item.done })
      });
      return mapShoppingRow(rows[0]);
    },
    async updateShoppingItem(userId, id, done) {
      const rows = await request('shopping_items', `?id=eq.${encodeURIComponent(id)}&user_id=eq.${userId}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ done })
      });
      return rows.length > 0;
    },
    async removeShoppingItem(userId, id) {
      const rows = await request('shopping_items', `?id=eq.${encodeURIComponent(id)}&user_id=eq.${userId}`, {
        method: 'DELETE', headers: { Prefer: 'return=representation' }
      });
      return rows.length > 0;
    },
    async clearCompletedShopping(userId) {
      const rows = await request('shopping_items', `?done=eq.true&user_id=eq.${userId}`, {
        method: 'DELETE', headers: { Prefer: 'return=representation' }
      });
      return rows.length;
    },
    async updateNotificationSettings(userId, settings) {
      const rows = await request('app_settings', '?on_conflict=user_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          id: 1,
          user_id: userId,
          notification_days: settings.days,
          in_app_notifications: settings.inApp,
          browser_notifications: settings.browser,
          updated_at: new Date().toISOString()
        })
      });
      const row = rows[0];
      return { days: Number(row.notification_days), inApp: row.in_app_notifications, browser: row.browser_notifications };
    },
    async updateTutorialStatus(userId, completed) {
      const rows = await request('app_settings', '?on_conflict=user_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({ id: 1, user_id: userId, tutorial_completed: completed, updated_at: new Date().toISOString() })
      });
      return rows[0]?.tutorial_completed === true;
    },
    async claimLegacyData(userId) {
      const updateOwner = (table) => request(table, '?user_id=is.null', {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ user_id: userId })
      });
      await Promise.all(['items', 'custom_recipes', 'shopping_items', 'app_settings'].map(updateOwner));
      return true;
    }
  };
}

let store;

function getStore() {
  if (store) return store;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
    store = createSupabaseStore(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    return store;
  }
  if (process.env.VERCEL) {
    throw new Error('Cloud database is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  }
  store = createSqliteStore(process.env.DATABASE_PATH || './data/pantrypal.sqlite');
  return store;
}

module.exports = { createSqliteStore, createSupabaseStore, getStore };
