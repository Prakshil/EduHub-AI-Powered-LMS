import React from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const plans = [
  {
    name: "Starter",
    price: "Free",
    period: "",
    description: "For individuals and small teams getting started.",
    features: [
      "Core course management",
      "Student enrollment",
      "Assignments and announcements",
      "Role-based dashboards",
      "Email support",
    ],
    highlight: false,
  },
  {
    name: "Professional",
    price: "Custom",
    period: "",
    description: "For institutions that need a full learning workflow.",
    features: [
      "Everything in Starter",
      "Teacher and admin workflows",
      "Progress tracking",
      "Exam generation tools",
      "Priority support",
      "Onboarding assistance",
    ],
    highlight: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "For larger organizations with advanced needs.",
    features: [
      "Everything in Professional",
      "Custom integrations",
      "Dedicated support",
      "Security and compliance guidance",
      "SLA options",
    ],
    highlight: false,
  },
];

const Pricing = () => {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          viewport={{ once: true }}
          className="max-w-2xl mb-12"
        >
          <p className="text-sm font-semibold tracking-wide text-slate-500 uppercase">Pricing</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            Simple plans for every stage.
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Choose the setup that fits your institution. No noisy pricing gimmicks.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.05 }}
              viewport={{ once: true }}
              className={`rounded-xl border p-6 ${
                plan.highlight
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-900"
              }`}
            >
              {plan.highlight && (
                <span className="inline-block mb-4 text-xs font-semibold uppercase tracking-wide text-slate-300">
                  Recommended
                </span>
              )}
              <h3 className="text-xl font-semibold">{plan.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-bold">{plan.price}</span>
                {plan.period && <span className={plan.highlight ? "text-slate-300" : "text-slate-500"}>{plan.period}</span>}
              </div>
              <p className={`mt-3 text-sm ${plan.highlight ? "text-slate-300" : "text-slate-600"}`}>
                {plan.description}
              </p>

              <ul className="mt-6 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm">
                    <Check className={`h-4 w-4 mt-0.5 flex-shrink-0 ${plan.highlight ? "text-white" : "text-slate-900"}`} />
                    <span className={plan.highlight ? "text-slate-200" : "text-slate-600"}>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                className={`w-full mt-8 ${
                  plan.highlight
                    ? "bg-white text-slate-900 hover:bg-slate-100"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {plan.price === "Free" ? "Get started" : "Contact sales"}
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Pricing;