import assert from "node:assert/strict";
import test from "node:test";
import { getTechnicalContent } from "./technical-content.ts";

test("known product profile includes technical overview, features and source documentation", () => {
  const content = getTechnicalContent({ sku: "P036", name: "HC-SR04 Ultrasonic Distance Sensor Module", categorySlug: "sensors-modules", description: undefined });
  assert.match(content.overview, /ultrasonic ranging/i);
  assert.ok(content.features.length >= 3);
  assert.match(content.compatibility.join(" "), /5 V/i);
  assert.equal(content.documentation?.url, "https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf");
});

test("name-derived passive-component values are shown without inventing tolerance or power", () => {
  const content = getTechnicalContent({ sku: "P091", name: "1kΩ Resistor Box 5000pcs", categorySlug: "resistors", description: undefined });
  assert.deepEqual(content.specifications.map((item) => item.label), ["Resistance", "Listed quantity/format"]);
  assert.match(content.specifications[0].value, /1kΩ/);
  assert.match(content.specifications[1].value, /5000/);
});

test("every catalogue category has a useful category-specific fallback", () => {
  const categories = ["robotics-parts-mechanical","sensors-modules","motor-drivers-controllers","power-management-converters","microcontrollers-development-boards","communication-modules","displays","logic-ics-regulators","transistors","resistors","capacitors","batteries-power-sources","passive-components-misc","vero-boards-prototyping-boards","wires-connectors","tools-accessories","audio-media","project-kits"];
  for (const categorySlug of categories) {
    const content = getTechnicalContent({ sku: "TEST", name: "Test component", categorySlug, description: undefined });
    assert.ok(content.overview.length > 40);
    assert.ok(content.features.length >= 2);
    assert.ok(content.applications.length >= 2);
    assert.ok(content.compatibility.length >= 2);
  }
});

test("common product types receive specific guidance beyond the category fallback", () => {
  const motor = getTechnicalContent({ sku: "P006", name: "N20 Gear Motor 6V 300 RPM", categorySlug: "robotics-parts-mechanical", description: undefined });
  assert.match(motor.overview, /reduction gearbox/i);
  assert.match(motor.features.join(" "), /brushed DC motor/i);
  assert.match(motor.specifications.map((item) => item.value).join(" "), /300 RPM/);

  const led = getTechnicalContent({ sku: "P141", name: "5mm LED — Red", categorySlug: "passive-components-misc", description: undefined });
  assert.match(led.overview, /emits light/i);
  assert.match(led.compatibility.join(" "), /current-limiting resistor/i);

  const capacitor = getTechnicalContent({ sku: "P106", name: "470µF 25V Electrolytic Capacitor", categorySlug: "capacitors", description: undefined });
  assert.match(capacitor.overview, /stores electrical charge/i);
  assert.deepEqual(capacitor.specifications.map((item) => item.label), ["Capacitance", "Listed voltage"]);
});

test("sensor and accessory names receive model-aware usage and safety guidance", () => {
  const gas = getTechnicalContent({ sku: "P043", name: "MQ-2 Gas Sensor", categorySlug: "sensors-modules", description: undefined });
  assert.match(gas.overview, /metal-oxide gas-sensor/i);
  assert.match(gas.compatibility.join(" "), /life-safety/i);

  const fingerprint = getTechnicalContent({ sku: "P059", name: "Fingerprint Sensor (R305 / GT521F32)", categorySlug: "sensors-modules", description: undefined });
  assert.match(fingerprint.compatibility.join(" "), /R305 and GT521F32/i);
});

test("listing parser keeps ranges and physical formats intact", () => {
  const content = getTechnicalContent({ sku: "PTEST", name: "DC Converter 7–12V 2A 20x30mm", categorySlug: "power-management-converters", description: undefined });
  assert.ok(content.specifications.some((item) => item.label === "Listed voltage" && item.value === "7–12 V"));
  assert.ok(content.specifications.some((item) => item.label === "Listed current" && item.value === "2 A"));
  assert.ok(content.specifications.some((item) => item.label === "Listed dimensions" && item.value === "20 × 30 mm"));
});

test("all project-kit families get project-specific guidance while preserving existing tier descriptions", () => {
  const lineFollower = getTechnicalContent({ sku: "LFR-T1", name: "LFR Line Follower Robot — Tier 1: Entry / Participation Build", categorySlug: "project-kits", description: "Entry-level complete line follower robot kit. COMPLETE BILL OF MATERIALS 1 × Arduino Nano; ESTIMATED PACKAGE COST: ৳4,999" });
  assert.match(lineFollower.overview, /Entry-level complete line follower robot kit/);
  assert.doesNotMatch(lineFollower.overview, /BILL OF MATERIALS|4,999/);
  assert.match(lineFollower.applications.join(" "), /line-following robotics/i);

  const rc = getTechnicalContent({ sku: "RC-T2", name: "RC Speed Battle — Tier 2: The Striker", categorySlug: "project-kits", description: undefined });
  assert.match(rc.overview, /remote-controlled mobile robotics/i);

  const soccer = getTechnicalContent({ sku: "SB-T3", name: "Soccer Bot — Tier 3: Optimized Juggernaut", categorySlug: "project-kits", description: undefined });
  assert.match(soccer.applications.join(" "), /robot-soccer/i);
});

test("verified development-board and sensor specifications are rendered in tables", () => {
  const uno = getTechnicalContent({ sku: "P019", name: "Arduino Uno SMD", categorySlug: "microcontrollers-development-boards", description: undefined });
  assert.ok(uno.specifications.some((item) => item.label === "Microcontroller" && item.value.includes("ATmega328P")));
  assert.ok(uno.specifications.some((item) => item.label === "Clock speed" && item.value === "16 MHz"));

  const ultrasonic = getTechnicalContent({ sku: "P036", name: "HC-SR04 Ultrasonic Distance Sensor Module", categorySlug: "sensors-modules", description: undefined });
  assert.ok(ultrasonic.specifications.some((item) => item.label === "Typical measuring range" && item.value === "2–400 cm"));
});
