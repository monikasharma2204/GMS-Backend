const consignmentMovementService = require('../services/consignmentMovementService');

exports.getConsignmentMovementList = async (req, reply) => {
  try {
    const { invoice_no } = req.params;
    const movements = await consignmentMovementService.getConsignmentMovementList(invoice_no);
    reply.code(200).send(movements);
  } catch (err) {
    reply.code(500).send({ error: err.message });
  }
};

exports.getConsignmentMovementByInvoiceNo = async (req, reply) => {
  try {
    const { invoice_no } = req.params;
    const movements = await consignmentMovementService.getConsignmentMovementByInvoiceNo(invoice_no);
    reply.code(200).send(movements);
  } catch (err) {
    reply.code(500).send({ error: err.message });
  }
};