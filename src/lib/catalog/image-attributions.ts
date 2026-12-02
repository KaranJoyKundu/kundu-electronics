export interface ProductImageAttribution {
  name: string;
  author: string;
  license: string;
  source: string;
  licenseUrl?: string;
}

const ATTRIBUTIONS: Record<string, ProductImageAttribution> = {
  P018: { name: "NEMA 17 Stepper Motor", author: "oomlout", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Nema_17_Stepper_Motor.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/" },
  P021: { name: "Arduino Nano", author: "Nevit Dilmen", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Arduino_Nano_v3_20140410.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/" },
  P024: { name: "ESP32-CAM", author: "Nowforever", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:ESP32-CAM.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  P028: { name: "NodeMCU DevKit", author: "Vowstar", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:NodeMCU_DEVKIT_1.0.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  P044: { name: "DS3231 RTC module", author: "Suyash Dwivedi", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:DS3231_based_RTC_module.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  P067: { name: "Single-channel relay module", author: "Suyash Dwivedi", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:SRD-05VDC-SL-C_5V_one-channel_relay_module.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  P072: { name: "LM2596 buck converter", author: "Matthew Berardi", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:LM2596_buck_converter_module,_MP1584_buck_converter_module,_and_SDB628_boost_converter_module.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  P074: { name: "MP1584 buck converter", author: "Matthew Berardi", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:LM2596_buck_converter_module,_MP1584_buck_converter_module,_and_SDB628_boost_converter_module.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  P075: { name: "XL4015 CC-CV buck converter", author: "Retired electrician", license: "Permission confirmed by Kundu Electronics; see source page", source: "https://commons.wikimedia.org/wiki/File:XL4015-based_CC-CV_buck_converter_modules_01.jpg" },
  P091: { name: "1 kΩ resistor", author: "Nevit Dilmen", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:1K_Resistor_1480815.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/" },
  P092: { name: "10 kΩ axial resistor", author: "oomlout", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:10_kiloohms_5%25_axial_resistor.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/" },
  P100: { name: "220 Ω axial resistor", author: "oomlout", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:220_ohms_5%25_axial_resistor.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/" },
  P110: { name: "SN7400 NAND gate IC", author: "Mister rf", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:SN7400N_2.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  P119: { name: "7447 display driver IC", author: "Mister rf", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:HFO_7447_6M.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  P120: { name: "SN7490 decade counter IC", author: "Raimond Spekking", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Texas_Instruments_SN7490AN-2466.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  P124: { name: "SN7493 binary counter IC", author: "Mister rf", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:SN7493N.jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  P141: { name: "5 mm red LED", author: "oomlout", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:5_mm_Red_LED_(on).jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/" },
  P142: { name: "5 mm tinted white LED", author: "oomlout", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:5_mm_Tinted_White_LED_(on).jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/" },
  P146: { name: "5 mm green LED", author: "oomlout", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:5_mm_Green_LED_(on).jpg", licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/" },
};

export function getProductImageAttribution(sku: string): ProductImageAttribution | null {
  return ATTRIBUTIONS[sku] ?? null;
}
