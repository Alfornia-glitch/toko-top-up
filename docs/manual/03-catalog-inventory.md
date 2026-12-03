# Chapter 3: Catalog and inventory

This chapter covers what the store sells and how much of it is in stock: products and their variants, stock levels and adjustments, and the brands and categories that organise the catalog.

In this chapter

- Products list
- New product
- Edit product (General, Images, Options, Variants, Forms and Stock tabs)
- Inventory: stock levels, adjustments and movements
- Brands
- Categories
- Common questions

---

## Products list

**Where:** Sidebar > **Products** · `/admin/products` · **Who:** Admin or Super Admin.

![Products list](screenshots/admin-products.png)

The Products list is the catalog: every product the store sells, with its price, stock and status.

### What you see

- The **Products** title, the subtitle "Manage the catalog, pricing and stock.", and the **New product** button.
- Filters: **Search** (placeholder "Search name, SKU or slug"), **Status** (**Draft**, **Active**, **Archived**), **Category** (defaults to "All categories") and **Brand** (defaults to "All brands"). On phones, use the **Filters** button.
- Columns: **Product** (thumbnail and name), **SKU**, **Status**, **Price**, **Stock** and **Updated**.
  - **Stock** is the total across all variants of the product.
  - **SKU** and **Updated** appear on wide screens only.
- Click **Product**, **SKU**, **Price** or **Updated** to sort.
- Per row: a pencil icon (**Edit product**) and a red archive icon (**Archive product**). The archive icon is hidden for products that are already archived.
- 25 products per page.

### How to find a product

1. Go to **Products**.
2. Type part of the product name, SKU or slug in **Search**.
3. Narrow with **Status**, **Category** or **Brand** if needed.
4. Click the product name or the pencil icon to open it.

### How to archive a product

Archiving hides a product from the storefront without deleting it.

1. In the row for the product, click the archive icon (**Archive product**).
2. In the dialog, read "Archive “[product name]”? It will be hidden from the storefront." and click **Archive**.

To bring it back, open the product, set **Status** to **Active**, and click **Save product**.

> **Caution:** Archiving is reversible, but the product is hidden from customers straight away. Check that nothing is still waiting to ship before you archive it.

> **Note:** This panel cannot permanently delete a product. Permanent deletion is a Super Admin task.

---

## New product

**Where:** Products > **New product** · `/admin/products/new` · **Who:** Admin or Super Admin.

![New product, General tab](screenshots/admin-products-new-tab-general.png)

Use this page to add a product to the catalog. The form has five tabs: **General**, **Images**, **Options**, **Variants** and **Forms**. The **Stock** tab appears only when you edit an existing product. You can move between tabs before saving; nothing is saved until you click **Save product**.

**Save product** and **Cancel** appear at the top and the bottom of the form. **Cancel** returns you to the Products list without saving.

After a successful save you return to the Products list.

The General, Images, Options, Variants and Forms tabs are described below. They are the same tabs you see when you edit a product (see "Edit product").

---

## Edit product

**Where:** Products list, then the pencil icon (or click the product name) · `/admin/products/{id}` · **Who:** Admin or Super Admin.

![Edit product, Stock tab](screenshots/admin-products-detail-tab-stock.png)

The Edit product page uses the same form as **New product**, filled in with the product's current details. The tab labels show how many images, options and variants the product has, for example "Images (1)", "Options (1)" and "Variants (3)".

Click **Save product** at the top or the bottom to save changes to any tab. **Cancel** discards your changes.

### General tab

Basic details of the product.

**How to change the name, price or status:**

1. Open the product and stay on the **General** tab.
2. Change the fields you need.
3. Click **Save product**.

| Field             | Required        | Rules and limits                                 | Notes                                                                                                                                                                     |
| ----------------- | --------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name              | Yes             | Up to 250 characters                             | Error: "Product name is required."                                                                                                                                        |
| SKU               | Yes             | Up to 100 characters, unique across all products | Error: "SKU is required." Two products cannot share a SKU.                                                                                                                |
| Slug              | No              | Up to 250 characters                             | Used in the web address. Leave empty to create it from the name. When you edit an existing product, the slug stays the same when you rename it, unless you clear the box. |
| Short description | No              | Up to 1000 characters                            | Shown in listings                                                                                                                                                         |
| Description       | No              | Up to 20000 characters                           | Full product description                                                                                                                                                  |
| Status            | Yes             | **Draft**, **Active** or **Archived**            | New products default to **Draft**. Draft and archived products are hidden from the storefront.                                                                            |
| Currency          | No              | Three-letter code                                | Defaults to IDR                                                                                                                                                           |
| Price             | Yes             | Whole number, 0 or more                          | Shown in rupiah. Error: "Price must be a valid amount."                                                                                                                   |
| Compare-at price  | No              | Whole number, 0 or more                          | Leave empty when the product is not on sale. Error: "Compare-at price must be a valid amount."                                                                            |
| Brand             | No              | Choose from your brands                          | Defaults to no brand                                                                                                                                                      |
| Category          | No              | Choose from your categories                      | Defaults to no category                                                                                                                                                   |
| Featured          | No              | On or off                                        | Highlights the product on the storefront                                                                                                                                  |
| New arrival       | No              | On or off                                        | Shows the product in new arrivals                                                                                                                                         |
| Deal              | No              | On or off                                        | Marks a limited-time deal. Turning it on shows **Deal ends**.                                                                                                             |
| Deal ends         | When Deal is on | Date and time                                    | Error: "Deal end date is invalid."                                                                                                                                        |
| Shipping info     | No              | Up to 5000 characters                            | Shown on the product page                                                                                                                                                 |
| Return policy     | No              | Up to 5000 characters                            | Shown on the product page                                                                                                                                                 |

### Images tab

![Edit product, Images tab](screenshots/admin-products-detail-tab-images-1.png)

Photos of the product. The first image is the catalog thumbnail.

**How to add an image:**

1. Open the **Images** tab and click **Add image**. The media library opens.
2. Choose an existing picture, or upload a new one.
3. Optionally type alt text (a short description of the picture).
4. Use the up and down arrows to change the order. The first image becomes the thumbnail.
5. Click **Save product**.

| Rule               | Detail                         |
| ------------------ | ------------------------------ |
| File types         | JPEG, PNG, WebP, AVIF or GIF   |
| File size          | Up to 5 MiB per image          |
| Images per product | Up to 30                       |
| Alt text           | Optional, up to 250 characters |

To remove an image, use its remove control. Changes apply when you click **Save product**.

> **Note:** The Images tab shows "No images yet. Add one from the media library." until you add one.

### Options tab

![Edit product, Options tab](screenshots/admin-products-detail-tab-options-1.png)

Option groups are the choices a customer picks from, such as Size or Color. The Options tab says: "Define option groups such as Size or Color and the values customers can pick."

**How to set up options:**

1. Open the **Options** tab and click **Add option**.
2. Type the option name, for example "Size".
3. Click **Add value** and type each value, for example "S", "M" and "L".
4. For a color option, you can add a color code for each value. The storefront uses it to show a color swatch.
5. Use the arrows to reorder the groups or values, or the remove control to delete them.
6. Click **Save product**.

| Field                     | Required | Rules and limits                                                |
| ------------------------- | -------- | --------------------------------------------------------------- |
| Option name               | Yes      | Up to 100 characters. Error: "Every option group needs a name." |
| Option value text         | Yes      | Up to 100 characters. Error: "Every option value needs text."   |
| Color code (hex)          | No       | Only for color swatches                                         |
| Option groups per product |          | Up to 20                                                        |
| Values per group          |          | Up to 100                                                       |

> **Caution:** Saving replaces the whole list of option groups with what is on screen. Check the list before you save.

### Variants tab

![Edit product, Variants tab](screenshots/admin-products-detail-tab-variants-3.png)

Variants are the purchasable versions of a product, each with its own SKU, price and stock. For a T-shirt with sizes S and M and colors red and blue, you would have four variants.

**How to add a variant:**

1. Open the **Variants** tab and click **Add variant**. A new row appears, set to the first value of each option group.
2. Fill in the row: SKU, name, price, stock and status.
3. Choose a value in each option select to match the combination.
4. Repeat for each combination you sell.
5. Click **Save product**.

| Field          | Required | Rules and limits                        | Notes                                        |
| -------------- | -------- | --------------------------------------- | -------------------------------------------- |
| SKU            | Yes      | Up to 100 characters                    | Error: "Every variant needs a SKU and name." |
| Name           | Yes      | Up to 200 characters                    | Error: "Every variant needs a SKU and name." |
| Price          | Yes      | Whole number, 0 or more                 | Error: "Every variant needs a valid price."  |
| Compare at     | No       | Whole number, 0 or more                 | Optional comparison price                    |
| Stock          | No       | Whole number, 0 or more. Defaults to 0. | See the caution below                        |
| Weight (g)     | No       | Whole number, 0 or more                 | In grams                                     |
| Status         | Yes      | **Active** or **Inactive**              | Inactive variants are not sold               |
| Option selects |          | One per option group                    | Values come from the **Options** tab         |

Up to 500 variants per product.

To remove a variant, click its remove control and save. The variant is not deleted. It is set to **Inactive** with stock 0, so its history stays intact.

> **Caution:** Removing a variant sets its stock to 0 and marks it **Inactive**. Inactive variants still appear in the Inventory list and count as low stock on the Dashboard.

> **Caution:** Stock values in this tab are saved with the product. If someone changes a variant's stock on the Inventory page while you have this product open, saving the product puts back the old number. Make stock changes on the **Stock** tab or the Inventory page, and reload the product before you edit variants.

### Forms tab

![Edit product, Forms tab](screenshots/admin-products-detail-tab-forms.png)

Forms are the extra details a buyer must fill in before buying, for example a name for an engraving or a size chart request. Buyers choose one of the forms attached to the product. The form marked as **Default** is preselected.

The tab says "Buyers choose one of these forms. The form marked default is preselected." Without forms, it says "No forms yet. Buyers do not need to enter account details for this product."

**How to add a form:**

1. Open the **Forms** tab.
2. To use a ready-made form, choose a template in **Attach template** ("Choose a template").
3. To build your own, click **Custom form**.
4. Enter the **Form name** and an optional **Description** (up to 200 characters).
5. Add the fields for the form. A custom form must have at least one valid field.
6. Click **Save product**.

| Field       | Required | Rules and limits                | Notes                                                                                                             |
| ----------- | -------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Form name   | Yes      |                                 | Error: "Every product form needs a name."                                                                         |
| Description | No       | Up to 200 characters            |                                                                                                                   |
| Kind        | Yes      | **Custom** or **From template** | A template form follows the template and cannot be edited here. Use **Detach & customize** to make your own copy. |

A form linked to a template needs that template to still exist. A template that other products still use cannot be deleted until those products detach it.

### Stock tab

Available on existing products only. It lists the product's variants and their current stock, and lets you adjust each one.

**How to adjust stock from a product:**

1. Open the product and click the **Stock** tab.
2. Find the variant and click **Adjust**.
3. The **Adjust stock** dialog opens. Enter the change, a reason and, optionally, a reference. See "How to adjust stock" in the Inventory section below.

The tab also shows **Recent movements**: the latest 20 stock changes for this product, or "No stock movements yet." if there are none.

The hint reads "Stock changes are recorded as movements. Adjust a variant here instead of editing it in the variant list."

---

## Inventory

**Where:** Sidebar > **Inventory** · `/admin/inventory` · **Who:** Admin or Super Admin.

![Inventory](screenshots/admin-inventory.png)

Inventory shows the stock level of every variant across the catalog. From here you can find low stock, adjust stock, and check the history of stock changes.

### What you see

- The **Inventory** title, the subtitle "Track stock levels and adjust variants." and a **Refresh** button that reloads both tables.
- A **Search** box (placeholder "Search by product, variant or SKU") with a **Search** button, and the **Low stock only** switch.
- The variant table, with columns:
  - **Product**: name and product SKU.
  - **Variant**: name and variant SKU (wide screens).
  - **Stock**: shown in red and bold when 5 or fewer.
  - **Status**: **Active** or **Inactive**.
  - **Adjust**: the button for each row.
  - 25 per page.
- The **Recent stock movements** table below, with columns **When**, **Product**, **Variant**, **Change**, **Reason** and **Reference**. Shows 10 per page.

### Low stock

Stock of **5 or fewer** counts as low. Turn on **Low stock only** to list just those variants. The same threshold is used on the Dashboard.

> **Note:** Inactive variants and variants of archived products can appear in the low stock list. Check the **Status** column before you restock.

### How to adjust stock

Use an adjustment whenever physical stock changes and the system must match: stock received from a supplier, damaged items written off, or a recount.

1. On the Inventory page, find the variant and click **Adjust** (or use the **Stock** tab of the product).
2. In the **Adjust stock** dialog, type the **Change**. Use a positive number to add stock and a negative number to remove it.
3. In **Reason**, describe why, for example "Stock received".
4. Optionally fill in **Reference type** (for example "purchase_order") and **Reference ID**, so you can trace the change later.
5. Click **Adjust stock**.

| Field          | Required | Rules and limits       | Notes                                                                  |
| -------------- | -------- | ---------------------- | ---------------------------------------------------------------------- |
| Change         | Yes      | Whole number, not zero | Error: "Enter a non-zero whole number." Negative numbers remove stock. |
| Reason         | Yes      | 1 to 250 characters    | Error: "Reason is required."                                           |
| Reference type | No       | Up to 100 characters   |                                                                        |
| Reference ID   | No       | Up to 100 characters   |                                                                        |

If the change would take stock below zero, the adjustment is refused with "Stock cannot go below zero (current: N)."

> **Caution:** An adjustment changes the stock the store can sell straight away. Adjustments are recorded in the movements table, but they are not recorded in the audit log. Check the number and the sign before you click **Adjust stock**.

### Recent stock movements

The movements table is a history of every stock change, newest first.

- **Change** is green for additions and red for removals.
- **Reason** shows "Order" for stock reserved when a customer checks out, and "Order cancelled" when stock is released again after a cancellation or failed payment. Other reasons show the text you typed.
- **Reference** shows the reference you entered, if any.

Stock is reserved when a customer checks out and released when their order is cancelled or their payment expires. Returns and refunds do not change stock; adjust it yourself when goods come back.

> **Note:** The **Refresh** button reloads both the variant table and the movements table.

---

## Brands

**Where:** Sidebar > **Brands** · `/admin/brands` · **Who:** Admin or Super Admin.

![Brands](screenshots/admin-brands.png)

Brands are the manufacturers or labels that products belong to. Brands are shown across the catalog on the storefront.

### What you see

- The **Brands** title, the subtitle "Manage the brands shown across the catalog." and the **New brand** button.
- A table with columns **Logo**, **Name**, **Slug**, **Products** (how many products use the brand), **Status** and **Updated**, with an edit icon (**Edit brand**) and a red delete icon (**Delete brand**) on each row.
- Sorted by **Name** by default. Click a column header to sort by it.
- All brands appear on one page. Empty list: "No brands yet."

### How to add a brand

1. Click **New brand**.
2. Type the **Name**.
3. Optionally type a **Slug**. Leave it empty to create it from the name.
4. Optionally choose a **Logo** from the media library. Use **Remove** to take it off again.
5. Optionally type a **Description**.
6. Choose a **Status**: **Active** (the default) or **Inactive**.
7. Click **Create brand**.

### How to edit a brand

1. Click the edit icon (**Edit brand**) on the row.
2. Change the details.
3. Click **Save changes**.

| Field       | Required | Rules and limits                         | Notes                                  |
| ----------- | -------- | ---------------------------------------- | -------------------------------------- |
| Name        | Yes      | Up to 200 characters                     | Error: "Name is required."             |
| Slug        | No       | Up to 200 characters                     | Leave empty to create it from the name |
| Logo        | No       | JPEG, PNG, WebP, AVIF or GIF up to 5 MiB | Chosen from the media library          |
| Description | No       | Up to 5000 characters                    |                                        |
| Status      | Yes      | **Active** or **Inactive**               | Defaults to **Active**                 |

### How to delete a brand

1. Click the delete icon (**Delete brand**) on the row.
2. In the dialog, read "Delete “[brand name]”? Brands with products cannot be deleted." and confirm.

> **Caution:** A brand cannot be deleted while any product uses it, whatever the product's status. If you see "Reassign or delete products that use this brand first.", open each product, choose a different brand (or none), save, and then try again.

> **Note:** Setting a brand to **Inactive** is a safer way to hide it when you are not sure you will need it again.

---

## Categories

**Where:** Sidebar > **Categories** · `/admin/categories` · **Who:** Admin or Super Admin.

![Categories](screenshots/admin-categories.png)

Categories organise products into a browsable structure, with parent categories and sub-categories (for example "Electronics" with "Phones" and "Audio" inside it).

### What you see

- The **Categories** title, the subtitle "Organise products into a browsable hierarchy." and the **New category** button.
- A table with columns **Name**, **Slug**, **Parent**, **Products** (how many products are in the category), **Position**, **Status** and **Updated**, with an edit icon (**Edit category**) and a delete icon (**Delete category**) on each row.
- Click a column header to sort. All categories appear on one page. Empty list: "No categories yet."

### How to add or edit a category

1. Click **New category**, or the edit icon on an existing row.
2. Fill in the fields below.
3. Click **Create category** (or **Save changes** when editing).

| Field           | Required | Rules and limits                        | Notes                                                                                 |
| --------------- | -------- | --------------------------------------- | ------------------------------------------------------------------------------------- |
| Name            | Yes      | Up to 200 characters                    | Error: "Name is required."                                                            |
| Slug            | No       | Up to 200 characters                    | Leave empty to create it from the name                                                |
| Parent category | No       | Choose a category, or "No parent"       | Makes this a sub-category                                                             |
| Image           | No       | Chosen from the media library           | Shown in the category carousel on the storefront                                      |
| Description     | No       | Up to 5000 characters                   |                                                                                       |
| Position        | No       | Whole number, 0 or more. Defaults to 0. | Lower numbers appear first. Error: "Position must be a whole number of zero or more." |
| Status          | Yes      | **Active** or **Inactive**              | Defaults to **Active**                                                                |

### Rules for the structure

- A category cannot be its own parent.
- A category cannot be placed under one of its own sub-categories, because that would make a loop.
- A category cannot be deleted while it has sub-categories or products. The products count includes products of every status.

### How to delete a category

1. Click the delete icon (**Delete category**) on the row.
2. In the dialog, read "Delete “[category name]”? Categories with products or child categories cannot be deleted." and confirm.

If it is refused with "Move or delete child categories and products first", move the products to another category (open each product on the **General** tab and change **Category**), move or delete the sub-categories, and try again.

> **Caution:** Setting a category to **Inactive** hides it on the storefront. Products in it are not moved or hidden automatically.

---

## Common questions

**Why does a product I removed a variant from still show in the low stock list?**
When you remove a variant, the system keeps it with status **Inactive** and stock 0, so its history is not lost. Inactive variants still appear on the Inventory page and count as low stock. You can ignore them, or check the **Status** column when you restock.

**I edited a product and its stock went back to an old number. What happened?**
Stock on the Variants tab is saved with the rest of the product. If stock changed on the Inventory page after you opened the product, saving the product wrote back the number it had when you opened it. Reload the product before you change variants, and make stock changes with **Adjust** only.

**Can I delete a product?**
Not from this panel. Archive it instead. It disappears from the storefront, and you can set it back to **Active** later. Permanent deletion is a Super Admin task.

**Why can't I delete a brand or category?**
Both are protected while anything depends on them. A brand cannot be deleted while any product uses it. A category cannot be deleted while it has products or sub-categories. Move or remove those first, or set the brand or category to **Inactive**.

**What is the difference between Draft, Active and Archived?**
**Draft** is a product you are still working on: it is not shown to customers. **Active** is on sale. **Archived** is hidden from the storefront but kept on record, and you can set it back to **Active** at any time.

**Is there a way to see what changed on a stock number?**
Yes. Use the **Recent stock movements** table on the Inventory page or the **Recent movements** list on a product's **Stock** tab. Each entry shows the change, the reason and any reference you entered.
