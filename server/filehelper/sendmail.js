export const sendinvoice = async (user, payment) => {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [user.email],
      subject: `YourTube ${payment.plan} plan invoice`,
      text: `Hi ${user.name || ""},

Your payment was successful. (Razorpay test mode)

Plan: ${payment.plan}
Amount: INR ${payment.amount}
Order ID: ${payment.orderid}
Payment ID: ${payment.paymentid}
Date: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
    }),
  });
  if (!response.ok) throw new Error((await response.json()).message);
};
