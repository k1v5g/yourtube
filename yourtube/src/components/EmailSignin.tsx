import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { useUser } from "@/lib/AuthContext";

const errors: Record<string, string> = {
  "auth/invalid-credential": "Wrong email or password",
  "auth/email-already-in-use": "An account with this email already exists",
  "auth/weak-password": "Password must be at least 6 characters",
  "auth/invalid-email": "Enter a valid email",
  "auth/operation-not-allowed": "Email sign-in is not enabled in Firebase",
};

const EmailSignin = () => {
  const [open, setopen] = useState(false);
  const [signup, setsignup] = useState(false);
  const [form, setform] = useState({ name: "", email: "", password: "" });
  const [busy, setbusy] = useState(false);
  const { emailsignin, emailsignup, resetpassword } = useUser();

  const change = (e: React.ChangeEvent<HTMLInputElement>) => setform({ ...form, [e.target.name]: e.target.value });
  const showerror = (error: any) => toast.error(errors[error.code] || "Something went wrong");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setbusy(true);
    try {
      if (signup) await emailsignup(form.name.trim(), form.email.trim(), form.password);
      else await emailsignin(form.email.trim(), form.password);
      setopen(false);
    } catch (error) {
      showerror(error);
    } finally {
      setbusy(false);
    }
  };
  const forgot = async () => {
    if (!form.email.trim()) return toast.error("Enter your email first");
    try {
      await resetpassword(form.email.trim());
      toast.success("If the account exists, a reset link has been sent");
    } catch (error) {
      showerror(error);
    }
  };

  return (
    <>
      <button className="tap text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground" onClick={() => setopen(true)}>
        Other sign-in options
      </button>
      <Dialog open={open} onOpenChange={setopen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{signup ? "Create account" : "Sign in with email"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            {signup && <Input name="name" placeholder="Name" value={form.name} onChange={change} required />}
            <Input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
            <Input name="password" type="password" placeholder="Password" value={form.password} onChange={change} minLength={6} required />
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Please wait..." : signup ? "Create account" : "Sign in"}
            </Button>
          </form>
          <div className="flex justify-between text-sm text-blue-600">
            <button onClick={() => setsignup(!signup)}>{signup ? "I have an account" : "Create account"}</button>
            {!signup && <button onClick={forgot}>Forgot password?</button>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default EmailSignin;
