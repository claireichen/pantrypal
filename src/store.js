'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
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
    CREATE TABLE IF NOT EXISTS households (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      invite_code TEXT NOT NULL UNIQUE,
      owner_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS household_members (
      household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
      joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (household_id, user_id)
    );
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
  if (!itemColumns.includes('household_id')) db.exec('ALTER TABLE items ADD COLUMN household_id TEXT');
  const customRecipeColumns = db.prepare('PRAGMA table_info(custom_recipes)').all().map((column) => column.name);
  if (!customRecipeColumns.includes('household_id')) db.exec('ALTER TABLE custom_recipes ADD COLUMN household_id TEXT');
  const shoppingColumns = db.prepare('PRAGMA table_info(shopping_items)').all().map((column) => column.name);
  if (!shoppingColumns.includes('household_id')) db.exec('ALTER TABLE shopping_items ADD COLUMN household_id TEXT');
  const settingsColumns = db.prepare('PRAGMA table_info(app_settings)').all().map((column) => column.name);
  if (!settingsColumns.includes('tutorial_completed')) db.exec('ALTER TABLE app_settings ADD COLUMN tutorial_completed INTEGER NOT NULL DEFAULT 0');

  const listStatement = db.prepare(`
    SELECT * FROM items WHERE household_id = ?
    ORDER BY expiration_date IS NULL, expiration_date ASC, created_at DESC
  `);
  const getStatement = db.prepare('SELECT * FROM items WHERE id = ? AND household_id = ?');
  const insertStatement = db.prepare(`
    INSERT INTO items (name, location, category, quantity, unit, expiration_date, notes, household_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const updateStatement = db.prepare(`
    UPDATE items
    SET name = ?, location = ?, category = ?, quantity = ?, unit = ?, expiration_date = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND household_id = ?
  `);
  const deleteStatement = db.prepare('DELETE FROM items WHERE id = ? AND household_id = ?');
  const listRecipesStatement = db.prepare('SELECT * FROM custom_recipes WHERE household_id = ? ORDER BY created_at DESC');
  const createRecipeStatement = db.prepare(`
    INSERT INTO custom_recipes (id, name, ingredients, directions, image_url, household_id) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, ingredients = excluded.ingredients, directions = excluded.directions, image_url = excluded.image_url
  `);
  const getRecipeStatement = db.prepare('SELECT * FROM custom_recipes WHERE id = ? AND household_id = ?');
  const deleteRecipeStatement = db.prepare('DELETE FROM custom_recipes WHERE id = ? AND household_id = ?');
  const listShoppingStatement = db.prepare('SELECT * FROM shopping_items WHERE household_id = ? ORDER BY created_at ASC');
  const createShoppingStatement = db.prepare(`
    INSERT INTO shopping_items (id, name, done, household_id) VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, done = excluded.done
  `);
  const updateShoppingStatement = db.prepare('UPDATE shopping_items SET done = ? WHERE id = ? AND household_id = ?');
  const deleteShoppingStatement = db.prepare('DELETE FROM shopping_items WHERE id = ? AND household_id = ?');
  const clearShoppingStatement = db.prepare('DELETE FROM shopping_items WHERE done = 1 AND household_id = ?');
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

  function inviteCode() {
    return crypto.randomBytes(4).toString('hex').toUpperCase();
  }

  function ensureHousehold(userId, email = '') {
    let membership = db.prepare(`
      SELECT h.*, hm.role FROM household_members hm
      JOIN households h ON h.id = hm.household_id
      WHERE hm.user_id = ? ORDER BY hm.joined_at LIMIT 1
    `).get(userId);
    if (!membership) {
      const id = crypto.randomUUID();
      const name = 'My household';
      db.prepare('INSERT INTO households (id, name, invite_code, owner_id) VALUES (?, ?, ?, ?)')
        .run(id, name, inviteCode(), userId);
      db.prepare('INSERT INTO household_members (household_id, user_id, email, role) VALUES (?, ?, ?, ?)')
        .run(id, userId, email, 'owner');
      membership = db.prepare('SELECT *, ? AS role FROM households WHERE id = ?').get('owner', id);
      for (const table of ['items', 'custom_recipes', 'shopping_items']) {
        db.prepare(`UPDATE ${table} SET household_id = ? WHERE household_id IS NULL`).run(id);
      }
    }
    return membership;
  }

  function householdData(userId, email = '') {
    const household = ensureHousehold(userId, email);
    const members = db.prepare('SELECT user_id, email, role, joined_at FROM household_members WHERE household_id = ? ORDER BY joined_at')
      .all(household.id).map((member) => ({ userId: member.user_id, email: member.email, role: member.role, joinedAt: member.joined_at }));
    return { id: household.id, name: household.name, inviteCode: household.invite_code, role: household.role, members };
  }

  function getSettings() {
    const row = getSettingsStatement.get();
    return row ? {
      days: Number(row.notification_days),
      inApp: Boolean(row.in_app_notifications),
      browser: Boolean(row.browser_notifications)
    } : { ...defaultNotificationSettings };
  }

  return {
    async list(userId) {
      const household = ensureHousehold(userId);
      return listStatement.all(household.id).map(mapRow);
    },
    async create(userId, item) {
      const household = ensureHousehold(userId);
      const result = insertStatement.run(
        item.name, item.location, item.category, item.quantity, item.unit, item.expirationDate, item.notes, household.id
      );
      return mapRow(getStatement.get(Number(result.lastInsertRowid), household.id));
    },
    async update(userId, id, item) {
      const household = ensureHousehold(userId);
      const result = updateStatement.run(
        item.name, item.location, item.category, item.quantity, item.unit, item.expirationDate, item.notes, id, household.id
      );
      return result.changes ? mapRow(getStatement.get(id, household.id)) : null;
    },
    async remove(userId, id) {
      const household = ensureHousehold(userId);
      return deleteStatement.run(id, household.id).changes > 0;
    },
    async getUserData(userId) {
      const household = ensureHousehold(userId);
      return {
        customRecipes: listRecipesStatement.all(household.id).map(mapRecipeRow),
        shopping: listShoppingStatement.all(household.id).map(mapShoppingRow),
        notificationSettings: getSettings(),
        tutorialCompleted: Boolean(getSettingsStatement.get()?.tutorial_completed)
      };
    },
    async createRecipe(userId, recipe) {
      const household = ensureHousehold(userId);
      createRecipeStatement.run(recipe.id, recipe.name, JSON.stringify(recipe.ingredients), recipe.directions, recipe.image || '', household.id);
      return recipe;
    },
    async getRecipe(userId, id) {
      const household = ensureHousehold(userId);
      const row = getRecipeStatement.get(id, household.id);
      return row ? mapRecipeRow(row) : null;
    },
    async removeRecipe(userId, id) {
      const household = ensureHousehold(userId);
      return deleteRecipeStatement.run(id, household.id).changes > 0;
    },
    async createShoppingItem(userId, item) {
      const household = ensureHousehold(userId);
      createShoppingStatement.run(item.id, item.name, item.done ? 1 : 0, household.id);
      return item;
    },
    async updateShoppingItem(userId, id, done) {
      const household = ensureHousehold(userId);
      return updateShoppingStatement.run(done ? 1 : 0, id, household.id).changes > 0;
    },
    async removeShoppingItem(userId, id) {
      const household = ensureHousehold(userId);
      return deleteShoppingStatement.run(id, household.id).changes > 0;
    },
    async clearCompletedShopping(userId) {
      const household = ensureHousehold(userId);
      return clearShoppingStatement.run(household.id).changes;
    },
    async updateNotificationSettings(_userId, settings) {
      updateSettingsStatement.run(settings.days, settings.inApp ? 1 : 0, settings.browser ? 1 : 0);
      return settings;
    },
    async updateTutorialStatus(_userId, completed) {
      updateTutorialStatement.run(completed ? 1 : 0);
      return completed;
    },
    async getHousehold(user) {
      return householdData(user.id, user.email || '');
    },
    async renameHousehold(user, name) {
      const household = ensureHousehold(user.id, user.email || '');
      if (household.role !== 'owner') throw Object.assign(new Error('Only the household owner can rename it.'), { statusCode: 403 });
      db.prepare('UPDATE households SET name = ? WHERE id = ?').run(name, household.id);
      return householdData(user.id, user.email || '');
    },
    async joinHousehold(user, code) {
      const target = db.prepare('SELECT * FROM households WHERE invite_code = ?').get(code);
      if (!target) throw Object.assign(new Error('That household code was not found.'), { statusCode: 404 });
      const current = ensureHousehold(user.id, user.email || '');
      if (current.id === target.id) return householdData(user.id, user.email || '');
      for (const table of ['items', 'custom_recipes', 'shopping_items']) {
        db.prepare(`UPDATE ${table} SET household_id = ? WHERE household_id = ?`).run(target.id, current.id);
      }
      db.prepare('DELETE FROM household_members WHERE user_id = ?').run(user.id);
      db.prepare('INSERT OR IGNORE INTO household_members (household_id, user_id, email, role) VALUES (?, ?, ?, ?)')
        .run(target.id, user.id, user.email || '', 'member');
      db.prepare('DELETE FROM households WHERE id = ? AND owner_id = ? AND NOT EXISTS (SELECT 1 FROM household_members WHERE household_id = ?)')
        .run(current.id, user.id, current.id);
      return householdData(user.id, user.email || '');
    },
    async claimLegacyData(userId) {
      ensureHousehold(userId);
      return true;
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

  function createInviteCode() {
    return crypto.randomBytes(4).toString('hex').toUpperCase();
  }

  async function ensureHousehold(userId, email = '') {
    const memberships = await request('household_members', `?select=household_id,role&user_id=eq.${userId}&order=joined_at.asc&limit=1`);
    let membership = memberships[0];
    if (!membership) {
      const householdId = crypto.randomUUID();
      const households = await request('households', '', {
        method: 'POST', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ id: householdId, name: 'My household', invite_code: createInviteCode(), owner_id: userId })
      });
      await request('household_members', '', {
        method: 'POST', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ household_id: householdId, user_id: userId, email, role: 'owner' })
      });
      membership = { household_id: households[0].id, role: 'owner' };
    }
    await Promise.all(['items', 'custom_recipes', 'shopping_items'].map((table) => request(table, `?user_id=eq.${userId}&household_id=is.null`, {
      method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ household_id: membership.household_id })
    })));
    return membership;
  }

  async function householdData(userId, email = '') {
    const membership = await ensureHousehold(userId, email);
    const [households, members] = await Promise.all([
      request('households', `?select=*&id=eq.${membership.household_id}`),
      request('household_members', `?select=user_id,email,role,joined_at&household_id=eq.${membership.household_id}&order=joined_at.asc`)
    ]);
    const household = households[0];
    return {
      id: household.id,
      name: household.name,
      inviteCode: household.invite_code,
      role: membership.role,
      members: members.map((member) => ({ userId: member.user_id, email: member.email, role: member.role, joinedAt: member.joined_at }))
    };
  }

  const toDatabase = (userId, householdId, item) => ({
    user_id: userId,
    household_id: householdId,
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
      const household = await ensureHousehold(userId);
      const rows = await request('items', `?select=*&household_id=eq.${household.household_id}&order=expiration_date.asc.nullslast,created_at.desc`);
      return rows.map(mapRow);
    },
    async create(userId, item) {
      const household = await ensureHousehold(userId);
      const rows = await request('items', '', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(toDatabase(userId, household.household_id, item))
      });
      return mapRow(rows[0]);
    },
    async update(userId, id, item) {
      const household = await ensureHousehold(userId);
      const rows = await request('items', `?id=eq.${id}&household_id=eq.${household.household_id}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(toDatabase(userId, household.household_id, item))
      });
      return rows.length ? mapRow(rows[0]) : null;
    },
    async remove(userId, id) {
      const household = await ensureHousehold(userId);
      const rows = await request('items', `?id=eq.${id}&household_id=eq.${household.household_id}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=representation' }
      });
      return Array.isArray(rows) && rows.length > 0;
    },
    async getUserData(userId) {
      const household = await ensureHousehold(userId);
      const [recipes, shopping, settingsRows] = await Promise.all([
        request('custom_recipes', `?select=*&household_id=eq.${household.household_id}&order=created_at.desc`),
        request('shopping_items', `?select=*&household_id=eq.${household.household_id}&order=created_at.asc`),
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
      const household = await ensureHousehold(userId);
      const rows = await request('custom_recipes', '?on_conflict=household_id,id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({ user_id: userId, household_id: household.household_id, id: recipe.id, name: recipe.name, ingredients: recipe.ingredients, directions: recipe.directions, image_url: recipe.image || '' })
      });
      return mapRecipeRow(rows[0]);
    },
    async getRecipe(userId, id) {
      const household = await ensureHousehold(userId);
      const rows = await request('custom_recipes', `?select=*&id=eq.${encodeURIComponent(id)}&household_id=eq.${household.household_id}`);
      return rows.length ? mapRecipeRow(rows[0]) : null;
    },
    async removeRecipe(userId, id) {
      const household = await ensureHousehold(userId);
      const rows = await request('custom_recipes', `?id=eq.${encodeURIComponent(id)}&household_id=eq.${household.household_id}`, {
        method: 'DELETE', headers: { Prefer: 'return=representation' }
      });
      return rows.length > 0;
    },
    async createShoppingItem(userId, item) {
      const household = await ensureHousehold(userId);
      const rows = await request('shopping_items', '?on_conflict=household_id,id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({ user_id: userId, household_id: household.household_id, id: item.id, name: item.name, done: item.done })
      });
      return mapShoppingRow(rows[0]);
    },
    async updateShoppingItem(userId, id, done) {
      const household = await ensureHousehold(userId);
      const rows = await request('shopping_items', `?id=eq.${encodeURIComponent(id)}&household_id=eq.${household.household_id}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ done })
      });
      return rows.length > 0;
    },
    async removeShoppingItem(userId, id) {
      const household = await ensureHousehold(userId);
      const rows = await request('shopping_items', `?id=eq.${encodeURIComponent(id)}&household_id=eq.${household.household_id}`, {
        method: 'DELETE', headers: { Prefer: 'return=representation' }
      });
      return rows.length > 0;
    },
    async clearCompletedShopping(userId) {
      const household = await ensureHousehold(userId);
      const rows = await request('shopping_items', `?done=eq.true&household_id=eq.${household.household_id}`, {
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
    async getHousehold(user) {
      return householdData(user.id, user.email || '');
    },
    async renameHousehold(user, name) {
      const membership = await ensureHousehold(user.id, user.email || '');
      if (membership.role !== 'owner') throw Object.assign(new Error('Only the household owner can rename it.'), { statusCode: 403 });
      await request('households', `?id=eq.${membership.household_id}`, {
        method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ name })
      });
      return householdData(user.id, user.email || '');
    },
    async joinHousehold(user, code) {
      const targets = await request('households', `?select=*&invite_code=eq.${encodeURIComponent(code)}`);
      const target = targets[0];
      if (!target) throw Object.assign(new Error('That household code was not found.'), { statusCode: 404 });
      const current = await ensureHousehold(user.id, user.email || '');
      if (current.household_id === target.id) return householdData(user.id, user.email || '');
      await Promise.all(['items', 'custom_recipes', 'shopping_items'].map((table) => request(table, `?household_id=eq.${current.household_id}&user_id=eq.${user.id}`, {
        method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ household_id: target.id })
      })));
      await request('household_members', `?user_id=eq.${user.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      await request('household_members', '', {
        method: 'POST', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ household_id: target.id, user_id: user.id, email: user.email || '', role: 'member' })
      });
      if (current.role === 'owner') {
        const remaining = await request('household_members', `?select=user_id&household_id=eq.${current.household_id}&limit=1`);
        if (!remaining.length) await request('households', `?id=eq.${current.household_id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      }
      return householdData(user.id, user.email || '');
    },
    async claimLegacyData(userId) {
      const updateOwner = (table) => request(table, '?user_id=is.null', {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ user_id: userId })
      });
      await Promise.all(['items', 'custom_recipes', 'shopping_items', 'app_settings'].map(updateOwner));
      await ensureHousehold(userId);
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
