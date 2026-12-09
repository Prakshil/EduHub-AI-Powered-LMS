import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Show, SignInButton, SignUpButton } from "@clerk/react";
import { Button } from "@/components/ui/button";
import { ArrowRight, BookOpen, Users, BarChart3, ShieldCheck } from "lucide-react";

const stats = [
  { icon: Users, value: "10k+", label: "Learners supported" },
  { icon: BookOpen, value: "500+", label: "Courses managed" },
  { icon: BarChart3, value: "Real-time", label: "Progress tracking" },
  { icon: ShieldCheck, value: "Secure", label: "Clerk authentication" },
];

const Hero = () => {
  return (
    <section className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <p className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold tracking-wide text-slate-600 uppercase">
              Learning management platform
            </p>

            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 leading-[1.1]">
              Manage learning with clarity and confidence.
            </h1>

            <p className="mt-6 text-lg text-slate-600 max-w-xl leading-relaxed">
              EduHub brings courses, assignments, announcements, and progress tracking into one
              clean workspace for students, teachers, and administrators.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Show when="signed-out">
                <SignUpButton mode="modal">
                  <Button size="lg" className="bg-slate-900 hover:bg-slate-800 text-white px-7 h-12">
                    Get started
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </SignUpButton>
                <SignInButton mode="modal">
                  <Button size="lg" variant="outline" className="border-slate-300 text-slate-700 hover:bg-slate-50 px-7 h-12">
                    Sign in
                  </Button>
                </SignInButton>
              </Show>
              <Show when="signed-in">
                <Link to="/home">
                  <Button size="lg" className="bg-slate-900 hover:bg-slate-800 text-white px-7 h-12">
                    Go to dashboard
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/courses">
                  <Button size="lg" variant="outline" className="border-slate-300 text-slate-700 hover:bg-slate-50 px-7 h-12">
                    Browse courses
                  </Button>
                </Link>
              </Show>
            </div>

            <p className="mt-6 text-sm text-slate-500">
              Trusted by educational teams for organized, accountable learning.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-sm font-medium text-slate-500">Platform overview</p>
                <h2 className="text-xl font-semibold text-slate-900 mt-1">Everything in one place</h2>
              </div>
              <div className="h-10 w-10 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                <BookOpen className="h-5 w-5" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {stats.map((item) => (
                <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-slate-900 leading-tight">{item.value}</p>
                      <p className="text-sm text-slate-500">{item.label}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-slate-200 pt-5 space-y-3">
              {[
                "Role-based dashboards for students, teachers, and admins",
                "Course enrollment, assignments, and announcements",
                "Clean workflows built for everyday academic operations",
              ].map((text) => (
                <div key={text} className="flex items-start gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-900 flex-shrink-0" />
                  <p className="text-sm text-slate-600">{text}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Hero;