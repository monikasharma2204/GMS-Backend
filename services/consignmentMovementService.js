const Memoin = require('../models/memoIn/memoIn');
const MemoOut = require('../models/memoOut/memoOut');
const Sale = require('../models/sale/sale');
const MemoReturn = require('../models/memoReturn/memoReturn');

exports.getConsignmentMovementList = async () => {

  const memoinDocs = await Memoin.find({}).lean();
  const invoiceNos = memoinDocs.map(doc => doc.invoice_no);

  // IN: MemoIn
  const inMap = {};
  memoinDocs.forEach(doc => {
    const invoice_no = doc.invoice_no;
    const firstItem = (doc.items || [])[0];
    inMap[invoice_no] = { 
      in_pcs: 0, 
      in_weight: 0,
      doc_date: doc.doc_date,
      lot_no: firstItem?.lot_no || '',
      stone: firstItem?.stone || '',
      shape: firstItem?.shape || '',
      size: firstItem?.size || '',
      color: firstItem?.color || '',
      cutting: firstItem?.cutting || '',
      quality: firstItem?.quality || '',
      clarity: firstItem?.clarity || '',
      items: doc.items || []
    };
    (doc.items || []).forEach(item => {
      inMap[invoice_no].in_pcs += item.pcs || 0;
      inMap[invoice_no].in_weight += parseFloat(item.weight) || 0;
    });
  });

  // OUT: MemoOut, Sale, MemoReturn (type Cons.)
  const memoouts = await MemoOut.find({ "items.ref_no": { $in: invoiceNos } }).lean();
  const sales = await Sale.find({ "items.ref_no": { $in: invoiceNos } }).lean();
  const memoreturns = await MemoReturn.find({ "items.ref_no": { $in: invoiceNos } }).lean();

  const outMap = {};
  invoiceNos.forEach(invoice_no => {
    outMap[invoice_no] = { out_pcs: 0, out_weight: 0 };
  });

  memoouts.forEach(doc => {
    (doc.items || [])
      .filter(item => item.type === 'Cons.' && invoiceNos.includes(item.ref_no))
      .forEach(item => {
        outMap[item.ref_no].out_pcs += item.pcs || 0;
        outMap[item.ref_no].out_weight += parseFloat(item.weight) || 0;
      });
  });

  sales.forEach(doc => {
    (doc.items || [])
      .filter(item => item.type === 'Cons.' && invoiceNos.includes(item.ref_no))
      .forEach(item => {
        outMap[item.ref_no].out_pcs += item.pcs || 0;
        outMap[item.ref_no].out_weight += parseFloat(item.weight) || 0;
      });
  });

  memoreturns.forEach(doc => {
    (doc.items || [])
      .filter(item => invoiceNos.includes(item.ref_no))
      .forEach(item => {
        outMap[item.ref_no].out_pcs += item.pcs || 0;
        outMap[item.ref_no].out_weight += parseFloat(item.weight) || 0;
      });
  });

  const result = invoiceNos.map(invoice_no => ({
    invoice_no,
    doc_date: inMap[invoice_no]?.doc_date || null,
    lot_no: inMap[invoice_no]?.lot_no || '',
    stone: inMap[invoice_no]?.stone || '',
    shape: inMap[invoice_no]?.shape || '',
    size: inMap[invoice_no]?.size || '',
    color: inMap[invoice_no]?.color || '',
    cutting: inMap[invoice_no]?.cutting || '',
    quality: inMap[invoice_no]?.quality || '',
    clarity: inMap[invoice_no]?.clarity || '',
    in_pcs: inMap[invoice_no]?.in_pcs || 0,
    in_weight: inMap[invoice_no]?.in_weight || 0,
    out_pcs: outMap[invoice_no]?.out_pcs || 0,
    out_weight: outMap[invoice_no]?.out_weight || 0,
    balance_pcs: (inMap[invoice_no]?.in_pcs || 0) - (outMap[invoice_no]?.out_pcs || 0),
    balance_weight: (inMap[invoice_no]?.in_weight || 0) - (outMap[invoice_no]?.out_weight || 0)
  }));


  result.sort((a, b) => a.invoice_no.localeCompare(b.invoice_no));

  return result;
};

exports.getConsignmentMovementByInvoiceNo = async (invoiceNo) => {
    
  const memoin = await Memoin.findOne({ invoice_no: invoiceNo }).lean();
  if (!memoin) return { movements: [], stock_cost_amount_total: 0 };

  function toNumber(val) {
    if (val == null) return 0;
    if (typeof val === "object" && val.$numberDecimal) return parseFloat(val.$numberDecimal);
    if (typeof val === "object" && val.toString) return parseFloat(val.toString());
    return Number(val) || 0;
  }
  function toFixed2(num) { return Number((num || 0).toFixed(2)); }
  function toFixed3(num) { return Number((num || 0).toFixed(3)); }

  let movements = [];

  (memoin.items || []).forEach(item => {
    const in_pcs = toNumber(item.pcs);
    const in_weight = toNumber(item.weight);
    const in_price = toNumber(item.price);
    const in_amount = toFixed2(in_price * in_pcs);
    movements.push({
      type: "IN",
      doc_date: memoin.doc_date,
      ref: memoin.invoice_no,
      account: memoin.account,
      in_pcs,
      in_weight,
      in_price,
      in_amount,
      out_pcs: 0,
      out_weight: 0,
      out_price: 0,
      out_amount: 0,
      cost_of_sale: 0,
      balance_pcs: 0,
      balance_weight: 0,
      stock_cost_amount: 0,
      stock_cost_price: 0,
    });
  });

  const memoouts = await MemoOut.find({ "items.ref_no": invoiceNo }).lean();
  memoouts.forEach(doc => {
    (doc.items || [])
      .filter(item => item.type === "Cons." && item.ref_no === invoiceNo)
      .forEach(item => {
        const out_pcs = toNumber(item.pcs);
        const out_weight = toNumber(item.weight);
        const out_price = toNumber(item.price);
        const out_amount = toFixed2(out_price * out_pcs);
        movements.push({
          type: "OUT",
          doc_date: doc.doc_date,
          ref: doc.invoice_no,
          account: doc.account,
          in_pcs: 0,
          in_weight: 0,
          in_price: 0,
          in_amount: 0,
          out_pcs,
          out_weight,
          out_price,
          out_amount,
          cost_of_sale: 0,
          balance_pcs: 0,
          balance_weight: 0,
          stock_cost_amount: 0,
          stock_cost_price: 0,
        });
      });
  });

  const sales = await Sale.find({ "items.ref_no": invoiceNo }).lean();
  sales.forEach(doc => {
    (doc.items || [])
      .filter(item => item.type === "Cons." && item.ref_no === invoiceNo)
      .forEach(item => {
        const out_pcs = toNumber(item.pcs);
        const out_weight = toNumber(item.weight);
        const out_price = toNumber(item.price);
        const out_amount = toFixed2(out_price * out_pcs);
        movements.push({
          type: "OUT",
          doc_date: doc.doc_date,
          ref: doc.invoice_no,
          account: doc.account,
          in_pcs: 0,
          in_weight: 0,
          in_price: 0,
          in_amount: 0,
          out_pcs,
          out_weight,
          out_price,
          out_amount,
          cost_of_sale: 0,
          balance_pcs: 0,
          balance_weight: 0,
          stock_cost_amount: 0,
          stock_cost_price: 0,
        });
      });
  });

  const memoreturns = await MemoReturn.find({ "items.ref_no": invoiceNo }).lean();
  memoreturns.forEach(doc => {
    (doc.items || [])
      .filter(item => item.ref_no === invoiceNo)
      .forEach(item => {
        const out_pcs = toNumber(item.pcs);
        const out_weight = toNumber(item.weight);
        const out_price = toNumber(item.price);
        const out_amount = toFixed2(out_price * out_pcs);
        movements.push({
          type: "OUT",
          doc_date: doc.doc_date,
          ref: doc.invoice_no,
          account: doc.account,
          in_pcs: 0,
          in_weight: 0,
          in_price: 0,
          in_amount: 0,
          out_pcs,
          out_weight,
          out_price,
          out_amount,
          cost_of_sale: 0,
          balance_pcs: 0,
          balance_weight: 0,
          stock_cost_amount: 0,
          stock_cost_price: 0,
        });
      });
  });

  movements.sort((a, b) => {
    const da = new Date(a.doc_date);
    const db = new Date(b.doc_date);
    if (da - db === 0) {
      return a.type === "IN" ? -1 : 1;
    }
    return da - db;
  });

  let inv_qty = 0;
  let inv_cost = 0;
  let inv_weight = 0;

  movements.forEach(row => {
    if (row.type === "IN") {
      row.in_amount = toFixed2(row.in_price * row.in_pcs);
      inv_cost += row.in_amount;
      inv_qty += row.in_pcs;
      inv_weight += row.in_weight;
    } else if (row.type === "OUT") {

    row.cost_of_sale = toFixed2(row.out_amount);
    inv_cost -= row.cost_of_sale;
    inv_qty -= row.out_pcs;
    inv_weight -= row.out_weight;
    }
    row.balance_pcs = inv_qty;
    row.balance_weight = toFixed3(inv_weight);
    row.stock_cost_amount = toFixed2(inv_cost);
    row.stock_cost_price = inv_qty > 0 ? toFixed2(inv_cost / inv_qty) : 0;
  });

    const stock_cost_amount_total =
    movements.length > 0
        ? toFixed2(movements[movements.length - 1].stock_cost_amount)
        : 0;

  return {
    movements,
    stock_cost_amount_total
  };
};