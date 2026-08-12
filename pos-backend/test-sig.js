const crypto = require("crypto");
const { verifyPayment } = require("./controllers/paymentController");
const config = require("./config/config");

const secret = config.razorpaySecretKey;

const req = {
  body: {
    razorpay_order_id: "order_123",
    razorpay_payment_id: "pay_123"
  }
};

const expectedSignature = crypto.createHmac("sha256", secret)
  .update(req.body.razorpay_order_id + "|" + req.body.razorpay_payment_id)
  .digest("hex");

console.log("Generated valid signature:", expectedSignature);

req.body.razorpay_signature = expectedSignature;

let res = {
  json: (data) => console.log("SUCCESS RESPONSE:", data)
};
let next = (err) => console.log("ERROR NEXT CALLED:", err.message);

console.log("\n--- Testing Valid Signature ---");
verifyPayment(req, res, next).then(() => {
  console.log("\n--- Testing Invalid Signature (wrong chars) ---");
  req.body.razorpay_signature = "invalid_signature_here" + expectedSignature.substring(22);
  verifyPayment(req, res, next).then(() => {
    console.log("\n--- Testing Invalid Signature (wrong length) ---");
    req.body.razorpay_signature = "short_sig";
    verifyPayment(req, res, next);
  });
});
