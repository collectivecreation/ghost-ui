import { useState } from "react";
import { Search } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Mascot } from "../brand/Mascot";
import { SiteCommand } from "../docs/SiteCommand";
import { SiteLink } from "./SiteLink";
import "./not-found.css";

export function NotFoundPage() {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <section className="website-not-found" aria-labelledby="not-found-title">
      <h1 id="not-found-title" className="website-not-found-code">404</h1>
      <EmptyState
        className="website-not-found-state"
        title="A little lost?"
        description="We couldn’t find this page. Gosh can keep you company while you find your way."
        mediaBackground={false}
        media={
          <Mascot character="gosh" size={112} variant="filled" emotion="rest" float={false} />
        }
        action={<>
          <Button leadingIcon={<Search />} aria-haspopup="dialog" onClick={() => setSearchOpen(true)}>Search Ghost UI</Button>
          <SiteLink to="/" className={buttonVariants({ variant: "outline" })} icon={false} underline="none">Back to home</SiteLink>
        </>}
      />
      <SiteCommand open={searchOpen} onOpenChange={setSearchOpen} />
    </section>
  );
}
