const Account = require('../models/account/account.js')

exports.createSimpleAccount = async (payloadData) => {
    return await Account.create(payloadData)

}
exports.updateVendorAccount = async (id, updateData) => {
    return new Promise(async (resolve, reject) => {
        await Account.findOneAndUpdate({ _id: id }, updateData)
        resolve(updateData)
    })

}
exports.setActiveStatus = async (id) => {
    const account = await Account.findById(id);
    if (!account) return null;
    const newStatus = account.account_status === "active" ? "inactive" : "active";
    await Account.findByIdAndUpdate(id, { account_status: newStatus });
    return newStatus;
};

exports.setDefaultAddress = async (_id, type, addressId) => {
    const account = await Account.findById(_id);
    if (!account) return null;

    let addresses = type === 'invoice' ? account.invoice_address : account.shipping_address;
    if (!Array.isArray(addresses)) return null;

    addresses.forEach(addr => addr.is_default = (addr._id.toString() === addressId));
    if (type === 'invoice') {
        await Account.findByIdAndUpdate(_id, { invoice_address: addresses });
    } else {
        await Account.findByIdAndUpdate(_id, { shipping_address: addresses });
    }
    return true;
};

function sortDefaultFirst(addresses) {
    if (!Array.isArray(addresses)) return addresses;
    return addresses.sort((a, b) => (b.is_default ? 1 : 0) - (a.is_default ? 1 : 0));
}

exports.getListVendorAccount = async () => {
    const accounts = await Account.find({ account_type: "vendor" })
        .sort({ account_status: 1, vendor_code_name: 1 })
        .lean();
    accounts.forEach(acc => {
        acc.invoice_address = sortDefaultFirst(acc.invoice_address);
        acc.shipping_address = sortDefaultFirst(acc.shipping_address);
    });
    return accounts;
}

exports.getListCustomerAccount = async () => {
    const accounts = await Account.find({ account_type: "customer" })
        .sort({ account_status: 1, vendor_code_name: 1 })
        .lean();
    accounts.forEach(acc => {
        acc.invoice_address = sortDefaultFirst(acc.invoice_address);
        acc.shipping_address = sortDefaultFirst(acc.shipping_address);
    });
    return accounts;
}

exports.getVendorInfo = async (_id) => {
    return await Account.findById(_id)
}