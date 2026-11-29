var test = require('node:test');
var assert = require('node:assert').strict;
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

// In-memory fixtures only. HSN-only lines intentionally omit gstRate, as saved
// order lines do. The synthetic #1001 case uses the ticket's 5% and 12% mix.
var cases = [
  {
    name: 'CURRENT BEHAVIOUR: #1001 HSN-only lines invoice at their 5% and 12% slabs',
    order: {
      id: 1001,
      coupon: '',
      items: [
        { id: 2, name: 'Dal', price: 165, qty: 2, hsn: '0713' },
        { id: 6, name: 'Ghee', price: 450, qty: 1, hsn: '0405' }
      ]
    },
    billed: { subtotal: 780, discount: 0, tax: 70.5, cgst: 35.25, sgst: 35.25, total: 850.5 },
    figures: {
      subtotal: 780, discount: 0, tax: 70.5, cgst: 35.25, sgst: 35.25, total: 850.5,
      rows: [
        { name: 'Dal', sku: '-', hsn: '0713', qty: 2, price: 165, gstPercent: 5, line: 330, lineTax: 16.5 },
        { name: 'Ghee', sku: '-', hsn: '0405', qty: 1, price: 450, gstPercent: 12, line: 450, lineTax: 54 }
      ]
    }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1002 SAVE10 discounts the invoice before GST',
    order: {
      id: 1002,
      coupon: 'SAVE10',
      items: [
        { id: 1, name: 'Rice', price: 640, qty: 1, hsn: '1006' },
        { id: 4, name: 'Oil', price: 190, qty: 2, hsn: '1512' }
      ]
    },
    billed: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 },
    figures: {
      subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9,
      rows: [
        { name: 'Rice', sku: '-', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 28.8 },
        { name: 'Oil', sku: '-', hsn: '1512', qty: 2, price: 190, gstPercent: 5, line: 380, lineTax: 17.1 }
      ]
    }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1004 SAVE10 invoice respects the Rs150 cap',
    order: {
      id: 1004,
      coupon: 'SAVE10',
      items: [
        { id: 5, name: 'Groundnut oil', price: 1120, qty: 2, hsn: '1508' }
      ]
    },
    billed: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
    figures: {
      subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
      rows: [
        { name: 'Groundnut oil', sku: '-', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, lineTax: 104.5 }
      ]
    }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008 all-18% lines without a coupon match billing',
    order: {
      id: 1008,
      coupon: '',
      items: [
        { id: 8, name: 'Tea', price: 140, qty: 1, hsn: '0902' },
        { id: 12, name: 'Kokum', price: 180, qty: 2, hsn: '2106' }
      ]
    },
    billed: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    figures: {
      subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590,
      rows: [
        { name: 'Tea', sku: '-', hsn: '0902', qty: 1, price: 140, gstPercent: 18, line: 140, lineTax: 25.2 },
        { name: 'Kokum', sku: '-', hsn: '2106', qty: 2, price: 180, gstPercent: 18, line: 360, lineTax: 64.8 }
      ]
    }
  }
];

function billingFigures(totals) {
  return {
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    cgst: totals.cgst,
    sgst: totals.sgst,
    total: totals.total
  };
}

test('Invoice matches checkout totals and per-line GST for mixed HSN slabs and capped coupons', function () {
  cases.forEach(function (scenario) {
    var billed = pricing.computeTotals(scenario.order.items, scenario.order.coupon);
    var order = Object.assign({}, scenario.order, billingFigures(billed));
    var figures = invoice.computeInvoiceFigures(order);

    assert.deepStrictEqual(billingFigures(figures), billingFigures(billed), 'Order #' + order.id);
    assert.deepStrictEqual(figures.rows.map(function (row) {
      return { gstPercent: row.gstPercent, tax: row.lineTax, gross: row.line };
    }), billed.lines.map(function (line) {
      return { gstPercent: line.gstPercent, tax: line.tax, gross: line.gross };
    }), 'Line GST for order #' + order.id);

    var html = invoice.render(order);
    assert.ok(html.includes('₹' + billed.subtotal.toFixed(2)), 'Rendered subtotal');
    assert.ok(html.includes('₹' + billed.tax.toFixed(2)), 'Rendered GST');
    assert.ok(html.includes('₹' + billed.total.toFixed(2)), 'Rendered total');
    assert.ok(!html.includes('Accountant Reconciliation Notice'), 'No billing mismatch');
  });
});

cases.forEach(function (scenario) {
  test(scenario.name, function () {
    var order = scenario.order;
    var figures = invoice.computeInvoiceFigures(order);
    var billed = pricing.computeTotals(order.items, order.coupon);

    assert.deepStrictEqual(figures, scenario.figures);
    assert.deepStrictEqual(billingFigures(billed), scenario.billed);
  });
});

test('CURRENT BEHAVIOUR: explicit gstRate percentages match mixed-slab billing without a coupon', function () {
  var order = {
    id: 1001,
    coupon: '',
    items: [
      { id: 2, name: 'Dal', price: 165, qty: 2, hsn: '0713', gstRate: 5 },
      { id: 6, name: 'Ghee', price: 450, qty: 1, hsn: '0405', gstRate: 12 }
    ]
  };
  var figures = invoice.computeInvoiceFigures(order);
  var billed = pricing.computeTotals(order.items, order.coupon);

  assert.deepStrictEqual(figures, {
    subtotal: 780, discount: 0, tax: 70.5, cgst: 35.25, sgst: 35.25, total: 850.5,
    rows: [
      { name: 'Dal', sku: '-', hsn: '0713', qty: 2, price: 165, gstPercent: 5, line: 330, lineTax: 16.5 },
      { name: 'Ghee', sku: '-', hsn: '0405', qty: 1, price: 450, gstPercent: 12, line: 450, lineTax: 54 }
    ]
  });
  assert.deepStrictEqual(billingFigures(billed), {
    subtotal: 780, discount: 0, tax: 70.5, cgst: 35.25, sgst: 35.25, total: 850.5
  });
});
