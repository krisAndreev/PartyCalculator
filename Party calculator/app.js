const STORAGE_KEY = "party-calculator-state-v1";

const state = loadState();
let ingredientDraft = [];

const els = {
  navButtons: Array.from(document.querySelectorAll(".nav-btn")),
  screens: Array.from(document.querySelectorAll(".screen")),

  statGuests: document.getElementById("stat-guests"),
  statTotal: document.getElementById("stat-total"),
  statChecked: document.getElementById("stat-checked"),

  exportData: document.getElementById("export-data"),
  importData: document.getElementById("import-data"),

  guestForm: document.getElementById("guest-form"),
  guestId: document.getElementById("guest-id"),
  guestName: document.getElementById("guest-name"),
  guestContact: document.getElementById("guest-contact"),
  guestNotes: document.getElementById("guest-notes"),
  guestCancel: document.getElementById("guest-cancel"),
  guestList: document.getElementById("guest-list"),

  dayForm: document.getElementById("day-form"),
  dayId: document.getElementById("day-id"),
  dayName: document.getElementById("day-name"),
  dayCancel: document.getElementById("day-cancel"),
  dayList: document.getElementById("day-list"),

  menuForm: document.getElementById("menu-form"),
  menuId: document.getElementById("menu-id"),
  menuDay: document.getElementById("menu-day"),
  menuDish: document.getElementById("menu-dish"),
  menuCancel: document.getElementById("menu-cancel"),
  menuList: document.getElementById("menu-list"),

  ingredientName: document.getElementById("ingredient-name"),
  ingredientQty: document.getElementById("ingredient-qty"),
  ingredientUnit: document.getElementById("ingredient-unit"),
  addIngredient: document.getElementById("add-ingredient"),
  ingredientDraft: document.getElementById("ingredient-draft"),

  syncGroceries: document.getElementById("sync-groceries"),
  printGroceries: document.getElementById("print-groceries"),
  groceryBody: document.getElementById("grocery-body"),
  manualGroceryForm: document.getElementById("manual-grocery-form"),
  manualItem: document.getElementById("manual-item"),
  manualQty: document.getElementById("manual-qty"),
  manualUnit: document.getElementById("manual-unit"),

  locationForm: document.getElementById("location-form"),
  locationId: document.getElementById("location-id"),
  locationName: document.getElementById("location-name"),
  locationLink: document.getElementById("location-link"),
  locationPrice: document.getElementById("location-price"),
  locationNotes: document.getElementById("location-notes"),
  locationCancel: document.getElementById("location-cancel"),
  locationList: document.getElementById("location-list"),

  includeLocation: document.getElementById("include-location"),
  generateFinance: document.getElementById("generate-finance"),
  financeSummary: document.getElementById("finance-summary"),
  financeBody: document.getElementById("finance-body")
};

init();

function init() {
  bindEvents();
  renderAll();
}

function bindEvents() {
  els.navButtons.forEach((btn) => {
    btn.addEventListener("click", () => setActiveScreen(btn.dataset.screen));
  });

  els.exportData.addEventListener("click", exportBackup);
  els.importData.addEventListener("change", importBackup);

  els.guestForm.addEventListener("submit", onGuestSubmit);
  els.guestCancel.addEventListener("click", resetGuestForm);

  els.dayForm.addEventListener("submit", onDaySubmit);
  els.dayCancel.addEventListener("click", resetDayForm);

  els.addIngredient.addEventListener("click", addIngredientDraft);
  els.menuForm.addEventListener("submit", onMenuSubmit);
  els.menuCancel.addEventListener("click", resetMenuForm);

  els.syncGroceries.addEventListener("click", () => {
    syncGroceriesFromMenu();
    saveAndRender();
  });
  els.printGroceries.addEventListener("click", () => window.print());
  els.manualGroceryForm.addEventListener("submit", onManualGrocerySubmit);

  els.locationForm.addEventListener("submit", onLocationSubmit);
  els.locationCancel.addEventListener("click", resetLocationForm);

  els.includeLocation.addEventListener("change", () => {
    state.includeLocation = els.includeLocation.checked;
    saveState();
    renderFinance();
  });
  els.generateFinance.addEventListener("click", generateFinances);
}

function setActiveScreen(screenName) {
  els.navButtons.forEach((btn) => btn.classList.toggle("active", btn.dataset.screen === screenName));
  els.screens.forEach((screen) => {
    screen.classList.toggle("active", screen.id === `screen-${screenName}`);
  });
}

function renderAll() {
  renderDays();
  renderGuests();
  renderMenu();
  renderGroceries();
  renderLocations();
  renderFinance();
  renderStats();
}

function saveAndRender() {
  saveState();
  renderAll();
}

function renderStats() {
  const total = getGroceriesTotal();
  const checkedCount = state.groceries.filter((item) => item.checked).length;

  els.statGuests.textContent = String(state.guests.length);
  els.statTotal.textContent = formatMoney(total);
  els.statChecked.textContent = `${checkedCount}/${state.groceries.length}`;
}

function onGuestSubmit(event) {
  event.preventDefault();
  const id = els.guestId.value;
  const guest = {
    id: id || uid(),
    name: els.guestName.value.trim(),
    contact: els.guestContact.value.trim(),
    notes: els.guestNotes.value.trim()
  };

  if (!guest.name) return;

  if (id) {
    state.guests = state.guests.map((g) => (g.id === id ? guest : g));
  } else {
    state.guests.push(guest);
  }

  resetGuestForm();
  saveAndRender();
}

function renderGuests() {
  if (!state.guests.length) {
    els.guestList.innerHTML = emptyState("No guests added yet.");
    return;
  }

  els.guestList.innerHTML = state.guests
    .map(
      (guest) => `
      <div class="list-item">
        <div>
          <strong>${escapeHtml(guest.name)}</strong>
          <div class="meta">
            ${guest.contact ? `Contact: ${escapeHtml(guest.contact)} · ` : ""}
            ${guest.notes ? escapeHtml(guest.notes) : "No notes"}
          </div>
        </div>
        <div class="item-actions">
          <button class="secondary" data-guest-edit="${guest.id}">Edit</button>
          <button class="secondary" data-guest-delete="${guest.id}">Delete</button>
        </div>
      </div>
    `
    )
    .join("");

  els.guestList.querySelectorAll("[data-guest-edit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const guest = state.guests.find((g) => g.id === btn.dataset.guestEdit);
      if (!guest) return;
      els.guestId.value = guest.id;
      els.guestName.value = guest.name;
      els.guestContact.value = guest.contact || "";
      els.guestNotes.value = guest.notes || "";
      els.guestCancel.classList.remove("hidden");
    });
  });

  els.guestList.querySelectorAll("[data-guest-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.guestDelete;
      state.guests = state.guests.filter((g) => g.id !== id);
      state.finances = state.finances.filter((f) => f.guestId !== id);
      saveAndRender();
    });
  });
}

function resetGuestForm() {
  els.guestForm.reset();
  els.guestId.value = "";
  els.guestCancel.classList.add("hidden");
}

function onDaySubmit(event) {
  event.preventDefault();
  const id = els.dayId.value;
  const day = {
    id: id || uid(),
    name: els.dayName.value.trim()
  };

  if (!day.name) return;

  if (id) {
    state.days = state.days.map((d) => (d.id === id ? day : d));
  } else {
    state.days.push(day);
  }

  resetDayForm();
  saveAndRender();
}

function renderDays() {
  if (!state.days.length) {
    els.dayList.innerHTML = emptyState("No days added yet.");
    els.menuDay.innerHTML = `<option value="">Add a day first</option>`;
    return;
  }

  els.dayList.innerHTML = state.days
    .map(
      (day) => `
      <div class="list-item">
        <strong>${escapeHtml(day.name)}</strong>
        <div class="item-actions">
          <button class="secondary" data-day-edit="${day.id}">Edit</button>
          <button class="secondary" data-day-delete="${day.id}">Delete</button>
        </div>
      </div>
    `
    )
    .join("");

  els.menuDay.innerHTML = [
    `<option value="">Choose a day</option>`,
    ...state.days.map((day) => `<option value="${day.id}">${escapeHtml(day.name)}</option>`)
  ].join("");

  els.dayList.querySelectorAll("[data-day-edit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const day = state.days.find((d) => d.id === btn.dataset.dayEdit);
      if (!day) return;
      els.dayId.value = day.id;
      els.dayName.value = day.name;
      els.dayCancel.classList.remove("hidden");
    });
  });

  els.dayList.querySelectorAll("[data-day-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dayId = btn.dataset.dayDelete;
      state.days = state.days.filter((d) => d.id !== dayId);
      state.menuItems = state.menuItems.filter((item) => item.dayId !== dayId);
      syncGroceriesFromMenu();
      saveAndRender();
    });
  });
}

function resetDayForm() {
  els.dayForm.reset();
  els.dayId.value = "";
  els.dayCancel.classList.add("hidden");
}

function addIngredientDraft() {
  const name = els.ingredientName.value.trim();
  const qty = num(els.ingredientQty.value);
  const unit = els.ingredientUnit.value.trim();

  if (!name) return;

  ingredientDraft.push({ id: uid(), name, quantity: qty || 0, unit });

  els.ingredientName.value = "";
  els.ingredientQty.value = "";
  els.ingredientUnit.value = "";
  renderIngredientDraft();
}

function renderIngredientDraft() {
  if (!ingredientDraft.length) {
    els.ingredientDraft.innerHTML = `<div class="empty">No ingredients yet.</div>`;
    return;
  }

  els.ingredientDraft.innerHTML = ingredientDraft
    .map(
      (ing) => `
      <div class="chip">
        ${escapeHtml(ing.name)} · ${ing.quantity || 0} ${escapeHtml(ing.unit || "")}
        <button type="button" data-ingredient-remove="${ing.id}">x</button>
      </div>
    `
    )
    .join("");

  els.ingredientDraft.querySelectorAll("[data-ingredient-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ingredientDraft = ingredientDraft.filter((ing) => ing.id !== btn.dataset.ingredientRemove);
      renderIngredientDraft();
    });
  });
}

function onMenuSubmit(event) {
  event.preventDefault();
  const id = els.menuId.value;
  const dayId = els.menuDay.value;
  const dish = els.menuDish.value.trim();

  if (!dayId || !dish || !ingredientDraft.length) {
    alert("Please choose day, add dish name, and at least one ingredient.");
    return;
  }

  const item = {
    id: id || uid(),
    dayId,
    dish,
    ingredients: ingredientDraft.map((ing) => ({ ...ing }))
  };

  if (id) {
    state.menuItems = state.menuItems.map((entry) => (entry.id === id ? item : entry));
  } else {
    state.menuItems.push(item);
  }

  resetMenuForm();
  saveAndRender();
}

function renderMenu() {
  renderIngredientDraft();
  if (!state.menuItems.length) {
    els.menuList.innerHTML = emptyState("No dishes added yet.");
    return;
  }

  const dayMap = new Map(state.days.map((d) => [d.id, d.name]));

  els.menuList.innerHTML = state.menuItems
    .map((item) => {
      const ingredientText = item.ingredients
        .map((ing) => `${escapeHtml(ing.name)} (${ing.quantity || 0} ${escapeHtml(ing.unit || "")})`)
        .join(" · ");

      return `
      <div class="list-item">
        <div>
          <strong>${escapeHtml(item.dish)}</strong>
          <div class="meta">${escapeHtml(dayMap.get(item.dayId) || "Unknown day")}</div>
          <div class="meta">${ingredientText}</div>
        </div>
        <div class="item-actions">
          <button class="secondary" data-menu-edit="${item.id}">Edit</button>
          <button class="secondary" data-menu-delete="${item.id}">Delete</button>
        </div>
      </div>`;
    })
    .join("");

  els.menuList.querySelectorAll("[data-menu-edit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = state.menuItems.find((entry) => entry.id === btn.dataset.menuEdit);
      if (!item) return;

      els.menuId.value = item.id;
      els.menuDay.value = item.dayId;
      els.menuDish.value = item.dish;
      ingredientDraft = item.ingredients.map((ing) => ({ ...ing }));
      els.menuCancel.classList.remove("hidden");
      renderIngredientDraft();
    });
  });

  els.menuList.querySelectorAll("[data-menu-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.menuItems = state.menuItems.filter((entry) => entry.id !== btn.dataset.menuDelete);
      syncGroceriesFromMenu();
      saveAndRender();
    });
  });
}

function resetMenuForm() {
  els.menuForm.reset();
  els.menuId.value = "";
  ingredientDraft = [];
  els.menuCancel.classList.add("hidden");
  renderIngredientDraft();
}

function onManualGrocerySubmit(event) {
  event.preventDefault();
  const name = els.manualItem.value.trim();
  if (!name) return;

  state.groceries.push({
    id: uid(),
    name,
    quantity: num(els.manualQty.value),
    unit: els.manualUnit.value.trim(),
    price: 0,
    checked: false,
    source: "manual"
  });

  els.manualGroceryForm.reset();
  saveAndRender();
}

function syncGroceriesFromMenu() {
  const aggregated = aggregateIngredientsFromMenu();
  const menuByKey = new Map();

  state.groceries
    .filter((item) => item.source !== "manual")
    .forEach((item) => menuByKey.set(itemKey(item.name, item.unit), item));

  const syncedMenuItems = aggregated.map((item) => {
    const key = itemKey(item.name, item.unit);
    const existing = menuByKey.get(key);

    return {
      id: existing?.id || uid(),
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      price: existing ? num(existing.price) : 0,
      checked: existing?.checked || false,
      source: "menu"
    };
  });

  const manualItems = state.groceries.filter((item) => item.source === "manual");
  state.groceries = [...syncedMenuItems, ...manualItems];
}

function aggregateIngredientsFromMenu() {
  const map = new Map();

  state.menuItems.forEach((dish) => {
    dish.ingredients.forEach((ingredient) => {
      const key = itemKey(ingredient.name, ingredient.unit);
      const previous = map.get(key);
      if (previous) {
        previous.quantity += num(ingredient.quantity);
      } else {
        map.set(key, {
          name: ingredient.name,
          unit: ingredient.unit || "",
          quantity: num(ingredient.quantity)
        });
      }
    });
  });

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

function renderGroceries() {
  if (!state.groceries.length) {
    els.groceryBody.innerHTML = `<tr><td colspan="6">No grocery items yet. Click "Sync From Menu".</td></tr>`;
    return;
  }

  const rows = [...state.groceries].sort((a, b) => Number(a.checked) - Number(b.checked));

  els.groceryBody.innerHTML = rows
    .map(
      (item) => `
      <tr class="${item.checked ? "paid-row" : ""}">
        <td class="checkbox-cell"><input type="checkbox" data-grocery-check="${item.id}" ${item.checked ? "checked" : ""} /></td>
        <td>${escapeHtml(item.name)}</td>
        <td><input type="number" min="0" step="0.01" data-grocery-qty="${item.id}" value="${num(item.quantity)}" /></td>
        <td><input type="text" data-grocery-unit="${item.id}" value="${escapeAttr(item.unit || "")}" /></td>
        <td><input type="number" min="0" step="0.01" data-grocery-price="${item.id}" value="${num(item.price)}" /></td>
        <td><button class="secondary" data-grocery-delete="${item.id}">Remove</button></td>
      </tr>
    `
    )
    .join("");

  els.groceryBody.querySelectorAll("[data-grocery-check]").forEach((input) => {
    input.addEventListener("change", () => {
      const item = state.groceries.find((entry) => entry.id === input.dataset.groceryCheck);
      if (!item) return;
      item.checked = input.checked;
      saveAndRender();
    });
  });

  els.groceryBody.querySelectorAll("[data-grocery-qty]").forEach((input) => {
    input.addEventListener("change", () => {
      const item = state.groceries.find((entry) => entry.id === input.dataset.groceryQty);
      if (!item) return;
      item.quantity = num(input.value);
      saveAndRender();
    });
  });

  els.groceryBody.querySelectorAll("[data-grocery-unit]").forEach((input) => {
    input.addEventListener("change", () => {
      const item = state.groceries.find((entry) => entry.id === input.dataset.groceryUnit);
      if (!item) return;
      item.unit = input.value.trim();
      saveAndRender();
    });
  });

  els.groceryBody.querySelectorAll("[data-grocery-price]").forEach((input) => {
    input.addEventListener("change", () => {
      const item = state.groceries.find((entry) => entry.id === input.dataset.groceryPrice);
      if (!item) return;
      item.price = num(input.value);
      saveAndRender();
    });
  });

  els.groceryBody.querySelectorAll("[data-grocery-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.groceries = state.groceries.filter((item) => item.id !== btn.dataset.groceryDelete);
      saveAndRender();
    });
  });
}

function onLocationSubmit(event) {
  event.preventDefault();

  const id = els.locationId.value;
  const location = {
    id: id || uid(),
    name: els.locationName.value.trim(),
    link: els.locationLink.value.trim(),
    price: num(els.locationPrice.value),
    notes: els.locationNotes.value.trim(),
    selected: false
  };

  if (!location.name) return;

  if (id) {
    const previous = state.locations.find((loc) => loc.id === id);
    location.selected = Boolean(previous?.selected);
    state.locations = state.locations.map((loc) => (loc.id === id ? location : loc));
  } else {
    state.locations.push(location);
  }

  resetLocationForm();
  saveAndRender();
}

function renderLocations() {
  if (!state.locations.length) {
    els.locationList.innerHTML = emptyState("No locations yet.");
    return;
  }

  els.locationList.innerHTML = state.locations
    .map(
      (location) => `
      <article class="location-card ${location.selected ? "selected" : ""}">
        <h3>${escapeHtml(location.name)}</h3>
        <p><strong>Price:</strong> ${formatMoney(location.price)}</p>
        <p class="meta">${location.notes ? escapeHtml(location.notes) : "No notes"}</p>
        ${
          location.link
            ? `<a href="${escapeAttr(location.link)}" target="_blank" rel="noreferrer noopener">Open Link</a>`
            : ""
        }
        <div class="item-actions">
          <button class="secondary" data-location-select="${location.id}">${
            location.selected ? "Selected" : "Select"
          }</button>
          <button class="secondary" data-location-edit="${location.id}">Edit</button>
          <button class="secondary" data-location-delete="${location.id}">Delete</button>
        </div>
      </article>
    `
    )
    .join("");

  els.locationList.querySelectorAll("[data-location-select]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.locationSelect;
      state.locations = state.locations.map((loc) => ({ ...loc, selected: loc.id === id }));
      saveAndRender();
    });
  });

  els.locationList.querySelectorAll("[data-location-edit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const location = state.locations.find((loc) => loc.id === btn.dataset.locationEdit);
      if (!location) return;
      els.locationId.value = location.id;
      els.locationName.value = location.name;
      els.locationLink.value = location.link || "";
      els.locationPrice.value = num(location.price);
      els.locationNotes.value = location.notes || "";
      els.locationCancel.classList.remove("hidden");
    });
  });

  els.locationList.querySelectorAll("[data-location-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.locations = state.locations.filter((loc) => loc.id !== btn.dataset.locationDelete);
      saveAndRender();
    });
  });
}

function resetLocationForm() {
  els.locationForm.reset();
  els.locationId.value = "";
  els.locationCancel.classList.add("hidden");
}

function generateFinances() {
  if (!state.guests.length) {
    alert("Add at least one guest to generate finances.");
    return;
  }

  const groceryTotal = getGroceriesTotal();
  const selectedLocation = state.locations.find((loc) => loc.selected);
  const locationFee = state.includeLocation ? num(selectedLocation?.price) : 0;
  const grandTotal = groceryTotal + locationFee;
  const split = splitAmounts(grandTotal, state.guests.length);

  const prevByGuest = new Map(state.finances.map((entry) => [entry.guestId, entry]));

  state.finances = state.guests.map((guest, idx) => {
    const previous = prevByGuest.get(guest.id);
    return {
      guestId: guest.id,
      owes: split[idx],
      paid: previous?.paid || false,
      paymentMethod: previous?.paymentMethod || ""
    };
  });

  saveAndRender();
}

function renderFinance() {
  els.includeLocation.checked = Boolean(state.includeLocation);

  const groceryTotal = getGroceriesTotal();
  const selectedLocation = state.locations.find((loc) => loc.selected);
  const locationFee = state.includeLocation ? num(selectedLocation?.price) : 0;
  const grandTotal = groceryTotal + locationFee;
  const paidCount = state.finances.filter((entry) => entry.paid).length;
  const perGuest = state.finances.length ? state.finances[0].owes : state.guests.length ? grandTotal / state.guests.length : 0;

  els.financeSummary.innerHTML = `
    <div class="finance-metric"><span>Groceries</span><strong>${formatMoney(groceryTotal)}</strong></div>
    <div class="finance-metric"><span>Location</span><strong>${formatMoney(locationFee)}</strong></div>
    <div class="finance-metric"><span>Total</span><strong>${formatMoney(grandTotal)}</strong></div>
    <div class="finance-metric"><span>Per Guest</span><strong>${formatMoney(perGuest)}</strong></div>
  `;

  if (!state.finances.length) {
    els.financeBody.innerHTML = `<tr><td colspan="4">Click "Generate Finances" to create the split.</td></tr>`;
    return;
  }

  const guestMap = new Map(state.guests.map((guest) => [guest.id, guest]));

  els.financeBody.innerHTML = state.finances
    .map((entry) => {
      const guest = guestMap.get(entry.guestId);
      return `
      <tr class="${entry.paid ? "paid-row" : ""}">
        <td>${escapeHtml(guest?.name || "Unknown guest")}</td>
        <td>${formatMoney(entry.owes)}</td>
        <td class="checkbox-cell"><input type="checkbox" data-finance-paid="${entry.guestId}" ${
          entry.paid ? "checked" : ""
        } /></td>
        <td>
          <select data-finance-method="${entry.guestId}">
            <option value="">Select method</option>
            ${paymentOptions(entry.paymentMethod)}
          </select>
        </td>
      </tr>
    `;
    })
    .join("");

  els.financeBody.querySelectorAll("[data-finance-paid]").forEach((input) => {
    input.addEventListener("change", () => {
      const record = state.finances.find((entry) => entry.guestId === input.dataset.financePaid);
      if (!record) return;
      record.paid = input.checked;
      saveAndRender();
    });
  });

  els.financeBody.querySelectorAll("[data-finance-method]").forEach((select) => {
    select.addEventListener("change", () => {
      const record = state.finances.find((entry) => entry.guestId === select.dataset.financeMethod);
      if (!record) return;
      record.paymentMethod = select.value;
      saveAndRender();
    });
  });

  if (paidCount === state.finances.length) {
    els.financeSummary.innerHTML +=
      `<div class="finance-metric"><span>Status</span><strong style="color: var(--ok)">All settled</strong></div>`;
  }
}

function paymentOptions(selected) {
  const options = ["Cash", "Card", "Bank Transfer", "PayPal", "Venmo", "Revolut", "Other"];
  return options
    .map((option) => `<option value="${option}" ${selected === option ? "selected" : ""}>${option}</option>`)
    .join("");
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `party-calculator-backup-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function importBackup(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || "{}"));
      const next = sanitizeState(parsed);

      state.guests = next.guests;
      state.days = next.days;
      state.menuItems = next.menuItems;
      state.groceries = next.groceries;
      state.locations = next.locations;
      state.finances = next.finances;
      state.includeLocation = next.includeLocation;
      saveAndRender();
    } catch {
      alert("Invalid backup file.");
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return sanitizeState({});
    return sanitizeState(JSON.parse(raw));
  } catch {
    return sanitizeState({});
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function sanitizeState(input) {
  return {
    guests: Array.isArray(input.guests) ? input.guests : [],
    days: Array.isArray(input.days) ? input.days : [],
    menuItems: Array.isArray(input.menuItems) ? input.menuItems : [],
    groceries: Array.isArray(input.groceries) ? input.groceries : [],
    locations: Array.isArray(input.locations) ? input.locations : [],
    finances: Array.isArray(input.finances) ? input.finances : [],
    includeLocation: Boolean(input.includeLocation)
  };
}

function getGroceriesTotal() {
  return state.groceries.reduce((total, item) => total + num(item.price), 0);
}

function splitAmounts(total, count) {
  const cents = Math.round(num(total) * 100);
  if (!count) return [];
  const base = Math.floor(cents / count);
  let remainder = cents % count;

  return Array.from({ length: count }, () => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return (base + extra) / 100;
  });
}

function uid() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function num(value) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(num(value));
}

function itemKey(name, unit) {
  return `${normalize(name)}|${normalize(unit || "")}`;
}

function normalize(text) {
  return String(text || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function emptyState(message) {
  return `<div class="empty">${escapeHtml(message)}</div>`;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("`", "");
}
