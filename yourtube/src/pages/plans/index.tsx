import React, { useEffect, useState } from "react";
import Script from "next/script";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/lib/axiosinstance";
import { useUser } from "@/lib/AuthContext";

const plans = [
  { id: "free", price: 0, perks: ["5 min per video", "1 download a day", "Ads"] },
  { id: "bronze", price: 49, perks: ["7 min per video", "3 downloads a day", "Premium videos", "Ads"] },
  { id: "silver", price: 99, perks: ["10 min per video", "5 downloads a day", "Premium videos", "No ads"] },
  { id: "gold", price: 199, perks: ["Unlimited watching", "Unlimited downloads", "Premium videos", "No ads", "Save to device"] },
];

const index = () => {
  const [current, setcurrent] = useState("free");
  const { user } = useUser();

  const load = async () => {
    try {
      const res = await axiosInstance.get(`/download/plan/${user._id}`);
      setcurrent(res.data.plan);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    if (user) load();
    else setcurrent("free");
  }, [user]);

  const upgrade = async (plan: string) => {
    if (!user) return toast.error("Sign in first");
    try {
      const Razorpay = (window as any).Razorpay;
      if (!Razorpay) return toast.error("Checkout is still loading, try again");
      const res = await axiosInstance.post("/download/order", { userId: user._id, plan });
      new Razorpay({
        key: res.data.key,
        order_id: res.data.order.id,
        amount: res.data.order.amount,
        currency: "INR",
        name: "YourTube",
        description: `${plan} plan`,
        prefill: { email: user.email, name: user.name },
        handler: async (payment: any) => {
          try {
            await axiosInstance.post("/download/verify", payment);
            toast.success("Plan upgraded. Check your email for the invoice.");
            load();
          } catch (error) {
            toast.error("Payment verification failed");
          }
        },
      }).open();
    } catch (error) {
      toast.error("Could not start payment");
    }
  };

  const rank = plans.findIndex((p) => p.id === current);
  return (
    <main className="flex-1 px-4 py-6 md:px-6">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Plans</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan, i) => (
          <div key={plan.id} className={`flex flex-col gap-3 rounded-2xl border bg-card p-5 ${i === rank ? "border-[#e11d48]/60" : ""}`}>
            <h2 className="text-lg font-semibold capitalize">{plan.id}</h2>
            <p className="text-3xl font-semibold tracking-tight">₹{plan.price}</p>
            <ul className="text-sm text-gray-600 space-y-1 flex-1">
              {plan.perks.map((perk) => (
                <li key={perk} className="flex gap-2"><span className="text-[#e11d48]">✓</span>{perk}</li>
              ))}
            </ul>
            {i === rank ? (
              <Button variant="outline" disabled>Current plan</Button>
            ) : (
              i > rank && <Button onClick={() => upgrade(plan.id)}>Upgrade</Button>
            )}
          </div>
        ))}
      </div>
    </main>
  );
};

export default index;
