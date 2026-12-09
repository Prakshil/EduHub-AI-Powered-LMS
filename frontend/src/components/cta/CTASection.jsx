import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Show, SignUpButton } from "@clerk/react";

const points = [
  "Clear workflows for courses, assignments, and announcements",
  "Secure sign-in and role-based access",
  "Dashboards designed for day-to-day use",
];

const CTASection = () => {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50 border-y border-slate-200">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-10 items-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          viewport={{ once: true }}
        >
          <p className="text-sm font-semibold tracking-wide text-slate-500 uppercase">Why EduHub</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            A professional workspace for modern learning teams.
          </h2>
          <p className="mt-4 text-lg text-slate-600 max-w-xl">
            EduHub keeps the essentials organized so educators can focus on teaching and students can focus on learning.
          </p>

          <div className="mt-8 space-y-3">
            {points.map((point) => (
              <div key={point} className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-slate-900 mt-0.5 flex-shrink-0" />
                <p className="text-slate-700">{point}</p>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          viewport={{ once: true }}
          className="bg-white border border-slate-200 rounded-2xl p-8"
        >
          <h3 className="text-2xl font-semibold text-slate-900">Ready to get started?</h3>
          <p className="mt-3 text-slate-600">
            Create an account and manage courses, users, and learning activity from one place.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Show when="signed-out">
              <SignUpButton mode="modal">
                <Button className="bg-slate-900 hover:bg-slate-800 text-white">
                  Create account
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <Link to="/home">
                <Button className="bg-slate-900 hover:bg-slate-800 text-white">
                  Open dashboard
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </Show>
            <a href="#features">
              <Button variant="outline" className="border-slate-300 text-slate-700 hover:bg-slate-50">
                See features
              </Button>
            </a>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-200 pt-6">
            {[
              { value: "3", label: "User roles" },
              { value: "1", label: "Unified platform" },
              { value: "24/7", label: "Access" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                <p className="text-sm text-slate-500 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CTASection;