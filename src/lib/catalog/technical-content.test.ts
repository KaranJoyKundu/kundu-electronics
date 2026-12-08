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
  assert.match(led.checks.join(" "), /current-limiting resistor/i);

  const capacitor = getTechnicalContent({ sku: "P106", name: "470µF 25V Electrolytic Capacitor", categorySlug: "capacitors", description: undefined });
  assert.match(capacitor.overview, /stores electrical charge/i);
  assert.deepEqual(capacitor.specifications.map((item) => item.label), ["Capacitance", "Listed voltage"]);
});
