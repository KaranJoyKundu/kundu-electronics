# Technical product information rollout

## Scope and catalogue audit

- Audited the live published catalogue read-only on 8 December 2026.
- 208 published products across 18 categories.
- 199 individual component/accessory SKUs and 9 project-kit listings.
- Existing `product_specifications` table and public catalogue view were already present; no schema change is required.
- The live specification table was empty at audit time. This change does not write to production data or apply a migration; curated technical content is kept in source control and displayed by the product page.

## What the storefront now renders

Every published product detail page receives the same technical-information layout:

1. Overview
2. Technical specifications from curated model references, listing labels or existing verified specification rows
3. Key features
4. Typical applications
5. Compatibility and use notes
6. Manufacturer/technical documentation link where a product-family reference is available

The content helper includes 38 SKU-specific technical profiles, including 37 structured specification tables for models with source-verifiable ratings for identifiable board, sensor, driver, display, communication and audio modules. The remaining products use 60 product-type-specific guides (for example motors, wheels, LEDs, passive components, battery accessories, connectors, gas sensors, workshop tools and mechanical mounts), with category-specific fallbacks for less identifiable listings. Specifications are also extracted directly from the product name (for example resistance, capacitance, labelled voltage, capacity, RPM, display size, wire gauge or listed quantity). Existing project-kit descriptions remain the authority for kit tiers and contents.

## Accuracy rules

- A value in the product name is presented as a listing label, not silently upgraded to a guaranteed manufacturer rating.
- No tolerance, resistor wattage, capacitor voltage, battery discharge capability, motor torque, package contents, exact pinout or module revision is inferred if it is not explicitly stated or tied to a reliable source.
- Clone/breakout board variants are called out where pinout, logic-level or power details can vary.
- The 43 A label on BTS7960-based modules is not presented as a guaranteed continuous board current.
- Battery series count and capacity are not treated as proof of charger compatibility.
- No supplier cost, margin, private stock note, price, stock quantity or checkout information is included in technical content.

## Primary technical references used by SKU profiles

- Arduino Uno Rev3 SMD: https://store.arduino.cc/products/arduino-uno-rev3-smd
- Arduino Nano: https://docs.arduino.cc/hardware/nano/
- Espressif ESP32 / ESP32-S3: https://docs.espressif.com/projects/esp-idf/en/stable/esp32/ and https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/
- STM32F103C8: https://www.st.com/resource/en/datasheet/stm32f103c8.pdf
- HC-SR04: https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf
- MPU-6050: https://invensense.tdk.com/products/motion-tracking/6-axis/mpu-6050/
- DS3231: https://www.analog.com/media/en/technical-documentation/data-sheets/DS3231.pdf
- QTR reflectance arrays: https://www.pololu.com/category/123/qtr-reflectance-sensors
- VL53L1X: https://www.st.com/resource/en/datasheet/vl53l1x.pdf
- BMP180: https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bmp180-ds000-09.pdf
- MFRC522: https://www.nxp.com/docs/en/data-sheet/MFRC522.pdf
- L298: https://www.st.com/resource/en/datasheet/l298.pdf
- TB6612FNG: https://toshiba.semicon-storage.com/info/docget.jsp?did=10660&prodName=TB6612FNG
- BTS7960: https://www.infineon.com/cms/en/product/power/motor-control-ics/automotive-motor-drivers/bts7960/
- PCA9685: https://www.nxp.com/docs/en/data-sheet/PCA9685.pdf
- LM2596: https://www.ti.com/lit/ds/symlink/lm2596.pdf
- XL4015: https://www.xlsemi.com/datasheet/XL4015%20datasheet.pdf
- MAX7219: https://www.analog.com/media/en/technical-documentation/data-sheets/MAX7219-MAX7221.pdf
- ILI9341 touch display reference: https://learn.adafruit.com/adafruit-2-8-tft-touch-shield-v2
- NEO-6: https://content.u-blox.com/sites/default/files/products/documents/NEO-6_DataSheet_%28GPS.G6-HW-09005%29.pdf
- SIM800: https://www.simcom.com/product/SIM800.html
- INMP441: https://invensense.tdk.com/products/digital/inmp441/
- PAM8403: https://www.diodes.com/part/view/PAM8403
- DFPlayer Mini: https://wiki.dfrobot.com/DFPlayer_Mini_SKU_DFR0299

## Implementation boundaries

- No database schema, authentication, checkout, payment, order, inventory or pricing changes.
- No homepage changes.
- No new dependencies.
- Existing product images and purchasing controls remain unchanged.
- The product specification table remains the supported future source for additional verified values; this PR does not populate the production database.

## Verification status

- Added automated tests for a known SKU profile, safe name-derived specifications, and all 18 category fallbacks.
- Typecheck, lint, full test suite and production build must be confirmed by CI after this branch is pushed.
- Visual desktop/mobile review remains part of preview QA; do not claim it passed until actually checked.
