import Transaction from "../models/Transaction.js";
import Stripe from 'stripe'

const plans=[

    {
        _id: "basic",
        name: "Basic",
        price: 10,
        credits: 100,
        features: ['100 text generations', '50 image generations', 'Standard support', 'Access to basic models']
    },

    {
        _id: "pro",
        name: "Pro",
        price: 20,
        credits: 500,
        features: ['500 text generations', '200 image generations', 'Priority support', 'Access to pro models', 'Faster response time']
    },

    {
        _id: "premium",
        name: "Premium",
        price: 30,
        credits: 1000,
        features: ['1000 text generations', '500 image generations', '24/7 VIP support', 'Access to premium models', 'Dedicated account manager']
    }
]


//1) API Controller for getting all plans

export const getPlans = async (req, res) => {
    try {
        res.json({ success: true, plans });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};



const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// API Controller for purchasing a plan
export const purchasePlan = async (req, res) => {
    try {
        const { planId } = req.body;
        const userId = req.user._id;

        // Find selected plan
        const plan = plans.find(plan => plan._id === planId);

        if (!plan) {
            return res.json({
                success: false,
                message: "Invalid plan"
            });
        }

        // Create new Transaction
        const transaction = await Transaction.create({
            userId: userId,
            planId: plan._id,
            amount: plan.price,
            credits: plan.credits,
            isPaid: false
        });

        // Get frontend URL
        const origin = req.headers.origin || "http://localhost:5173";

        // Create success and cancel URLs
        const successUrl = `${origin}/loading`;
        const cancelUrl = `${origin}/`;

        // Debug logs
        console.log("Origin:", origin);
        console.log("Success URL:", successUrl);
        console.log("Cancel URL:", cancelUrl);

        // Create Stripe Checkout Session
        const session = await stripe.checkout.sessions.create({
            line_items: [
                {
                    price_data: {
                        currency: "usd",
                        unit_amount: Math.round(plan.price * 100),
                        product_data: {
                            name: plan.name
                        }
                    },
                    quantity: 1
                }
            ],

            mode: "payment",

            success_url: successUrl,
            cancel_url: cancelUrl,

            metadata: {
                transactionId: transaction._id.toString(),
                appId: "quickgpt"
            },

            expires_at: Math.floor(Date.now() / 1000) + 30 * 60
        });

        return res.json({
            success: true,
            url: session.url
        });

    } catch (error) {
        console.log("Purchase Plan Error:", error.message);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};






