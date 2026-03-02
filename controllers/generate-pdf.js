const fs = require("fs");
const path = require("path");
const Handlebars = require("handlebars");
const puppeteer = require("puppeteer");
const quotationService = require("../services/quotationService");
const companyProfileModel = require("../models/companyProfile/companyProfile");
const accountModel = require("../models/account/account");
const poService = require("../services/poService");
const puService = require("../services/puService");
const saleService = require("../services/saleService");

exports.generateQuotationPdf = async (req, reply) => {
  try {
    const { id } = req.params;

    const quotation = await quotationService.getQuotationById(id);
    if (!quotation) {
      return reply.code(404).send({ error: "Quotation not found" });
    }

    const companyProfile = await companyProfileModel.findOne();
    const account = await accountModel.findById(quotation.account);

    Handlebars.registerHelper("inc", function (value) {
      return parseInt(value) + 1;
    });

    const logoPath = path.join(__dirname, "../public/image/logo-cell.jpeg");
    const logoBase64 = fs.readFileSync(logoPath, "base64");
    const logoDataUrl = `data:image/jpeg;base64,${logoBase64}`;

    const templatePath = path.join(__dirname, "../templates/quotation.html");
    const html = fs.readFileSync(templatePath, "utf8");
    const template = Handlebars.compile(html);

    const htmlWithData = template({
      ...quotation.toObject(),
      companyProfile: companyProfile ? companyProfile.toObject() : {},
      accountInfo: account ? account.toObject() : {},
      logoBase64: logoDataUrl,
    });

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    await page.setContent(htmlWithData, { waitUntil: "networkidle0" });
    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      displayHeaderFooter: true,

      footerTemplate: `
    <div style="width: 100%; font-size: 9px; color: #706f6f; text-align: center;">
      Page <span class="pageNumber"></span> of <span class="totalPages"></span>
    </div>
  `,

      headerTemplate: `<div></div>`,
      margin: {
        top: "20px",
        bottom: "40px",
      },
    });
    await browser.close();

    reply
      .header("Content-Type", "application/pdf")
      .header(
        "Content-Disposition",
        `attachment; filename="quotation-${quotation.invoice_no}.pdf"`,
      )
      .send(pdfBuffer);
  } catch (error) {
    reply.code(500).send({ error: error.message });
  }
};

exports.generatePurchaseOrderPdf = async (req, reply) => {
  try {
    const { id } = req.params;

    const purchaseOrder = await poService.getPOById(id);
    if (!purchaseOrder) {
      return reply.code(404).send({ error: "Purchase Order not found" });
    }

    const companyProfile = await companyProfileModel.findOne();
    const account = await accountModel.findById(purchaseOrder.account);

    Handlebars.registerHelper("inc", function (value) {
      return parseInt(value) + 1;
    });

    const logoPath = path.join(__dirname, "../public/image/logo-cell.jpeg");
    const logoBase64 = fs.readFileSync(logoPath, "base64");
    const logoDataUrl = `data:image/jpeg;base64,${logoBase64}`;

    const templatePath = path.join(
      __dirname,
      "../templates/purchase-order.html",
    );

    const html = fs.readFileSync(templatePath, "utf8");
    const template = Handlebars.compile(html);

    const htmlWithData = template({
      ...purchaseOrder.toObject(),
      companyProfile: companyProfile ? companyProfile.toObject() : {},
      accountInfo: account ? account.toObject() : {},
      logoBase64: logoDataUrl,
    });

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    await page.setContent(htmlWithData, { waitUntil: "networkidle0" });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      displayHeaderFooter: true,

      footerTemplate: `
        <div style="width: 100%; font-size: 9px; color: #706f6f; text-align: center;">
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>
      `,

      headerTemplate: `<div></div>`,

      margin: {
        top: "20px",
        bottom: "40px",
      },
    });

    await browser.close();

    reply
      .header("Content-Type", "application/pdf")
      .header(
        "Content-Disposition",
        `attachment; filename="purchase-order-${purchaseOrder.invoice_no}.pdf"`,
      )
      .send(pdfBuffer);
  } catch (error) {
    reply.code(500).send({ error: error.message });
  }
};

exports.generatePurchasePdf = async (req, reply) => {
  try {
    const { id } = req.params;

    const purchase = await puService.getPUById(id);
    if (!purchase) {
      return reply.code(404).send({ error: "Purchase Order not found" });
    }

    const companyProfile = await companyProfileModel.findOne();
    const account = await accountModel.findById(purchase.account);

    Handlebars.registerHelper("inc", function (value) {
      return parseInt(value) + 1;
    });

    const logoPath = path.join(__dirname, "../public/image/logo-cell.jpeg");
    let logoDataUrl = "";

    if (fs.existsSync(logoPath)) {
      const logoBase64 = fs.readFileSync(logoPath, "base64");
      logoDataUrl = `data:image/jpeg;base64,${logoBase64}`;
    }

    const purchaseObj = purchase.toObject();
    const publicDir = path.join(__dirname, "../public");
    const uploadDir = path.join(__dirname, "../uploads");
    purchaseObj.items = purchaseObj.items.map((item) => {
      if (item.image) {
        try {
          const fileName = item.image.replace("/uploads/", "");
          const imagePath = path.join(uploadDir, fileName);

          const ext = path.extname(imagePath).replace(".", "") || "png";

          if (fs.existsSync(imagePath)) {
            const imageBase64 = fs.readFileSync(imagePath, "base64");
            item.imageBase64 = `data:image/${ext};base64,${imageBase64}`;

            console.log("IMAGE PATH:", imagePath);
            console.log("EXISTS:", fs.existsSync(imagePath));
          } else {
            console.log("IMAGE NOT FOUND:", imagePath);
            item.imageBase64 = null;
          }
        } catch (err) {
          console.error("IMAGE ERROR:", err);
          item.imageBase64 = null;
        }
      } else {
        item.imageBase64 = null;
      }

      return item;
    });

    const templatePath = path.join(__dirname, "../templates/purchase.html");
    const html = fs.readFileSync(templatePath, "utf8");
    const template = Handlebars.compile(html);

    const htmlWithData = template({
      ...purchaseObj,
      companyProfile: companyProfile ? companyProfile.toObject() : {},
      accountInfo: account ? account.toObject() : {},
      logoBase64: logoDataUrl,
    });

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    await page.setContent(htmlWithData, { waitUntil: "networkidle0" });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      displayHeaderFooter: true,

      footerTemplate: `
        <div style="width:100%; font-size:9px; color:#706f6f; text-align:center;">
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>
      `,
      headerTemplate: `<div></div>`,

      margin: {
        top: "20px",
        bottom: "40px",
        left: "10px",
        right: "10px",
      },
    });

    await browser.close();

    reply
      .header("Content-Type", "application/pdf")
      .header(
        "Content-Disposition",
        `attachment; filename="purchase-${purchase.invoice_no}.pdf"`,
      )
      .send(pdfBuffer);
  } catch (error) {
    console.error(error);
    reply.code(500).send({ error: error.message });
  }
};

exports.generateSalePdf = async (req, reply) => {
  try {
    const { id } = req.params;

    const sale = await saleService.getSaleById(id);
    if (!sale) {
      return reply.code(404).send({ error: "Sale not found" });
    }

    const companyProfile = await companyProfileModel.findOne();
    const account = await accountModel.findById(sale.account);

    Handlebars.registerHelper("inc", function (value) {
      return parseInt(value) + 1;
    });

    const logoPath = path.join(__dirname, "../public/image/logo-cell.jpeg");
    let logoDataUrl = "";

    if (fs.existsSync(logoPath)) {
      const logoBase64 = fs.readFileSync(logoPath, "base64");
      logoDataUrl = `data:image/jpeg;base64,${logoBase64}`;
    }

    const saleObj = sale.toObject();
    const publicDir = path.join(__dirname, "../public");
    const uploadDir = path.join(__dirname, "../uploads");
    saleObj.items = saleObj.items.map((item) => {
      if (item.image) {
        try {
          const fileName = item.image.replace("/uploads/", "");
          const imagePath = path.join(uploadDir, fileName);

          const ext = path.extname(imagePath).replace(".", "") || "png";

          if (fs.existsSync(imagePath)) {
            const imageBase64 = fs.readFileSync(imagePath, "base64");
            item.imageBase64 = `data:image/${ext};base64,${imageBase64}`;

            console.log("IMAGE PATH:", imagePath);
            console.log("EXISTS:", fs.existsSync(imagePath));
          } else {
            console.log("IMAGE NOT FOUND:", imagePath);
            item.imageBase64 = null;
          }
        } catch (err) {
          console.error("IMAGE ERROR:", err);
          item.imageBase64 = null;
        }
      } else {
        item.imageBase64 = null;
      }

      return item;
    });

    const templatePath = path.join(__dirname, "../templates/sale.html");
    const html = fs.readFileSync(templatePath, "utf8");
    const template = Handlebars.compile(html);

    const htmlWithData = template({
      ...saleObj,
      companyProfile: companyProfile ? companyProfile.toObject() : {},
      accountInfo: account ? account.toObject() : {},
      logoBase64: logoDataUrl,
    });

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    await page.setContent(htmlWithData, { waitUntil: "networkidle0" });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      displayHeaderFooter: true,

      footerTemplate: `
        <div style="width:100%; font-size:9px; color:#706f6f; text-align:center;">
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>
      `,
      headerTemplate: `<div></div>`,

      margin: {
        top: "20px",
        bottom: "40px",
        left: "10px",
        right: "10px",
      },
    });

    await browser.close();

    reply
      .header("Content-Type", "application/pdf")
      .header(
        "Content-Disposition",
        `attachment; filename="sale-${sale.invoice_no}.pdf"`,
      )
      .send(pdfBuffer);
  } catch (error) {
    console.error(error);
    reply.code(500).send({ error: error.message });
  }
};
