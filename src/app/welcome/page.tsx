import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { supabaseServer } from "@/lib/supabase/server";
import { Brand } from "../brand";

export const metadata: Metadata = { title: "Welcome" };

async function Greeting() {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/sign-in");
  const { data: me } = await supabase.from("members").select("first_name").eq("auth_user_id", auth.user.id).maybeSingle();
  return <h1>You’re in{me ? `, ${me.first_name}` : ""}!</h1>;
}

export default function WelcomePage() {
  return (
    <main className="page">
      <Brand />
      <Suspense fallback={<h1>You’re in!</h1>}>
        <Greeting />
      </Suspense>
      <div className="card">
        <h2>Add Ignite to your home screen</h2>
        <ol className="col" style={{ paddingLeft: 22, margin: 0 }}>
          <li><b>iPhone (Safari):</b> tap Share, then “Add to Home Screen”.</li>
          <li><b>Android (Chrome):</b> tap the ⋮ menu, then “Install app”.</li>
        </ol>
        <p className="m">It opens like an app, with no app store, no ads and no tracking.</p>
      </div>
      <div className="card soft">
        <h2>How Ignite works</h2>
        <p>Your notes go in your own notebook. The app only remembers which days you read and what you choose to post.</p>
      </div>
      <Link className="btn-primary" href="/today">Go to today</Link>
    </main>
  );
}
