import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { readChoice, saveChoices } from "@/lib/consent";
export function TrackingSettings() {
  const [open, setOpen] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [ads, setAds] = useState(false);
  const [privacyControl, setPrivacyControl] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (value) {
          setPrivacyControl(
            (navigator as unknown as { globalPrivacyControl?: boolean }).globalPrivacyControl ===
              true,
          );
          setAnalytics(readChoice("analytics") === "granted");
          setAds(readChoice("advertising") === "granted");
        }
        setOpen(value);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="link" className="text-muted-foreground">
          কুকি সেটিংস
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>আপনার গোপনীয়তার পছন্দ</DialogTitle>
        <DialogDescription>
          আমরা পরিচয় ছাড়া ভিজিট গুনি। অনুমতি দিলে ক্লিক ও বিজ্ঞাপনের ফল মাপা যায়।{" "}
          <Link to="/privacy" className="underline">
            গোপনীয়তার নীতি
          </Link>
        </DialogDescription>
        {privacyControl && (
          <p className="text-sm">
            আপনার ব্রাউজারের গোপনীয়তার সংকেত প্রযোজ্য; ট্র্যাকিং বন্ধ থাকবে।
          </p>
        )}
        <p className="text-sm">প্রয়োজনীয় — সাইট চালানোর জন্য সব সময় চালু।</p>
        <label className="flex gap-3">
          <input
            type="checkbox"
            disabled={privacyControl}
            checked={analytics}
            onChange={(e) => setAnalytics(e.target.checked)}
          />
          ভিজিট ও ক্লিক বিশ্লেষণ — Lovable
        </label>
        <label className="flex gap-3">
          <input
            type="checkbox"
            disabled={privacyControl}
            checked={ads}
            onChange={(e) => setAds(e.target.checked)}
          />
          বিজ্ঞাপনের ফল ও কুকি — Meta, TikTok ও Google
        </label>
        <Button
          onClick={() => {
            saveChoices({
              analytics: analytics ? "granted" : "denied",
              advertising: ads ? "granted" : "denied",
            });
            setOpen(false);
          }}
        >
          পছন্দ সেভ করুন
        </Button>
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            onClick={() => {
              saveChoices({ analytics: "denied", advertising: "denied" });
              setOpen(false);
            }}
          >
            সব প্রত্যাখ্যান
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              saveChoices({ analytics: "granted", advertising: "granted" });
              setOpen(false);
            }}
          >
            সব গ্রহণ
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
