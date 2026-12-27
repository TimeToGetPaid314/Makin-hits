import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  const signingSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!secret || !signingSecret || !serviceRole || !url) {
    return NextResponse.json({ error: "Webhook service is not configured." }, { status: 503 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });

  const stripe = new Stripe(secret);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, signingSecret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  const db = createClient(url, serviceRole, { auth: { persistSession: false } });

  try {
    let subscription: Stripe.Subscription | null = null;
    let userId: string | null = null;
    let customerId: string | null = null;
    let planKey: string | null = null;

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      userId = session.metadata?.user_id || session.client_reference_id || null;
      customerId = typeof session.customer === "string" ? session.customer : session.customer?.id || null;
      planKey = session.metadata?.plan_key || null;
      if (session.subscription) {
        subscription = await stripe.subscriptions.retrieve(
          typeof session.subscription === "string" ? session.subscription : session.subscription.id
        );
      }
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      subscription = event.data.object as Stripe.Subscription;
      userId = subscription.metadata?.user_id || null;
      planKey = subscription.metadata?.plan_key || null;
      customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
    } else {
      return NextResponse.json({ received: true, ignored: true });
    }

    if (!userId && subscription) userId = subscription.metadata?.user_id || null;
    if (!userId) return NextResponse.json({ received: true, ignored: true });

    const status = subscription?.status || "incomplete";
    const periodEnd = subscription?.items.data[0]?.current_period_end;
    const currentPeriodEnd = periodEnd ? new Date(periodEnd * 1000).toISOString() : null;
    const subscriptionId = subscription?.id || null;

    const profileUpdate = await db.from("profiles").upsert({
      id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
      subscription_status: status,
      current_period_end: currentPeriodEnd
    }, { onConflict: "id" });

    if (profileUpdate.error) throw profileUpdate.error;

    const accessUpdate = await db.from("artist_access").upsert({
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
      subscription_status: status,
      plan_key: planKey || subscription?.metadata?.plan_key || null,
      current_period_end: currentPeriodEnd,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });

    if (accessUpdate.error) throw accessUpdate.error;

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("MAKING HITS webhook processing error:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
