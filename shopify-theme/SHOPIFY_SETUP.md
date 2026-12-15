# MAISON LUMIERE — Shopify Store & Theme Setup Guide

## 1. Upload the Shopify Theme
1. Compress the `/shopify-theme/` directory into a `.zip` file containing `layout/`, `config/`, `sections/`, `templates/`, and `assets/`.
2. In **Shopify Admin**, go to **Online Store → Themes → Add theme → Upload zip file**.
3. Click **Customize** to assign your campaign photography (`hero-campaign.liquid`), featured product (`main-product.liquid`), and editable announcement count (`announcement-bar.liquid`).

## 2. Create the Main Product
1. In **Shopify Admin → Products → Add product**:
   - **Title**: `Maison Lumiere 360° Sculpting Massage Tool`
   - **Description**: `A stylish and convenient massage tool designed to complement your daily self-care and wellness routine.`
   - **Price**: `$25.99 USD`
   - **Media**: Upload the studio plinth, campaign model, macro roller, and vanity lifestyle photos.

## 3. Configure Automatic Bundle Discounts (Applied in Cart & Checkout)
To ensure discounts apply automatically inside Shopify Cart and Checkout (not only visually):
1. Go to **Shopify Admin → Discounts → Create discount → Amount off products** (or **Amount off order**).
2. Choose **Automatic discount** and create two tiers:
   - **Tier 1 (Duo Set — Save $7.00)**:
     - Method: Automatic discount
     - Discount value: Fixed amount `$7.00 USD`
     - Minimum purchase requirement: Minimum quantity of items = `2`
     - Applies to: `Maison Lumiere 360° Sculpting Massage Tool`
   - **Tier 2 (Complete Trio — Save $15.00)**:
     - Method: Automatic discount
     - Discount value: Fixed amount `$15.00 USD`
     - Minimum purchase requirement: Minimum quantity of items = `3`
     - Applies to: `Maison Lumiere 360° Sculpting Massage Tool`
3. Alternatively, create a Shopify Function / Script if you want repeating trio tiers (`4+` items).

## 4. Configure International Shipping Markets
1. Go to **Shopify Admin → Settings → Markets** and activate:
   - **United States (USA)**
   - **Australia (AUS)**
   - **United Arab Emirates (UAE)**
   - **United Kingdom (UK)**
2. Go to **Settings → Shipping and delivery** and configure your supplier-verified shipping rates and transit estimates for each zone.

## 5. Create Dedicated Pages & Customer Accounts
1. Go to **Online Store → Pages**:
   - Create `Shipping & Returns` (handle: `shipping-returns`, template: `page.shipping-returns`).
   - Create `About Us` (handle: `about-us`, template: `page.about`).
2. Go to **Settings → Customer accounts** and enable Customer Accounts so the footer **Sign In** link connects to `/account/login`.

## 6. Connect Live Shopify Storefront API to This Web App (Optional Headless Mode)
Add your Shopify credentials to `.env`:
```env
VITE_SHOPIFY_STORE_DOMAIN="your-store.myshopify.com"
VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN="your-storefront-public-token"
VITE_SHOPIFY_PRODUCT_HANDLE="maison-lumiere-360-sculpting-massage-tool"
```
When set, **Add to Cart**, **Buy Now**, **Product Search**, and **Customer Sign In** execute live Shopify Storefront GraphQL queries and redirect checkout directly to Shopify's secure `checkoutUrl`.
