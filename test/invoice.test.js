'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function line(name, sku, hsn, price, qty, gstRate) {
  return { name, sku, hsn, price, qty, gstRate };
}

function order(id, items, coupon) {
  return { id, items, coupon: coupon || '' };
}

function assertCurrentInvoice(orderData, expected) {
  // Evaluate checkout on the same lines/coupon to characterize both paths.
  pricing.computeTotals(orderData.items, orderData.coupon);
  assert.deepStrictEqual(invoice.computeInvoiceFigures(orderData), expected);
}

test('CURRENT BEHAVIOUR: #1001-style 5% and 12% lines without a coupon', function () {
  const sample = order(1001, [
    line('Unpolished Toor Dal 1kg', 'GRN-002', '0713', 165, 2, 5),
    line('A2 Gir Cow Ghee 500ml', 'DRY-001', '0405', 140, 2, 12)
  ]);

  assertCurrentInvoice(sample, {
    subtotal: 610,
    discount: 0,
    taxable: 610,
    tax: 50.1,
    cgst: 25.05,
    sgst: 25.05,
    total: 660.1,
    rows: [
      { name: 'Unpolished Toor Dal 1kg', sku: 'GRN-002', hsn: '0713', qty: 2, price: 165, gstPercent: 5, line: 330, discount: 0, taxable: 330, lineTax: 16.5, net: 346.5 },
      { name: 'A2 Gir Cow Ghee 500ml', sku: 'DRY-001', hsn: '0405', qty: 2, price: 140, gstPercent: 12, line: 280, discount: 0, taxable: 280, lineTax: 33.6, net: 313.6 }
    ]
  });
});

test('CURRENT BEHAVIOUR: #1002-style SAVE10 applies discount before GST', function () {
  const sample = order(1002, [
    line('Indrayani Basmati Rice 5kg', 'GRN-001', '1006', 640, 1, 5),
    line('Cold-Pressed Sunflower Oil 1L', 'OIL-001', '1512', 190, 2, 5)
  ], 'SAVE10');

  assertCurrentInvoice(sample, {
    subtotal: 1020,
    discount: 102,
    taxable: 918,
    tax: 45.9,
    cgst: 22.95,
    sgst: 22.95,
    total: 963.9,
    rows: [
      { name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, discount: 64, taxable: 576, lineTax: 28.8, net: 604.8 },
      { name: 'Cold-Pressed Sunflower Oil 1L', sku: 'OIL-001', hsn: '1512', qty: 2, price: 190, gstPercent: 5, line: 380, discount: 38, taxable: 342, lineTax: 17.1, net: 359.1 }
    ]
  });
});

test('CURRENT BEHAVIOUR: #1004-style SAVE10 applies the ₹150 cap before tax', function () {
  const sample = order(1004, [
    line('Cold-Pressed Groundnut Oil 5L', 'OIL-002', '1508', 1120, 2, 5)
  ], 'SAVE10');

  assertCurrentInvoice(sample, {
    subtotal: 2240,
    discount: 150,
    taxable: 2090,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    rows: [
      { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, discount: 150, taxable: 2090, lineTax: 104.5, net: 2194.5 }
    ]
  });
});

test('CURRENT BEHAVIOUR: #1008-style all-18% lines without a coupon', function () {
  const sample = order(1008, [
    line('Assam CTC Masala Chai 250g', 'BEV-001', '0902', 140, 1, 18),
    line('Kokum Sherbet Concentrate 750ml', 'BEV-003', '2106', 180, 2, 18)
  ]);

  assertCurrentInvoice(sample, {
    subtotal: 500,
    discount: 0,
    taxable: 500,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590,
    rows: [
      { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', qty: 1, price: 140, gstPercent: 18, line: 140, discount: 0, taxable: 140, lineTax: 25.2, net: 165.2 },
      { name: 'Kokum Sherbet Concentrate 750ml', sku: 'BEV-003', hsn: '2106', qty: 2, price: 180, gstPercent: 18, line: 360, discount: 0, taxable: 360, lineTax: 64.8, net: 424.8 }
    ]
  });
});

test('INVOICE FIX: #1004 checkout HSN slab, capped discount, GST, and total match', function () {
  const sample = order(1004, [
    { id: 5, name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2 }
  ], 'SAVE10');
  const checkout = pricing.computeTotals(sample.items, sample.coupon);
  const figures = invoice.computeInvoiceFigures(sample);

  assert.strictEqual(figures.subtotal, checkout.subtotal);
  assert.strictEqual(figures.discount, 150);
  assert.strictEqual(figures.tax, checkout.tax);
  assert.strictEqual(figures.cgst, checkout.cgst);
  assert.strictEqual(figures.sgst, checkout.sgst);
  assert.strictEqual(figures.total, checkout.total);
  assert.deepStrictEqual(figures.rows, [{
    name: 'Cold-Pressed Groundnut Oil 5L',
    sku: 'OIL-002',
    hsn: '1508',
    qty: 2,
    price: 1120,
    gstPercent: 5,
    line: 2240,
    discount: 150,
    taxable: 2090,
    lineTax: 104.5,
    net: 2194.5
  }]);

  const printable = invoice.render(Object.assign({}, sample, { total: checkout.total }));
  assert.match(printable, /5%<\/td>/);
  assert.match(printable, /-₹150\.00/);
  assert.match(printable, /₹2090\.00/);
  assert.match(printable, /₹104\.50/);
  assert.match(printable, /<td>CGST<\/td><td class="r">₹52\.25/);
  assert.match(printable, /<td>SGST<\/td><td class="r">₹52\.25/);
});
