# Features (100)

Built and ticked in order. Status: `next build` and `tsc` pass. Not yet checked in a real browser (none was available while building), so give each a quick look after deploying.


## Navigation and layout

- [x] 1. Sticky header on desktop and tablet (phone unchanged)
- [x] 2. Mega menu for Shop with live categories and quick links
- [x] 3. Breadcrumb component with BreadcrumbList structured data
- [x] 4. Back-to-top button
- [x] 5. Mobile bottom navigation (built, OFF by default so the phone layout is untouched: features.mobileBottomNav)
- [x] 6. Skeleton loaders for route loading and the catalogue
- [x] 7. Smooth page transitions (fade-in on every shop page)
- [x] 8. Skip-to-content link
- [x] 9. Rotating, dismissible announcement bar
- [x] 10. Account dropdown (sign in, orders, wishlist, help, sign out)
- [x] 11. Cart count pop animation when an item is added
- [x] 12. Wishlist counter badge in the header
- [x] 13. Rebuilt footer: trust row, alerts card, payment icons, directions link
- [x] 14. Shared design tokens: spacing, type, radius, motion, status colours
- [x] 15. Dark mode by default, remembered, applied before first paint (no white flash)

## Product experience

- [x] 16. One shared ProductCard used in catalogue, carousel, deals, wishlist and related
- [x] 17. Quick view modal (native dialog, focus returns on close)
- [x] 18. Product image zoom (hover on desktop, click for full size)
- [x] 19. Product badges: Sale percentage, Low stock, Pre-order, New
- [x] 20. Coloured stock status pill with the same logic everywhere
- [x] 21. Compare up to 3 products with a floating bar and comparison table
- [x] 22. Wishlist with heart button (saved on the device)
- [x] 23. Wishlist page at /shop/wishlist
- [x] 24. Recently viewed strip (home and product page)
- [x] 25. Related products on the product page
- [x] 26. Grid and list layout toggle in the catalogue
- [x] 27. Active filter chips that can be removed one by one
- [x] 28. Category chips with an active state and All option
- [x] 29. Zebra-striped technical specification table
- [x] 30. Savings amount and percentage on discounted cards
- [x] 31. Share product button (Web Share, falls back to copy link)
- [x] 32. Click-to-copy SKU
- [x] 33. Desktop sticky buy bar on the product page
- [x] 34. Product trust list (pickup, stock status, free help)
- [x] 35. Quick add-to-cart on cards with a toast that links to the cart
- [x] 36. Lazy-loaded images with priority loading for the first cards
- [x] 37. Whole-card click target (stretched link) with separate tool buttons
- [x] 38. Unavailable items show a disabled Out of stock button instead of Add to cart

## Search

- [x] 39. Redesigned desktop search bar with icon, focus ring and submit button
- [x] 40. Live suggestions with matched text highlighted
- [x] 41. Recent searches (saved on the device, clearable)
- [x] 42. Press / or Ctrl/Cmd+K to focus search
- [x] 43. Clear button with dissolve animation and loading spinner
- [x] 44. Popular search chips
- [x] 45. Keyboard navigation of suggestions (arrows, Enter, Escape)
- [x] 46. No-result panel with Ask on WhatsApp

## Conversion

- [x] 47. Floating WhatsApp button (desktop only)
- [x] 48. Floating Call button (desktop only)
- [x] 49. Click-to-copy phone number (footer and visit card)
- [x] 50. Visit the shop card with Google Maps directions link (link, not an embedded map)
- [x] 51. Opening hours with live open or closed badge (24/7 until real hours are set)
- [x] 52. Bulk order inquiry page and form (sends via WhatsApp or email)
- [x] 53. BDT price formatting, with Bangla digits in Bangla mode
- [x] 54. Payment method badges (Cash on delivery, plus bKash and Nagad when enabled)
- [x] 55. Deal countdown timer (appears only when features.dealEndsAt is set)
- [x] 56. Offer and restock alerts via WhatsApp
- [x] 57. Trust strip on the home page
- [x] 58. Assurance cards: check before accepting, shipping and returns, bulk orders
- [x] 59. Quick contact line in the announcement bar
- [x] 60. Single config constant for every product and shop link

## Trust

- [x] 61. FAQ accordion page at /shop/faq
- [x] 62. FAQ teaser on the home page
- [x] 63. FAQPage structured data
- [x] 64. Customer reviews section (existing) with animated statistics
- [x] 65. Brands in the catalogue chips (from real product data)
- [x] 66. Catalogue statistics counters (real product, category and stock counts)
- [x] 67. Social link to Facebook kept in footer and contact details

## Engagement and motion

- [x] 68. Toast notification system
- [x] 69. Toast actions (View cart, Wishlist)
- [x] 70. Animated number counters on scroll
- [x] 71. Scroll-reveal animations
- [x] 72. Like button heart pop animation
- [x] 73. Self-drawing checkbox tick (bulk order form)
- [x] 74. Error shake on invalid form fields
- [x] 75. Dropdown menu morph animation (account, mega menu, search panel)
- [x] 76. Shimmer on Sale badges and skeletons
- [x] 77. Learn-more arrow slide on text links

## Language and accessibility

- [x] 78. English and Bangla toggle for navigation, search, cards, deals, footer and dialogs
- [x] 79. Language choice remembered, html lang attribute updated
- [x] 80. Bangla numerals for prices and counters
- [x] 81. Keyboard-operable menus and dialogs (Escape closes, native dialog focus handling)
- [x] 82. ARIA labels, roles and live regions on every new component
- [x] 83. Tokenised focus rings
- [x] 84. Reduced-motion support for every new animation
- [x] 85. Descriptive alt text and labels (zoom, quick view, compare)
- [x] 86. Focus returns to the trigger after quick view closes
- [x] 87. Visible keyboard shortcut hint in the search bar
- [x] 88. WCAG AA contrast checked for the dark accent

## Performance, SEO and polish

- [x] 89. Open Graph and Twitter defaults, keywords, applicationName for the shop
- [x] 90. Theme colour and colour-scheme viewport settings
- [x] 91. sitemap.xml updated (new pages, one origin constant)
- [x] 92. robots.txt updated
- [x] 93. Product structured data (Product and Offer)
- [x] 94. LocalBusiness (Store) structured data
- [x] 95. PWA manifest: dark colours, shortcuts, start at /shop
- [x] 96. Custom 404 page with helpful actions
- [x] 97. Custom scrollbar
- [x] 98. Brand selection colour
- [x] 99. Press micro-interactions on buttons and tool icons
- [x] 100. Print-friendly styles
