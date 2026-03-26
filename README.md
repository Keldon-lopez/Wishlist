# GameWishlist

Cross-platform (iOS, Android, Web) video game wishlist app built with React Native, Expo, and Supabase.

## Tech Stack

- **Framework**: React Native + Expo SDK 55 with Expo Router (file-based navigation)
- **Web**: react-native-web via Expo's built-in web target
- **State**: Zustand
- **Backend/Auth**: Supabase (Auth, Postgres, Realtime)
- **Styling**: NativeWind (Tailwind CSS for React Native)
- **Language**: TypeScript

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example env file and fill in your Supabase credentials:

```bash
cp .env.example .env
```

Required variables:

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |
| `EXPO_PUBLIC_ITAD_API_KEY` | IsThereAnyDeal API key (optional, for price history) |

### 3. Set up the database

Run the migration in your Supabase project's SQL editor:

```
supabase/migrations/00001_initial_schema.sql
```

Or if using the Supabase CLI:

```bash
supabase db push
```

### 4. Configure OAuth (optional)

In your Supabase dashboard under Authentication > Providers, enable Google and/or Discord with your OAuth credentials.

### 5. Run the app

```bash
# Web
npm run web

# iOS (macOS only)
npm run ios

# Android
npm run android
```

## Project Structure

```
app/                    Expo Router screens & layouts
  (auth)/               Login, Signup screens
  (tabs)/               Bottom tab screens (Search, Wishlists, Notifications, Profile)
  wishlist/             Wishlist detail & sharing screens
  game-detail.tsx       Game detail modal
components/             Reusable UI components
  GameCard.tsx           Game display card
  WishlistCard.tsx       Wishlist list item
  SearchBar.tsx          Search input
  PriceDisplay.tsx       Price formatting
  StoreBadge.tsx         Steam/Epic badge
  SkeletonLoader.tsx     Loading skeletons
  EmptyState.tsx         Empty state with CTA
  Button.tsx             Styled button
  Input.tsx              Styled text input
  SortPicker.tsx         Sort option pills
lib/
  supabase.ts           Supabase client (SecureStore on native, localStorage on web)
  types.ts              TypeScript type definitions
  api/                  API helpers
    steam.ts             Steam StoreFront API
    epic.ts              Epic Games GraphQL catalog API
    search.ts            Unified search (Steam + Epic combined)
    prices.ts            IsThereAnyDeal price history API
  stores/               Zustand state stores
    authStore.ts          Authentication state
    wishlistStore.ts      Wishlists, games, members, realtime
    gameStore.ts          Search & game detail state
    notificationStore.ts  Price alerts
    themeStore.ts         Dark/light mode (persisted)
hooks/
  usePushNotifications.ts  Expo push notification registration
constants/
  config.ts             API URLs and env vars
  theme.ts              Color tokens and theme definitions
supabase/
  migrations/           Database schema with RLS policies
  functions/            Edge Functions (price refresh cron, push notifications)
  seed.sql              Sample game data for development
```

## Features

- **Game Search**: Query Steam and Epic Games Store simultaneously, unified results
- **Wishlists**: Create multiple named wishlists, add/remove games
- **Price Tracking**: View current prices, historical lows (via IsThereAnyDeal), set price alerts
- **Sharing**: Invite users to collaborate on wishlists in real-time (Supabase Realtime)
- **Notifications**: Push notifications when games drop below your price threshold
- **Auth**: Email/password + Google/Discord OAuth
- **Theming**: Dark mode by default with light mode toggle, persisted across sessions
- **Responsive**: Single-column on mobile, multi-column grid on web

## Edge Functions

Deploy the Supabase Edge Functions for automated price tracking:

```bash
supabase functions deploy refresh-prices
supabase functions deploy send-notifications
```

Schedule `refresh-prices` to run daily via the Supabase dashboard (Cron).
