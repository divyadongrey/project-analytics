const ls = require("./helper");
const fs = require("fs");
const path = require("path");

const oppMappings = {
    "SU": [12000],
    "WE": [12001],
    "CO": [12001],
    "PR": [12001],
    "PT": [12001],
    "TE": [12002],
    "BT": [12002],
    "AD": [12002],
    "DC": [12001]
}

const subCategoryMapping = {
    "3BT": "3 Biotics",
    "GSG": "Gut Set Go",
    "ARP": "Acidity Relief",
    "IBG": "Inner Beauty",
    "KPG": "Junior Probiotic",
    "MBF": "Metabolic Fuel",
    "OSM": "One Swift Motion",
    "PTF": "Plug The Flow",
    "SSG": "Sleep Snack",
    "SXS": "Sova X",
    "SXP": "Sova X",
    "SXW": "Sova X",
    "CKM": "CEO Kit",
    "CKT": "CEO Kit",
    "GMM": "Webinar",
    "GHE": "Gut Consult",
    "FIT": "Food Intolerance Kit",
    "GMT": "GMT Kit(test+consult)",
    "AST": "Acne Test",
    "WLT": "GMT Kit(test+consult)",
    "CGH": "Complete Gut Heal",
    "GCS": "4 M Prog.(Text + Cons)",
    "IBS": "4 M Prog.(Text + Cons)",
    "GER": "4 M Prog.(Text + Cons)",
    "CGD": "21 Days",
    "WGL": "Weight Loss",
    "BTP": "Bood Test",
    "HYS": "H Pylori Test",
    "HYB": "H Pylori Test",
    "SX": "Sova X",
    "PTD": "Pop to Debloat",
    "3in1": "3 Biotics",
    "AP": "Acidity Probiotic",
    "BGR": "Pop to Debloat",
    "CR": "One Swift Motion",
    "GHB": "Gut Set Go",
    "IB": "Inner Beauty",
    "JP": "Junior Probiotic",
    "L&T": "Lean & Toned",
    "LT": "Lean & Toned",
    "SS": "Sleep Snack",
    "SX-C": "Sova X Chocolate",
    "SX-M": "Sova X Mocha",
    "SX-S": "Sova X Strawberry",
    "GKR": "GMT Kit(test+consult)",
    "PSX": "Personalised Probiotic",
    "IBD": "Irritable Bowel Syndrome",
    "AMR": "Antimicrobial Resistance",
    "SGT": "Sova Digestion Test",
    "SDT": "Sova Digestion Test",
    "MRPL": "Probiotic Deficiency Test",
    "FFC": "Food Freedom Combo | Fix Indigestion & Anxiety Around 330+ Foods",
    "DC": "Discovery Call with Gut Advisor",
    "ISB": "Sova Gut Test for IBS",
    "GMK": "Gut Microbiome Test Kit"
}

// --- Deduplication helpers ---

const DEDUP_FILE = path.join(__dirname, ".processed_orders.json");

function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getProcessedOrders() {
    try {
        if (fs.existsSync(DEDUP_FILE)) {
            return JSON.parse(fs.readFileSync(DEDUP_FILE, "utf8"));
        }
    } catch (e) {
        ls.log.Error("Error reading processed orders file: ", e);
    }
    return {};
}

function saveProcessedOrders(orders) {
    try {
        fs.writeFileSync(DEDUP_FILE, JSON.stringify(orders, null, 2));
    } catch (e) {
        ls.log.Error("Error saving processed orders file: ", e);
    }
}

function isOrderProcessedToday(orderId) {
    const orders = getProcessedOrders();
    const todayKey = getTodayKey();
    return Array.isArray(orders[todayKey]) && orders[todayKey].includes(String(orderId));
}

function markOrderAsProcessed(orderId) {
    const orders = getProcessedOrders();
    const todayKey = getTodayKey();
    if (!orders[todayKey]) orders[todayKey] = [];
    if (!orders[todayKey].includes(String(orderId))) {
        orders[todayKey].push(String(orderId));
    }
    // Retain only the last 7 days to avoid unbounded file growth
    const keys = Object.keys(orders).sort();
    if (keys.length > 7) {
        keys.slice(0, keys.length - 7).forEach(k => delete orders[k]);
    }
    saveProcessedOrders(orders);
}

// --- End deduplication helpers ---

function normalizePhoneNumber(rawPhone) {
    if (!rawPhone) return "";

    // Remove spaces, dashes, brackets, etc.
    rawPhone = rawPhone.replace(/[\s()-]/g, "");

    // Remove leading 0s
    rawPhone = rawPhone.replace(/^0+/, "");

    // If phone starts with +, remove it for parsing
    const plusRemoved = rawPhone.startsWith("+") ? rawPhone.slice(1) : rawPhone;

    // Match country code (1-3 digits) + exact 10-digit number
    const match = plusRemoved.match(/^(\d{1,3})(\d{10})$/);

    if (match) {
        return `+${match[1]}-${match[2]}`;
    }

    // If only a 10-digit number (local Indian format)
    const tenDigitMatch = rawPhone.match(/^(\d{10})$/);
    if (tenDigitMatch) {
        return `+91-${tenDigitMatch[1]}`;
    }

    // Fallback
    const digitsOnly = rawPhone.replace(/\D/g, "");
    return `+91-${digitsOnly.slice(-10)}`;
}

// lead capture payload creation
const leadCapturePayload = (data) => {
    try {
        const phone = normalizePhoneNumber(data?.billing_address?.phone || "");
        if (!phone) throw new Error("Phone number is required for lead capture.");

        let payload = [
            { "Attribute": "FirstName", "Value": data?.billing_address?.first_name || "" },
            { "Attribute": "Phone", "Value": phone },
            { "Attribute": "mx_SovaX_status", "Value": data?.billing_address?.mx_SovaX_status || "" }
        ];

        if (data?.billing_address?.mx_SovaX_status) {
            payload.push({
                Attribute: "mx_Sova_X_status",
                Value: data.billing_address.mx_SovaX_status
            });
        }
        return payload;
    }
    catch (err) {
        ls.log.Error("Catch err - payloadCreation => leadCapturePayload - ", err);
        return { error: true, message: err.message };
    }
};




// bulk opp capture payload creation
const bulkOppCapturePayload = (data) => {
    const orderId = data["id"] || data["order_number"];

    // Deduplication check: skip if this order was already processed today
    if (orderId && isOrderProcessedToday(orderId)) {
        ls.log.Error(`Duplicate order detected - orderId ${orderId} already processed today. Skipping.`);
        return [];
    }

    const total_price = parseFloat(data["total_price"] || 0);
    const lineItems = data["line_items"] || [];
    const finalPayload = [];

    const uniqueParam = normalizePhoneNumber(data?.billing_address?.phone || "");
    if (!uniqueParam) {
        throw new Error("Phone number is required for bulk opportunity capture.");
    }

    const numLineItems = lineItems.length;
    let adjustedPrices = [];

    if (numLineItems === 1) {
        adjustedPrices = [total_price];
    } else {
        const totalOriginal = lineItems.reduce((sum, item) => sum + parseFloat(item.price || 0), 0);
        const discount = totalOriginal - total_price;

        adjustedPrices = lineItems.map(item => {
            const itemPrice = parseFloat(item.price || 0);
            const ratio = itemPrice / totalOriginal;
            const discountShare = ratio * discount;
            return +(itemPrice - discountShare).toFixed(2);
        });
    }

    lineItems.forEach((eachLineItem, index) => {
        const sku = eachLineItem["sku"];
        const skuSplit = sku.split("-");

        const opportunity = skuSplit[0];
        const packDays = skuSplit.length === 4 ? skuSplit[3] : skuSplit[2];
        const subCategory = subCategoryMapping[skuSplit[1]] || "NA";
        const oppToCreate = oppMappings[opportunity] || null;

        if (!oppToCreate) {
            finalPayload.push(null);
            return;
        }

        const actualPrice = adjustedPrices[index];

        oppToCreate.forEach(eachOppCode => {
            const oppName = `${eachLineItem?.name || ""}`;
            const tempStatus = actualPrice > 0 ? "Won" : "Open";
            const mx_Custom_2_val = actualPrice > 0 ? "Payment Received" : "Payment Expected";

            const lineItemWithCustomPrice = {
                ...eachLineItem,
                adjusted_price: actualPrice
            };

            const createPayloadRes = createPayload(
                uniqueParam,
                eachOppCode,
                data,
                lineItemWithCustomPrice,
                oppName,
                tempStatus,
                mx_Custom_2_val,
                packDays,
                subCategory,
                index + 1  // for mx_Custom_85
            );

            finalPayload.push(createPayloadRes);
        });
    });

    // Mark order as processed only after successfully building payloads
    if (orderId) {
        markOrderAsProcessed(orderId);
    }

    return finalPayload;
};

function getSchemaNamesForOpp(eachOppCode) {
    const includes = [12000, 12002].includes(eachOppCode);
    return {
        dateSchemaName: includes ? "mx_Custom_82" : "mx_Custom_90",
        nameSchemaName: includes ? "mx_Custom_83" : "mx_Custom_91"
    };
}

function buildBaseFields({
    data,
    eachLineItem,
    oppName,
    tempStatus,
    mx_Custom_2_val,
    discountedPrice,
    discountAmount,
    originalPrice,
    billingAddress,
    shippingAddress,
    packDays,
    subCategory,
    skuIndex
}) {
    return [
        { "SchemaName": "mx_Custom_1", "Value": oppName },
        { "SchemaName": "Status", "Value": tempStatus },
        { "SchemaName": "mx_Custom_2", "Value": mx_Custom_2_val },
        { "SchemaName": "mx_Custom_4", "Value": parseValue(data["financial_status"]) },
        { "SchemaName": "mx_Custom_13", "Value": parseValue(eachLineItem["fulfillment_status"]) },
        { "SchemaName": "mx_Custom_16", "Value": parseValue(eachLineItem["price_set"]?.shop_money?.currency_code) },
        { "SchemaName": "mx_Custom_24", "Value": parseValue(eachLineItem["tax_lines"]?.[0]?.price) },

        { "SchemaName": "mx_Custom_25", "Value": discountedPrice },
        { "SchemaName": "mx_Custom_27", "Value": discountAmount },
        { "SchemaName": "mx_Custom_30", "Value": parseValue(eachLineItem["current_quantity"]) },
        { "SchemaName": "mx_Custom_32", "Value": originalPrice },
        { "SchemaName": "mx_Custom_34", "Value": parseValue(eachLineItem["sku"]) },
        { "SchemaName": "mx_Custom_35", "Value": parseValue(eachLineItem["requires_shipping"]) },
        { "SchemaName": "mx_Custom_36", "Value": parseValue(eachLineItem["taxable"]) },
        { "SchemaName": "mx_Custom_37", "Value": parseValue(eachLineItem["fulfillment_status"]) },

        { "SchemaName": "mx_Custom_38", "Value": parseValue(data?.billing_address?.first_name) },
        { "SchemaName": "mx_Custom_40", "Value": billingAddress },
        { "SchemaName": "mx_Custom_41", "Value": parseValue(data?.billing_address?.company) },
        { "SchemaName": "mx_Custom_42", "Value": parseValue(data?.billing_address?.city) },
        { "SchemaName": "mx_Custom_43", "Value": parseValue(data?.billing_address?.zip) },
        { "SchemaName": "mx_Custom_44", "Value": parseValue(data?.billing_address?.province) },
        { "SchemaName": "mx_Custom_45", "Value": parseValue(data?.billing_address?.country) },
        { "SchemaName": "mx_Custom_46", "Value": parseValue(data?.billing_address?.phone) },

        { "SchemaName": "mx_Custom_47", "Value": parseValue(data?.shipping_address?.first_name) },
        { "SchemaName": "mx_Custom_49", "Value": shippingAddress },
        { "SchemaName": "mx_Custom_50", "Value": parseValue(data?.shipping_address?.company) },
        { "SchemaName": "mx_Custom_51", "Value": parseValue(data?.shipping_address?.city) },
        { "SchemaName": "mx_Custom_52", "Value": parseValue(data?.shipping_address?.zip) },
        { "SchemaName": "mx_Custom_53", "Value": parseValue(data?.shipping_address?.province) },
        { "SchemaName": "mx_Custom_54", "Value": parseValue(data?.shipping_address?.country) },
        { "SchemaName": "mx_Custom_55", "Value": parseValue(data?.shipping_address?.phone) },

        { "SchemaName": "mx_Custom_56", "Value": parseValue(data["order_number"]) },
        { "SchemaName": "mx_Custom_61", "Value": parseValue(eachLineItem["vendor"]) },
        { "SchemaName": "mx_Custom_62", "Value": parseValue(eachLineItem["id"]) },
        { "SchemaName": "mx_Custom_71", "Value": parseValue(data?.billing_address?.province) },
        { "SchemaName": "mx_Custom_72", "Value": parseValue(data?.shipping_address?.province) },
        { "SchemaName": "mx_Custom_77", "Value": packDays },
        { "SchemaName": "mx_Custom_78", "Value": subCategory },
        { "SchemaName": "mx_Custom_85", "Value": skuIndex },
        { "SchemaName": "mx_Custom_84", "Value": parseValue(data["total_price"]) },
        { "SchemaName": "mx_Custom_19", "Value": "." }
    ];
}

// Append fields for 12002 opportunity
function appendFields(fields, eachOppCode, data, lineItemsCount) {
    if (eachOppCode !== 12002) return;
    fields.push(
        { "SchemaName": "mx_Custom_86", "Value": parseValue(data?.name) },
        { "SchemaName": "mx_Custom_89", "Value": lineItemsCount }
    );
}

function appendDateAndNameFields(fields, eachOppCode, packDays, eachLineItem) {
    const { dateSchemaName, nameSchemaName } = getSchemaNamesForOpp(eachOppCode);
    fields.push(
        { "SchemaName": dateSchemaName, "Value": getDate(packDays) },
        { "SchemaName": nameSchemaName, "Value": parseValue(eachLineItem["name"]) }
    );
}

function createPayload(uniqueParam, eachOppCode, data, eachLineItem, oppName, tempStatus, mx_Custom_2_val, packDays, subCategory, skuIndex) {
    const originalPrice = parseFloat(eachLineItem["price"] || 0);
    const discountedPrice = parseFloat(eachLineItem["adjusted_price"] || 0);
    const discountAmount = (originalPrice - discountedPrice).toFixed(2);
    const lineItemsCount = Array.isArray(data?.line_items) ? data.line_items.length : 0;

    // Trim address to 190 characters to ensure it doesn't exceed 200 character limit
    const billingAddress = (data?.billing_address?.address1 || "").substring(0, 190);
    const shippingAddress = (data?.shipping_address?.address1 || "").substring(0, 190);

    const fields = buildBaseFields({
        data,
        eachLineItem,
        oppName,
        tempStatus,
        mx_Custom_2_val,
        discountedPrice,
        discountAmount,
        originalPrice,
        billingAddress,
        shippingAddress,
        packDays,
        subCategory,
        skuIndex
    });

    appendFields(fields, eachOppCode, data, lineItemsCount);
    appendDateAndNameFields(fields, eachOppCode, packDays, eachLineItem);

    return {
        "SearchByValue": uniqueParam,
        "OpportunityEventCode": eachOppCode,
        "OpportunityNote": data["note"] || "",
        "Fields": fields
    };
}


function getDate(numOfDays) {
    try {
        let currentDateTime = new Date();
        currentDateTime.setDate(currentDateTime.getDate() + parseInt(numOfDays));
        let returningDate = currentDateTime.getFullYear() + "-" + ("0" + ((currentDateTime.getMonth()) + 1)).slice(-2) + "-" + ("0" + currentDateTime.getDate()).slice(-2)
        return returningDate;
    }
    catch (err) {
        ls.log.Error("Error while calculating the data current date + pack days. - ", err);
        return "";
    }
}

function parseValue(value) {
    if (value) return value;
    return "";
}


/*
function createPayload_v2(uniqueParam, eachOppCode, data, eachLineItem, oppName, tempStatus, mx_Custom_2_val, packDays, subCategory) {
    const getValue = (obj, key) => (obj && obj[key] ? obj[key] : "");

    const fields = [
        { "SchemaName": "mx_Custom_1", "Value": oppName },
        { "SchemaName": "Status", "Value": tempStatus },
        { "SchemaName": "mx_Custom_2", "Value": mx_Custom_2_val },
        { "SchemaName": "mx_Custom_4", "Value": getValue(data, "financial_status") },
        { "SchemaName": "mx_Custom_13", "Value": getValue(eachLineItem, "fulfillment_status") },
        { "SchemaName": "mx_Custom_16", "Value": getValue(eachLineItem.price_set?.shop_money, "currency_code") },
        { "SchemaName": "mx_Custom_56", "Value": getValue(data, "order_number") },
        { "SchemaName": "mx_Custom_77", "Value": packDays },
        { "SchemaName": "mx_Custom_78", "Value": subCategory },
        { "SchemaName": "mx_Custom_19", "Value": "." },
        ...["first_name", "address1", "company", "city", "zip", "province", "country", "phone"].flatMap((key) => [
            { "SchemaName": `mx_Custom_${key === 'first_name' ? '38' : key === 'address1' ? '40' : key === 'company' ? '41' : key === 'city' ? '42' : key === 'zip' ? '43' : key === 'province' ? '44' : key === 'country' ? '45' : '46'}`, "Value": getValue(data.billing_address, key) },
            { "SchemaName": `mx_Custom_${key === 'first_name' ? '47' : key === 'address1' ? '49' : key === 'company' ? '50' : key === 'city' ? '51' : key === 'zip' ? '52' : key === 'province' ? '53' : key === 'country' ? '54' : '55'}`, "Value": getValue(data.shipping_address, key) },
        ])
    ];

    return { "SearchByValue": uniqueParam, "OpportunityEventCode": eachOppCode, "OpportunityNote": getValue(data, "note"), "Fields": fields };
}
*/

module.exports = {
    leadCapturePayload,
    bulkOppCapturePayload
}
